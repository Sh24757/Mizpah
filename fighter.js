import { drawArrow, arrowBurst, drawBowFx, drawGrudge } from "./simon-fx.js?v=1798912574";
import { bookHp, clearHp, paid, kindOf } from "./nums.js?v=1798912574"; /* 伤害数字 */
import { lungeOn } from "./settings.js?v=1798912574";
import { sfx } from "./sfx.js?v=1798912574";
import { snap8, dashPose, drawGhost, multiSplit, TANK_REC, aimStrike, lungeClock, lungeStep, rushMv, rushStep, comboMv, segOf, slamArmor, twinMv, beatOf, beatWait, beatDue } from "./moves.js?v=1798912574";
import { ride, mount, foam, KEEP } from "./cloud.js?v=1798912574";
import { drawRig, ultimatePose, drawOathImpact, OATH_IMPACT_AT, WAVE_M } from "./rig.js?v=1798912574";
import { skinOf, tintOf } from "./skins.js?v=1798912574";
import { drawFx } from "./fx.js?v=1798912574";
import { pixBegin, pixEnd, PX_HERO, animNew } from "./pixel.js?v=1798912574";
import { spellById } from "./spells.js?v=1798912574";
import { canDodgeAtk, CHARACTERS } from "./characters.js?v=1798912574";
import { classicBody, classicArm, classicWeapon, classicBow, classicStrike } from "./classic.js?v=1798912574";
import { hasStrike, strikeOf, strikeFx, ownSlash } from "./strikes.js?v=1798912574";
import { hasHold, holdOf, leftAt } from "./holds.js?v=1798912574";
import { guardMv, guardHeavy, guardBlockStep, guardReceive, guardTick, guardUlt, copyWall, drawWall, snapGuard, loadGuard, guardOf, wallCover, classicShield, classicShieldFront } from "./gaoerde.js?v=1798912574";
import { gainHeart, command as kingCommand, crown as kingCrown, copyCrown, kingTick, snapMinions, loadMinions, drawMinions, loyal as kingLoyal, KING_DEF } from "./kairi.js?v=1798912574";
// 竞技场用的格斗角色：玩家、人机、木桩、联机对手都是它。
// 招式和《不死长夜》里一样：三连斩、重击、空中斩、闪避（含完美闪避）、技能波。

export const PLUNGE_DAMAGE = 15;
const GUARD_WALL_MOVE = 0.8; // 高尔德盾墙期间跑速 × 0.8
export const MOVES = {
  l1: { t: 0.26, a0: 0.07, a1: 0.15, rx: 74, ry: 70, dmg: 0.8, kb: 120, up: 0, step: 60 },
  l2: { t: 0.26, a0: 0.07, a1: 0.15, rx: 74, ry: 70, dmg: 0.8, kb: 120, up: 0, step: 60 },
  l3: { t: 0.42, a0: 0.12, a1: 0.22, rx: 92, ry: 90, dmg: 1.5, kb: 300, up: 320, step: 120 },
  air: { t: 0.3, a0: 0.04, a1: 0.2, rx: 70, ry: 90, dmg: 0.9, kb: 140, up: 100, step: 0 },
  heavy: { t: 0.58, a0: 0.3, a1: 0.4, rx: 104, ry: 100, dmg: 2.2, kb: 420, up: 240, step: 40 },
  dash: { t: 0.28, a0: 0.0, a1: 0.24, rx: 96, ry: 84, dmg: 1.2, kb: 0, up: 0, step: 0 } // 闪攻
};
const TIDE = { basicCd: .5, /* 普攻多久能放一发（从上一发起手算）：1 秒 → 0.5 秒（2026-12-25） */ heavyCd: 1.5, warpCd: 2, rewindWindow: 3, ultDashWindow: 1.5, lineDamage: 20, poolRange: 420, range: 520, basicRange: 390, /* 普攻水弹射多远：520 → 390（2026-12-19） */ radius: 60, beltRadius: 80, beltDepth: 45, beltLine: 50, beltWarpCd: 1, beltShotMul: 1.15, beltShotZ: 72, beltEnMul: 1.3, life: 8, reviveHp: 0.2, ultRange: 275 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FLINCH = 0.2, FLINCH_MAX = 3; /* 灵动普攻的小控制：0.2 秒；连着吃 3 下以后护住 */
import { duelOf, duelStats } from "./duel-tank.js?v=1798912574"; /* 三个重装在对决里单独的数 */
const TANK_HIT = { en: 5, t: 3 }; /* 坦克挨打：每下回 5 能量；之后 3 秒伤害乘多少看 duel-tank.js 的 hit */
const TIDE_HIT = { cd: 3, r: 110, kb: 900, t: 0.1 }; /* 潮琳挨打出水潭：3 秒一次；身边 110 内的人被推开，挨打 0.1 秒 */
const ARROW_RANGE = 570; /* 西蒙普通箭射多远：760 → 570（2026-12-19） */
const DODGE_CD = 1; /* 闪避冷却（从开始闪算起）：0.4 → 1 秒（2026-12-19，站长：一直闪打击感不好） */
const rand = (a, b) => a + Math.random() * (b - a);

// 闲材的“记录”：画成一排小蜡烛
function drawCandles(ctx, n, x0, y0, t) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const cx = x0 + i * 8;
    ctx.fillStyle = "#f3e6c8"; ctx.fillRect(cx, y0, 5, 9);
    const fl = 1 + Math.sin(t * 12 + i) * 0.25; ctx.fillStyle = "#ffb15c"; ctx.shadowColor = "#ff9a5c"; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.ellipse(cx + 2.5, y0 - 3, 2, 3.5 * fl, 0, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.restore();
}
/* 「鹿铃」的驯鹿要知道的：脚下的地在哪（平台、箱子也算）、风势满没满、是不是在追云、乘风还剩多久 */
const deerOpt = (f) => ({ tow: () => f.windCloud(), ram: () => (f.st === "chase" && f.t < (f.chaseT || 0.3) ? Math.sign(f.chaseVx) || f.face : 0), big: () => f.rideT || 0, wide: () => f.world.width, st: () => f.duel(),
  floor(x, y) { const W = f.world; let top = W.ground; if (!f.belt) for (const p of [...(W.plats || []), ...(W.solids || [])]) { const h = W.ground - p.h; if (x >= p.x && x <= p.x + p.w && h >= y - 24 && h < top) top = h; } return top; } });
/* 「暖绒」要知道的：脚下的地在哪、攒了几块补丁、百衲衣还剩几秒、盾还剩几成、衣服穿在谁身上（2 对 2 会甩给队友） */
const lambOpt = (f) => ({ floor: deerOpt(f).floor, who() { const L = (f._mates || []).filter((m) => m !== f && m.robeT > 0); return f.robeT > 0 || !L.length ? f : L[0]; }, st() { const w = this.who(); return [f.patches || 0, w.robeT || 0, w.robeT > 0 ? (w.barrier || 0) / Math.max(1, w.robeV || w.max * 0.3) : 0]; } });
/* 「丰年」要知道的：止戈砍多远、怒气多少、还剩几刀真伤、是不是忍着、脚下的地在哪 */
const harvestOpt = (f) => { const W = { ...WRATH_DEF, ...f.char.wrath }; return { ult: W.reach, rage: () => f.wrath || 0, cuts: () => (f.wrathT > 0 ? 3 : f.cuts || 0), quiet: () => !f.remote && (f.quietT || 0) >= W.quiet, floor: deerOpt(f).floor, near: () => f.duel().near }; };
/* 「守岁」要知道的：硬化几成、存了几成、盾墙还剩几秒、朝哪、脚下的地在哪 */
const ramOpt = (f) => { const G = guardOf(f); return { st: () => [(f.hard || 0) / G.hardMax, Math.min(1, (f.stored || 0) / G.storeMax), f.wallT || 0, f.wallDir || f.face, false], floor: deerOpt(f).floor }; };
// 藤希乘风时跑过的风痕：地上一道一道淡绿色的风
function drawWindTrail(ctx, pts, anim) {
  ctx.save(); ctx.lineCap = "round";
  for (const p of pts) {
    const a = Math.min(1, p.life / 0.6) * 0.55;
    ctx.globalAlpha = a; ctx.strokeStyle = "#bff0a8"; ctx.lineWidth = 3;
    const w = Math.sin(anim * 9 + p.x * 0.05) * 3;
    ctx.beginPath(); ctx.moveTo(p.x - 14, p.y - 2 + w * 0.3); ctx.quadraticCurveTo(p.x, p.y - 7 + w, p.x + 14, p.y - 2 - w * 0.3); ctx.stroke();
    ctx.globalAlpha = a * 0.5; ctx.fillStyle = "#e9ffe0"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 15, 3, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}
import { mendDealt, mendTakeMul, mendShare, mendHeavy, mendUlt, copyRobe, mendTick, mendReset, snapMend, loadMend, mendTags, botMend, botRobe } from "./pulis.js?v=1798912574";
import { purseReset, purseMv, purseOf, emptyPurse, purseDry, purseShoot, purseLand, purseHeavy, purseSwing, purseUlt, openClass, purseTick, takeGift, snapPurse, loadPurse, purseUnder, purseOver, coinWave, purseBar, purseTags, botCall, botClass, botHush } from "./luoyin.js?v=1798912574"; /* 洛因 */
import { leanTools, leanReset, leanMv, leanOf, leanSpd, leanHeavy, leanSwing, leanUlt, openTurn, leanTick, leanTaken, leanCover, takeInner, snapLean, loadLean, leanUnder, leanOver, leanBar, leanTags, drawBrave, botLean, botTurn } from "./feier.js?v=1798912574"; /* 费尔 */
import { bareHand, joyPop, joyReset, joyHeavy, joyShoot, joyHop, joyLead, joyUlt, copyLaugh, joyRobe, joyTick, snapJoy, loadJoy, joyTags, joyUnder, joyOver, joyBall, orbKind, joyPlace, botJoy, botLaugh, sackOff, joyLate } from "./xiling.js?v=1798912574";
import { hareUnder, hareOver, hareHit, hareMound, lampRow, lampOn, soilOf } from "./winter-hare-fx.js?v=1798912574"; /* 闲材的「雪兔」 */
import { flashOn, flashOff } from "./flash.js?v=1798912574"; /* 挨打闪白 */
import { sledUnder, sledOver } from "./winter-sled.js?v=1798912574"; /* 喜灵「糖霜」的闪避：雪橇 */
import { candyBack, candyUnder, candyOver, candyPose, candyTop } from "./winter-candy-fx.js?v=1798912574"; /* 喜灵的「糖霜」 */
import { lambBack, lambUnder, lambOver, lambPose, lambHit } from "./winter-lamb-fx.js?v=1798912574"; /* 普利斯的「暖绒」 */
import { deerBack, deerUnder, deerOver, deerPose, deerHit, deerTrail, skis, deerTop } from "./winter-deer-fx.js?v=1798912574"; /* 藤希的「鹿铃」：牵着的驯鹿 */
import { auroraBack, auroraUnder, auroraOver, auroraHit, auroraWave, sealMark, sealOn, glowOf } from "./winter-aurora-fx.js?v=1798912574"; /* 乐尼的「极光」 */
import { harvestBack, harvestUnder, harvestOver, harvestHit } from "./harvest-yangu-fx.js?v=1798912574"; import { harvestPose } from "./harvest-yangu-moves.js?v=1798912574"; /* 岩谷的「丰年」 */
import { ramBack, ramUnder, ramOver, ramHit } from "./newyear-gaoerde-fx.js?v=1798912574"; /* 高尔德的「守岁」 */
import { fwBack, fwUnder, fwOver, fwHit } from "./newyear-weijie-fx.js?v=1798912574"; /* 未结的「烟花」 */
import { wickBack, wickUnder, wickOver, wickHit } from "./lantern-fx.js?v=1798912574"; /* 未结的「灯芯」 */
import { bloomBack, bloomUnder, bloomOver, bloomHit } from "./bloom-selians-fx.js?v=1798912574"; /* 塞连斯的「花开」 */
import { thiefBack, thiefUnder, thiefOver, thiefBed, thiefHit, thiefStep, thiefPose } from "./thief-chenluo-fx.js?v=1798912574"; /* 尘洛的「怪盗」 */
import { koiPools, koiWater, koiBack, koiUnder, koiBed, koiOver, koiHit, koiSink, koiAim } from "./koi-chaolin-fx.js?v=1798912574"; import { koiPose } from "./koi-chaolin-moves.js?v=1798912574"; /* 潮琳的「锦鲤」 */
import { starBack, starUnder, starShots, starOver, starHit, starAim } from "./star-ximeng-fx.js?v=1798912574"; import { starPose } from "./star-ximeng-moves.js?v=1798912574"; /* 西蒙的「追星」 */
import { lavaBack, lavaUnder, lavaOver, lavaShell, lavaHit } from "./lava-yanxin-fx.js?v=1798912574"; import { lavaPose } from "./lava-yanxin-moves.js?v=1798912574"; /* 岩心的「熔岩」 */
import { kiteBack, kiteUnder, kiteOver, kiteHit } from "./kite-beike-fx.js?v=1798912574"; import { kitePose } from "./kite-beike-moves.js?v=1798912574"; /* 贝克的「纸鸢」 */
import { feitieBack, feitieUnder, feitieOver, feitieHit, feitiePose, feitieTop } from "./feitie-fx.js?v=1798912574"; /* 闲材的「飞帖」 */
import { boxBack, boxUnder, boxOver, boxHit, boxWave, boxSeal, boxSealOn } from "./box-lenie-fx.js?v=1798912574"; import { boxPose } from "./box-lenie-moves.js?v=1798912574"; /* 乐尼的「纸箱骑士」 */
import { shadowBack, shadowUnder, shadowOver, shadowHit, shPose, shadowTop } from "./shadow-meimo-fx.js?v=1798912574"; /* 梅墨的「皮影戏」 */
import { voyageBack, voyageUnder, voyageOver, voyageHit } from "./voyage-huona-fx.js?v=1798912574"; /* 霍纳的「远航」 */
import { yxBack, yxUnder, yxOver, yxHit, yxPose } from "./yuanxiao-feier-fx.js?v=1798912574"; /* 费尔的「元宵」 */
import { pdBack, pdUnder, pdOver, pdHit, pdPose } from "./peddler-luoyin-fx.js?v=1798912574"; /* 洛因的「货郎」 */
import { parBack, parUnder, parOver, parHit } from "./newyear-kairi-fx.js?v=1798912574"; /* 凯里的「拜年队」 */
import { addLayer, setBase, tickShield, absorb, layerCount } from "./shield.js?v=1798912574";
import { wrathMv, wrathTaken, wrathInfo, wrathLanded, wrathUlt, judgeSwing, wrathTick, wrathReset, wrathStart, hotCut, tankMul, snapWrath, loadWrath, wrathTags, wrathBar, wrathAura, botPlay, botJudge, WRATH_DEF, isHot, isTank, wrathFree, wrathDash, botBreak } from "./yangu.js?v=1798912574";
import { notchMul, notchMv, notchLanded, notchTaken, notchHeavy, notchStart, notchSwing, notchUlt, standing, notchTick, notchReset, snapNotch, loadNotch, notchUnder, notchOver, notchTags, notchBar, flagAt, botFlag, botStand, NOTCH_DEF, notchOf, onGround } from "./huona.js?v=1798912574"; /* 霍纳 */
import { lanceMul, lanceMv, lanceInfo, lanceUlt, lanceTick, lanceReset, snapLance, loadLance, lanceLook, lanceUnder, lanceTags, lanceGrow, guarding, tipFx, botGuardCity, botSpace, LANCE_DEF } from "./beike.js?v=1798912574"; /* 贝克：长枪、枪尖、城还在 */
import { scribeMv, noteLoss, scribeLanded, scribeHeavy, penMul, scribeUlt, copyRewrite, dropRewrite, scribeTick, scribeReset, snapScribe, loadScribe, scribeTags, scribeDraw, botPen, botRewrite, botCopyRewrite, scribeOf, troupeOf } from "./meimo.js?v=1798912574"; /* 梅墨 */
export const BURROW_SPD = 1.4, BURROW_MAX = 2; // 闲材遁地：地下移速 = 跑速 × 1.4；最多在地下待 2 秒（含钻下去的 0.18 秒）
export const TANK = { lowAt: 0.2 }; // 坦克：血到两成算「残血」到底。加伤、后摇的数都在 duel-tank.js
export const TANK_Z = 96, TANK_NUDGE = 150; // 忍斗坦克：前后判定、出招时往对手那条线挪的速度
export const BS_CD = 5; // 西蒙跳步射击（重击）：5 秒一次，冷却中按住就当普通射箭（2026-12-13，让他靠普攻）
export const BS_KB_CD = 5; // 西蒙跳步射击的击退：5 秒才能再击退一次（冷却中只打伤害）
export const HOVER_MAX = 3; // 乐尼空中按住重击：最多悬停 3 秒，到时间自动放
export const HEAVY_GAP = 0.14; // 塞连斯按住重击：每三下之间停这么久（秒），给对手留出跳、闪、放招的机会
export const ARROW_G = 620, ARROW_SPD = 950; // 西蒙的箭：重力下落（像真的弓箭），越远掉得越多
export class Fighter {
  constructor({ char, colors, name, x, face, world, fx, hpMul }) {
    this.hpMul = hpMul || 1; // 竞技场血量倍数
    this.swift = char.style !== "heavy"; this.MM = char.moveMul || {};
    this.char = char; this.C = colors || char.colors; this.ST = duelStats(char);
    this.name = name || char.name; this.world = world; this.fx = fx;
    this.input = { left: false, right: false, ax: 0, ay: 0, up: false, down: false };
    this.onTidePlunge = null;
    this.onHit = null;   // (目标, 伤害信息) => 默认直接打到目标身上
    this.remote = false; // 联机对手：位置来自网络
    this.reset(x, face);
  }
  // 换角色（联机时对手用的角色由对方决定）
  setChar(char, colors) {
    this.char = char; this.C = colors || char.colors; this.ST = duelStats(char);
    this.swift = char.style !== "heavy"; this.MM = char.moveMul || {};
    this.max = Math.round(this.ST.hp * this.hpMul); this.hp = Math.min(this.hp, this.max);
  }
  reset(x, face) {
    this.arrowFx=[];
    Object.assign(this, { x, y: this.world.ground, vx: 0, vy: 0, face, ground: true, hp: Math.round(this.ST.hp * this.hpMul), max: Math.round(this.ST.hp * this.hpMul), en: 0,
      st: "idle", t: 0, move: null, ultAt: null, oathPending: false, queued: false, hitSet: null, inv: 0.8, anim: 0, jumps: 0, dodgeCd: 0, perfectWin: 0,
      perfected: false, waves: [], dropT: 0, subCd: 0, hitT: 0, lifeUsed: false, spareLife: false, buffT: 0, lsDone: false, tx: x, ty: this.world.ground,
      spellCd: 0, beatNext: 0, beatTap: 0, stunT: 0, shieldT: 0, barrier: 0, barrierT: 0, segHits: null, drT: 0, ccImm: 0, walls: [], spellVec: null }); // 六生相：冷却、眩晕、盾、减伤、免控、思·构的墙
    this.poolVisual = this.waveVisual = null;
    this.tideDash = 0; this.tideLand = null; this.tidePools = []; this.tideAim = null; this.tideCursor = null; this.tideCastFace = null; this.tideGate = 0; this.tideCastCd = 0; this.tideWarpCd = 0; this.tideHurt = []; this.tideBasicReadyAt = 0; this.tideTap = 0; this.tideLine = null; this.tideShots = []; this.tideShift = 0; this.tideRevived = false; this.tidePushZ = 0; this.tideFlow = null; this.tideUltPool = null;
    if (this.char.stone) { this.heavyHeld = false; this.empT = 0; this.empCd = 0; }
    this.wind = 0; this.windHold = 0; this.chaseCd = 0; this.rideT = 0; this.windTrail = []; this.carryT = 0; this.windSlow = 0; this.passing = null; // 藤希：风势、追云冷却、乘风、风痕；被追云顶着跑
    this.sightCd = 0; this.grabCd = 0; this.stealT = 0; this.weakT = 0; this.weakNew = false; this.copyChar = null; this.copyT = 0; this.copyTrueT = 0; this.copyBuffT = 0; this.copyDmgMul = 1; this.copySpdMul = 1; this.copyTrail = false; this.trailSlow = 0; this.copyStrikeT = 0; this.copyLifeUsed = false; this.spareHp = 0; this.constShield = 0; /* 尘洛：看透冷却、拆解冷却、偷伤 / 被拆解、复刻 */
    for (const m of this.minions || []) m.owner = null; this.minions = []; this.heart = 0; this.cmdCd = 0; this.kingT = 0; this.turnArmed = true; this.copyKingMul = 1; /* 凯里：分灵手下、人心、号令冷却、称王、倒戈（每回合一次） */
    this.hard = 0; this.hardT = 0; this.wallT = 0; this.wallDir = 0; this.stored = 0; this.blockHits = 0; this.guardCd = 0; this.ramPending = 0; this.ramPow = 1; mendReset(this); joyReset(this); wrathReset(this); scribeReset(this); notchReset(this); lanceReset(this); purseReset(this); leanReset(this); /* 高尔德：硬化层数、盾墙、举盾存的伤害（尘洛复刻盾墙也用） */
    this.input.left = this.input.right = false; this.noBlink = true; clearHp(this); // 开场的无敌不闪
  }
  get ko() { return this.st === "ko"; }
  /* 血量每变一次都记账（nums.js）：打中的地方用 num 跳数字，没跳的由 arena.js 每帧补 */
  get hp() { return this._hp; }
  set hp(v) { bookHp(this, v); }
  num(n, kind, o) { if (kind !== "shield") paid(this, n); if (kind !== "shield" && kind !== "heal" && !this.remote) noteLoss(this, n); /* 梅墨的大招要知道最近掉了多少血 */ if (n > 0 && this.fx.num) this.fx.num(this, n, kind, o); }
  get dodgeAtk() { return canDodgeAtk(this.char); } /* 有没有闪攻：看职业（characters.js） */
  dzY(f) { return this.belt && f.belt ? (f.z || 0) - (this.z || 0) : 0; } // 忍斗：前后位置会让 y 也错开，比高低时要扣掉
  zOk(f, tol = 48) { return !this.belt || !f.belt || Math.abs(f.z - this.z) <= tol; } // 平面模式：前后差太多就打不到
  // 大招能量：每个角色攒法不同（char.energy：hit = 普攻打中一次给多少，heavy = 重击打中一次给多少，max = 上限，200 就是能存两个）
  get enMax() { return (this.char.energy && this.char.energy.max) || 100; }
  gainEn(v) { if (this.notch && this.notch.ultT > 0) return; /* 霍纳：站出来的几秒不攒大招 */ if (guarding(this)) return; /* 贝克：城还在的几秒不攒 */ if (this.char.stone && this.constT > 0) return; /* 岩心恒定期间不攒大招，免得一直放大招（2026-12-15） */ if (this.wrathT > 0) v *= WRATH_DEF.burstEn; /* 岩谷：止戈之后那 5 秒不攒大招 */ if (this.belt && this.char.tide) v *= TIDE.beltEnMul; /* 忍斗：潮琳攒大招快 30%（2026-12-14） */ let e = Math.min(this.enMax, this.en + v); if (Math.abs(e - Math.round(e)) < 0.01) e = Math.round(e); this.en = e; } // 100/9 加 9 次要正好是 100，不能差一点点
  stoneAdd(v) { if (!this.char.stone) return; this.stoneB = Math.min(100, (this.stoneB || 0) + v); this.stoneIdle = 3; } // 岩心被动条：打人、挨打都涨，3 秒没交手开始慢慢掉
  stoneDr() { return this.char.stone ? 0.2 * (this.stoneB || 0) / 100 : 0; } // 被动条满 = 减伤 20%
  enFor(heavy) { const E = this.char.energy; return E ? (heavy ? E.heavy : E.hit) : (heavy ? 12 : 7); }
  get atkV() { return this.ST.atk * (this.buffT > 0 ? 1.5 : 1) * this.windMul("dmg") * this.anaMul("dmg") * this.tankDmg() * (this.rageT > 0 ? duelOf(this.char).hit : 1) * (this.braveT > 0 ? leanOf(this).braveDmg : 1) * lanceMul(this); } /* rageT：坦克挨打后伤害 +15% */
  // 坦克（塞连斯、岩心）：对决里伤害乘多少、残血加多少，看 duel-tank.js。tankLow：满血 0 → 两成血 1
  tankLow() { return this.swift || !this.max ? 0 : clamp((1 - this.hp / this.max) / (1 - TANK.lowAt), 0, 1); }
  tankDmg() { return this.swift ? 1 : duelOf(this.char).dmg * (1 + duelOf(this.char).low * this.tankLow()); }
  hpLocked() { return this.char.id === "selians" && (this.oathLockT > 0 || (this.remote && this.armorT > 0)); } // 塞连斯大招期间锁血   // 未结强化：伤害 ×1.5；藤希风势：最多 +50%
  get spdV() { return this.ST.speed * (this.buffT > 0 ? 1.25 : 1) * this.windMul("spd") * this.anaMul("spd") * (1 - (this.windSlow || 0)) * (this.belt && !this.swift ? 1.1 : 1) * (this.char.lean ? leanSpd(this) : 1); } /* 费尔：越怕跑得越快 */ // 忍斗：坦克（塞连斯、岩心）跑快 10%（2026-12-14） // 未结强化：移速 ×1.25；藤希风势：最多 +50%；踩在藤希的风痕上：慢 30%
  windCloud() { return !!this.char.wind && !this.ko && ((this.wind || 0) >= (this.rig && this.rig.ride ? KEEP : 99.5) || this.rideT > 0) && !["hurt", "stun", "dodge", "chase"].includes(this.st); } // 藤希：风势满了脚下踩着云，跳起来云也跟着（挨打、闪避、冲刺时不画）
  fear() { const A = this.char.analyze; return !!A && !this.ko && this.hp > 0 && this.hp < this.max * A.fear; } // 尘洛·怕死：血量低于 30%
  anaMul(k) { // 尘洛拆解：偷伤 +30% / 被拆解 -30%；怕死：快、伤害低；复刻来的强化
    const A = this.char.analyze, f = this.fear();
    if (k === "dmg") return (this.stealT > 0 ? 1 + ((A && A.steal) || 0.3) : 1) * (this.weakT > 0 ? 0.7 : 1) * (f ? A.fearDmg : 1) * (this.copyBuffT > 0 ? this.copyDmgMul || 1 : 1);
    return (f ? A.fearSpd : 1) * (this.copyBuffT > 0 ? this.copySpdMul || 1 : 1);
  }
  windMul(k) { const W = this.char.wind; return W ? 1 + W[k] * (this.wind || 0) / 100 : 1; } // 藤希：风势 0～100 对应的倍数
  // 血归零：有第二条命就原地满血站起来，否则倒下
  down() {
    if (this.hpLocked() && !this._noLock) { this.hp = Math.max(1, this.hp); return; } // 塞连斯静默之誓：锁血，血不会掉到 1 以下（2026-12-14）；岩谷的止戈和之后 5 秒的真伤（_noLock）砍得穿
    if (this.spareLife) {
      this.spareLife = false; this.hp = Math.max(1, Math.round(this.max * (this.spareHp || 1))); this.inv = 1.5; this.st = "hurt"; this.t = 0;
      this.fx.text(this.x, this.y - 130, this.spareHp ? "复刻 · 未结" : "未结", this.C.glow, true); this.spareHp = 0; /* 尘洛复刻的第二条命：只回 70% */ this.fx.flash = 0.25; if (!this._wick) this.fx.burst(this.x, this.y - 45, this.C.glow, 24, 260); sfx.from(this).revive();
      return;
    }
    if (this.char.tide && !this.tideRevived) {
      const pool = this.nearestTidePool(this.tidePools);
      if (pool && this.shiftTide(pool)) {
        this.tideRevived = true; this.tideHurt = []; // 归潮之后，之前挨的打不能再回溯
        this.hp = Math.max(1, Math.round(this.max * TIDE.reviveHp));
        this.burnT = 0; this.execP = null; this.stunT = 0;
        this.inv = Math.max(this.inv, 0.6);
        this.fx.text(this.x,this.y-112,"归潮",this.C.glow,true);
        return;
      }
    }
    this.st = "ko"; this.t = 0; this.fx.slow = 1; this.fx.shake = Math.max(this.fx.shake || 0, 12); /* t 从 0 算：倒地动画每次都从头播（以前接着挨打的时间，有时直接跳到躺平） */
  }
  busy() { return this.st === "block" || this.st === "hover" || this.st === "burrow" || this.st === "emerge" || this.st === "hurt" || this.st === "stun" || this.st === "dodge" || this.st === "skill" || this.st === "ko" || this.st === "aim" || this.st === "plunge" || this.st === "chase" || (this.st === "land" && !this.swift); } // 灵动型落地可以直接取消
  // 下砸门槛：二段跳之后，或者离脚下地面 / 平台够高
  canPlunge() {
    const W = this.world;
    const floor = (W.solids ? W.plats.concat(W.solids) : W.plats).filter((pl) => this.x > pl.x - 6 && this.x < pl.x + pl.w + 6 && W.ground - pl.h > this.y).reduce((m, pl) => Math.min(m, W.ground - pl.h), W.ground);
    return this.jumps >= 2 || floor - this.y >= 130;
  }

  // ---------- 操作 ----------
  press(a, down) {
    if (this.constT > 0 && down && (a === "jump" || a === "dodge" || a === "up" || a === "skill")) return; // 恒定中：不能跳、不能闪
    if (a === "left" || a === "right") { this.input[a] = down; if (down) { this.input.stepDir = a === "left" ? -1 : 1; this.input.stepT = 0.12; } return; } // 点一下方向也会走一小步
    if (a === "walk") { this.input.walk = down; return; } // 摇杆推的力度：0.35～1
    if (a === "aim") {
      this.input.ax = down[0]; this.input.ay = down[1];
      if (Math.hypot(down[0], down[1]) >= 0.3) { this.input.lx = down[0]; this.input.ly = down[1]; this.input.lt = performance.now(); }
      return;
    }
    if (this.belt && (a === "jump" || a === "down")) { this.input[a === "jump" ? "up" : "down"] = down; return; } // 平面模式：上下 = 往里 / 往外走，不跳
    if (a === "jump") {
      this.input.up = down;
      const I = this.input;
      if (down && Math.hypot(I.ax, I.ay) < 0.3) { I.lx = (I.right ? 1 : 0) - (I.left ? 1 : 0); I.ly = -1; I.lt = performance.now(); }
    }
    if (a === "down") this.input.down = down;
    if (a === "skillaim") { this.aimVec = down; return; }
    if (a === "spellaim") { this.spellVec = down; return; }
    if (a === "atkaim") { this.input.atkAim = down; return; }
    if (a === "hoveraim") { this.input.hAim = down; return; }
    if (a === "tideaim" && this.char.tide) {
      const delta = Array.isArray(down) ? down : down?.delta;
      this.steerTideAim(!this.ko && !this.remote ? delta : null,down?.view);
      return;
    }
    if (a === "tidecast" && this.char.tide) {
      if (this.tideCursor) this.steerTideAim([0,0],down?.view);
      const point = this.tideAim;
      this.steerTideAim(null);
      if (point && !this.remote && !this.ko && !this.busy()) this.fireTide(true,point,down?.view);
      return;
    }
    if (a === "atkdir") { this.input.meleeAim = down; return; } // 攻击键拖的方向（下一刀朝这边） // 乐尼空中蓄力：按住攻击键拖的方向
    if (a === "atkhold") { this.atkHold = down; return; }               // 西蒙：按住攻击键时显示辅助线（false = 松手）           // 西蒙：拖攻击键自己瞄
    if (a === "spellhold") { this.spellHold = down; return; }          // 按住六生相键：显示落点 / 范围预览（false = 松手）
    if (a === "skillcancel") { this.skillPending = false; if (this.st === "aim") { this.st = this.ground ? "idle" : "jump"; this.t = 0; this.aimVec = null; this.aimHold = false; } return; } // 大招拖到取消区松手：不放，能量不扣
    if (a === "aimhold") { this.aimHold = down; return; }             // 手指停在取消区：先不自动放
    if (a === "dodgedir") { this.input.dodgeDir = down; this.input.dodgeT = performance.now(); return; }
    if (a === "skill" && !down) { if (this.skillPending) { this.skillPending = false; this.skill(true); return; } this.releaseSkill(); return; } // 不用瞄的大招：松手才放（拖到取消区就不放）
    if (a === "heavy") this.heavyHeld = down; // 塞连斯：按住重击 = 一轮接一轮地砍
    if (a === "heavy" && this.char.guard) { guardHeavy(this, down); return; }
    if (a === "heavy" && down && this.char.mend && !this.remote && mendHeavy(this)) return; /* 普利斯：有补丁就缝补，没有就照常重击 */ // 高尔德：按住举盾，松手还一矛
    if (a === "heavy" && !down && this.st === "hover" && !this.remote) { this.hoverFire(); this.input.hAim = null; return; } // 乐尼：空中松手 → 朝瞄的方向放新月斩
    if (!down || this.remote || this.ko) return;
    if (a === "attack") this.attack();
    else if (a === "heavy") {
      if (this.char.wind) { this.chase(); return; } // 藤希：重击 = 追云
      if (this.char.king) { kingCommand(this); return; } // 凯里：重击 = 号令（手下闪回身边）
      if (this.char.tide) {
        if (!this.busy()) this.fireTide(true,null,down?.view);
        return;
      }
      if (this.char.notch) { notchHeavy(this); return; } /* 霍纳：重击 = 插旗 / 拔旗横扫 */
      if (this.char.lean) { leanHeavy(this); return; } /* 费尔：重击 = 投靠 / 翻脸 */
      if (this.char.purse) { purseHeavy(this); return; } /* 洛因：重击 = 收账；没账可收就照常普攻 */
      if (this.char.joy) { if (!joyHeavy(this)) this.attack(); return; } /* 喜灵：重击 = 留杖 / 和拐杖换位；都用不了就照常普攻 */
      if (this.char.style === "ranged" && this.bsCd > 0) { if (!this.bot && !this.remote && !(this._bsCdTip > this.anim)) { this._bsCdTip = this.anim + .6; this.fx.text(this.x, this.y - 118, `跳射 ${this.bsCd.toFixed(1)}`, "#d8e8c8"); } this.attack(); return; } // 西蒙：跳步射击 5 秒冷却，冷却中按住就当普通射箭
      if (this.char.burrow) { // 闲材：重击 = 遁地
        if (this.st === "burrow") { this.emerge(); return; }
        if (this.burrowCd > 0) { if (!this.bot) this.fx.text(this.x, this.y - 120, `遁地 ${this.burrowCd.toFixed(1)}`, "#d8d2e6"); return; }
        if ((!this.busy() || this.st === "attack") && this.ground) { this.act = (this.act || 0) + 1; this.sinkHit = new Set(); this.st = "burrow"; this.t = 0; this.move = null; this.vx = 0; this.fx.burst(this.x, this.y, soilOf(this), 16, 200); this.fx.shake = Math.max(this.fx.shake, 3); }
        return;
      }
      if (this.char.autoWave && !this.ground && !this.belt && (!this.busy() || this.st === "attack")) { // 乐尼：空中按住重击 = 悬停蓄力（最多 3 秒），拿摇杆瞄方向，松手放带控制的新月斩
        this.act = (this.act || 0) + 1; this.st = "hover"; this.t = 0; this.move = null; this.vx = 0; this.vy = 0; this.fx.burst(this.x, this.y - 50, this.C.glow, 8, 120); return;
      }
      if (this.char.analyze && this.grabCd > 0) { if (!this.bot && !(this._grabTip > this.anim)) { this._grabTip = this.anim + 0.6; this.fx.text(this.x, this.y - 118, `拆解 ${this.grabCd.toFixed(1)}`, "#f2dc8a"); } return; } // 尘洛：拆解冷却 3 秒
      if (!this.busy() && (this.ground || this.char.style === "ranged") && !(this.st === "attack" && this.move === "heavy")) this.start("heavy"); // 西蒙：走路、跳在空中也能跳步射击
    }
    else if (a === "jump") this.jump();
    else if (a === "dodge") this.dodge();
    else if (a === "skill") this.skill();
    else if (a === "spell") this.castSpell();
    else if (a === "down") {
      if (this.char.tide && !this.ground && !this.busy() && this.tideGate===2) this.tideGate=3;
      if (this.ground && this.y < this.world.ground - 1 && !this.onSolid(this.y)) { this.dropT = 0.25; this.ground = false; } // 实心障碍物上不能往下穿
      else if (!this.ground && !this.busy() && this.canPlunge()) { this.act = (this.act || 0) + 1; this.st = "plunge"; this.t = 0; this.vx = 0; this.vy = 1500; this.buf = null; } // 空中下砸
      else if (!this.ground && !this.busy() && this.st !== "attack") this.vy = Math.max(this.vy, 1300); // 不够格：只快速落下，没伤害
    }
  }
  start(name) {
    if (!(this.char.stone && name === "heavy")) this.aimMelee(name); // 岩心蓄力时保留拖动瞄准，到挥剑才用
    if (this.char.notch) notchStart(this, name); /* 霍纳：拔旗，旗先飞回手里 */
    if (this.char.wrath) wrathStart(this); /* 岩谷：出手了，不算「忍着」 */
    if (this.char.scribe && name === "heavy") scribeHeavy(this); /* 梅墨·落笔：出手那一刻书页全用掉 */
    if (this.belt) { const T = (this._targets || []).find((f) => !f.ko); if (T && Math.abs(T.x - this.x) > 4) this.face = Math.sign(T.x - this.x); } // 忍斗：出招那一下朝着对手，这一招打完前不转身
    // 乐尼：出两下普攻（空挥也算）就存一记重击，5 秒内下一下普攻必定是这记重击（没有控制）
    if (this.char.autoWave && /^(l[1-3]|air)$/.test(name) && this.hReady > 0) { // 乐尼：前两刀都打中了，第三刀放出新月斩（没有控制）
      this.hReady = 0; this.lc = 0;
      this.st = "skill"; this.t = 0; this.fired = false; this.skillDir = [this.face, 0]; this.quickWave = true; this.queued = false;
      if (!this.remote) this.fx.text(this.x, this.y - 120, "破魔斩", this.C.glow);
      return;
    }
    const auto = this.swift && !this.char.noAutoHeavy && !this.char.autoWave && /^(l[1-3]|air)$/.test(name) && this.hReady > 0; // 地上空中都能放
    if (auto) { name = "heavy"; this.hReady = 0; this.lc = 0; }
    else if (this.swift && !this.char.noAutoHeavy && !this.char.autoWave && /^(l[1-3]|air|dash)$/.test(name)) { /* 地上、空中、冲刺斩都算 */ this.lc = (this.lc || 0) + 1; if (this.lc >= 2) { this.lc = 0; this.hReady = 5; if (!this.remote) this.fx.text(this.x, this.y - 120, "重击就绪", "#ffe08a"); } }
    let M = this.mv(name); if (auto) M = { ...M, cc: false };
    if (this.char.stone) { // 岩心：重击 = 给下一下普攻上强化（2 秒内有效，过时自动消失）；强化普攻没有控制，打中直接刷新大招。普攻后摇看 TANK_REC，强化普攻后摇 2 秒
      const S = this.char.stone;
      if (name === "heavy") { if (this.empCd > 0) { if (!this.bot && !this.remote && !(this._empTip > this.anim)) { this._empTip = this.anim + 0.6; this.fx.text(this.x, this.y - 118, `强化 ${this.empCd.toFixed(1)}`, "#d8c79a"); } return; } this.empCd = S.empCd; this.empT = S.emp; if (!this.remote) { this.fx.text(this.x, this.y - 120, "强化", this.C.glow); if (!this._lava) this.fx.burst(this.x, this.y - 45, this.C.glow, 10, 160); } return; }
      this.empOn = this.empT > 0; this.empHit = false;
      if (this.empOn) { this.empT = 0; M = { ...M, dmg: M.dmg * S.empDmg, cc: false, t: M.a1 + S.empRec }; }
    }
    if (!this.swift && M.t > M.a1) { const low = this.tankLow(); if (low > 0) M = { ...M, t: M.a1 + (M.t - M.a1) * (1 - duelOf(this.char).rec * low) }; } // 坦克：血越少后摇越短，两成血时后摇少一半（2026-12-14）
    this.M = M; if (beatOf(this.char, name)) this.beatNext = this.anim + Math.min(M.t, beatOf(this.char, name)); /* 塞连斯、岩心：0.8 秒一下。岩心强化那一下后摇 2 秒，照旧能用闪取消，不算进来 */
    if (M.grab) { this.grabCd = this.char.analyze.grabCd; this.vx = this.face * 260; } // 尘洛：拆解往前一抓
    if (this.char.tide) this.tideCastFace = Math.sign((this.nearFoe(900)?.x ?? this.x)-this.x) || this.face;
    else if (M.shoot && !this.belt) { const T = this.nearFoe(); if (T) this.face = Math.sign(T.x - this.x) || this.face; } // 西蒙：出手先转向最近的对手
    this.passing = null;
    this.act = (this.act || 0) + 1; this.st = "attack"; this.move = name; this.t = 0; this.queued = false; this.autoH = auto; this.hitSet = new Set(); this.slashed = false; this.dashAtk = false; this.lsDone = false; this.enDone = false; this.segHits = new Set(); this.landed = false;
    if (M.step && this.ground) this.vx = this.face * M.step * 2.2;
    if (this.char.wind && name === "l3" && (this.wind || 0) >= this.char.wind.pass) this.windPass(); // 藤希：风势过半，第三下从对手身边穿过去
    this.shot = false;
    if (M.backstep) { // 西蒙跳步射击：5 秒一次
      // 位移方向：按着左右 → 往那边；拖着手动瞄 → 往瞄的反方向（往下射就往上跳）；都没有 → 地上往后、空中往上
      const I = this.input, D = Math.hypot(I.ax || 0, I.ay || 0) >= 0.4 ? [I.ax, I.ay] : [(I.right ? 1 : 0) - (I.left ? 1 : 0), (I.down ? 1 : 0) - (I.up ? 1 : 0)];
      const hd = Math.abs(D[0]) >= 0.4 ? Math.sign(D[0]) : 0, vu = D[1] <= -0.4 ? Math.min(1, -D[1]) : 0, has = hd || vu, m = this.manualAim();
      const up = has ? vu : m ? Math.max(0, m[1]) : (this.ground ? 0 : 1); // 摇杆 / 方向键往上推 = 往上跳；拖着瞄 = 往瞄的反方向；都没有：地上往后、空中往上
      this.bsCd = BS_CD; this.vx = has ? hd * 560 : m ? -m[0] * 560 : (this.ground ? -this.face * 560 : 0);
      if (!this.belt) {
        const J = this.ST.jump;
        if (this.ground) this.vy = -(300 + up * (J - 300));
        else if (!this.airLeap) { this.airLeap = true; this.jumps = Math.min(this.jumps, 1); this.vy = Math.min(this.vy, -(300 + up * (J * 0.85 - 300))); } /* 刚跳起来更快的话保留跳的速度 */ // 空中第一次跳步：往上弹、还回一次空中跳（四连跳）
        else if (this.vy > 0) this.vy = 0; // 同一次空中再跳步：不往上弹，只是停一下下落（不会无限飞天）；正在往上跳就不打断
        this.ground = false;
      }
    }

  }
  // ---------- 藤希 ----------
  // 掠击第三下：冲过对手身边，落在他背后（打中判定改成身子前后都算）
  windPass() {
    const T = this.nearFoe(170);
    if (!T || !this.zOk(T, 40) || Math.abs(T.y - this.dzY(T) - this.y) > 90) return;
    const d = (T.x - this.x) * this.face;
    if (d < -10 || d > 150) return;
    const room = this.face > 0 ? this.world.width - 20 - this.x : this.x - 20, go = Math.min(d + 55, room);
    if (go < d + 20) return; // 对手贴着墙：穿不过去，照常打
    this.lungeT = 0.16; this.lungeV = this.face * go / 0.16; this.passing = T; this.lg = null;
    if (!this.remote) this.fx.burst(this.x, this.y - 40, this.C.glow, 6, 160);
  }
  // 追云：花掉全部风势往前冲，风势越多冲得越远、越疼；撞上的第一个人被顶着一起跑
  chase() {
    const W = this.char.wind;
    if (this.ko || (this.busy() && this.st !== "chase") || this.st === "chase" || (!this.ground && !this.belt)) return;
    if (this.st === "attack") { const M = this.M || this.mv(this.move); if (this.t < M.a1) return; } // 普攻挥完才能接追云
    if (this.chaseCd > 0) { if (!this.bot && !this.remote) this.fx.text(this.x, this.y - 120, `追云 ${this.chaseCd.toFixed(1)}`, "#d8f0c8"); return; }
    const ride = this.rideT > 0, k = (ride ? 100 : this.wind || 0) / 100, dist = W.chaseMin + (W.chaseMax - W.chaseMin) * k;
    let dx = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0), dz = 0;
    if (this.belt) { // 忍斗：直接朝对手冲（左右 + 前后）
      const T = this.nearFoe(900);
      if (T) { dx = T.x - this.x; dz = (T.z || 0) - (this.z || 0); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (Math.abs(dx) < 0.25) dx = 0.25 * (Math.sign(dx) || this.face); }
      else { dx = this.face; }
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    } else if (!dx) { const T = this.nearFoe(600); dx = T && Math.abs(T.x - this.x) > 4 ? Math.sign(T.x - this.x) : this.face; }
    if (Math.abs(dx) > 0.01) this.face = Math.sign(dx);
    this.chaseVx = dx * W.chaseSpd; this.chaseVz = dz * W.chaseSpd; this.chaseT = dist / W.chaseSpd;
    this.chaseDmg = W.chaseDamage;
    this.chaseCd = ride ? W.rideCd : W.chaseCd;
    if (!ride) this.wind = 0;
    this.act = (this.act || 0) + 1; this.st = "chase"; this.t = 0; this.move = null; this.queued = false; this.hitSet = new Set(); this.chaseHit = null; this.lungeT = 0;
    this.dashPose = dashPose(Math.sign(dx) || this.face, 0, this.face); this.ghostT = 0;
    if (!this.remote) { this.fx.burst(this.x, this.y - 20, this._deer ? "#fff0cf" : this.C.glow, 10 + Math.round(12 * k), 240); this.fx.shake = Math.max(this.fx.shake || 0, 2 + 3 * k); sfx.from(this).dash(this.char.id); }
  }
  updateChase(dt, targets) {
    const W = this.char.wind, run = this.t < this.chaseT;
    if (run) {
      this.vx = this.chaseVx; if (this.belt) this.vz = this.chaseVz;
      const dir = Math.sign(this.chaseVx) || this.face;
      if (this.chaseHit && ((dir > 0 && this.x > this.world.width - 62) || (dir < 0 && this.x < 62))) { this.t = this.chaseT; this.vx = 0; } // 顶着人到了场边：自己停在墙前，对手撞上去
      if (!this.chaseHit) for (const f of targets) {
        if (f.ko || this.hitSet.has(f)) continue;
        const b = f.hurtbox(), front = ((b.x0 + b.x1) / 2 - this.x) * dir;
        if (front > -18 && front < 40 && b.y1 - this.dzY(f) > this.y - 100 && b.y0 - this.dzY(f) < this.y + 10 && this.zOk(f, 34)) {
          this.hitSet.add(f); if (!f.minion) this.gainEn(this.enFor(true)); this.windHold = W.hold;
          const left = Math.max(0.12, this.chaseT - this.t + 0.08);
          const r = this.hit(f, { dmg: this.chaseDmg, kb: 0, up: 40, dir, heavy: true, cc: true, carry: [dir * W.chaseSpd, +left.toFixed(2), Math.round(this.ST.atk * W.wallDmg * 2), W.wallStun] });
          if (r !== "dodged" && r !== "perfect" && r !== "immune" && r !== "blocked" && !f.minion) this.chaseHit = f; /* 撞到凯里的分灵：打一下，不顶着走 */
          if (!this.remote) { if (!this._deer) this.fx.slash(this.x, this.y - 50, this.face, this.C.glow); this.fx.shake = Math.max(this.fx.shake || 0, 6); }
          break;
        }
      }
      this.ghostT -= dt;
      if (this.ghostT <= 0) { this.ghostT = 0.035; if (skinOf(this.char) !== "classic" && !this._deer) this.fx.parts.push({ ghost: true, x: this.x, y: this.y, vx: 0, vy: 0, face: this.face, pose: this.dashPose, life: 0.2, col: this.C.glow }); }
      if (Math.random() < 0.9) this.fx.parts.push({ x: this.x + rand(-8, 8), y: this.y - rand(5, 60), vx: -this.vx * 0.25, vy: rand(-20, 20), life: 0.25, col: Math.random() < 0.5 ? glowOf(this, this.C.glow) : "#ffffff", r: 2.5 });
    } else {
      this.vx *= Math.pow(0.002, dt); if (this.belt) this.vz = 0;
      if (this.t > this.chaseT + 0.2) { this.st = this.ground ? "idle" : "jump"; this.chaseHit = null; }
    }
  }
  // 被追云顶到场边：撞墙，再受一次伤害并眩晕
  wallSlam() {
    const dir = Math.sign(this.carryV) || 1; this.carryT = 0; this.vx = 0; this.inv = 0;
    this.receive({ dmg: this.carryWall || 0, kb: 0, up: 0, dir, heavy: true, cc: false, stun: this.carryStun || 0.6 });
    this.fx.shake = Math.max(this.fx.shake || 0, 10); this.fx.burst(this.x + dir * 14, this.y - 45, "#d8f0c8", 18, 260);
    this.fx.text(this.x, this.y - 135, "撞墙", "#d8f0c8", true);
  }
  // 风势：跑起来涨，站着不动掉，挨打掉得更快；打中人后 1 秒不掉。乘风期间一直满，跑过的地方留下风痕
  windTick(dt, moving) {
    const W = this.char.wind;
    this.chaseCd = Math.max(0, (this.chaseCd || 0) - dt); this.windHold = Math.max(0, (this.windHold || 0) - dt);
    const go = this.st === "dodge" || ((moving || (this.belt && this._zd)) && ["idle", "run", "jump", "attack"].includes(this.st));
    if (this.rideT > 0) {
      this.rideT = Math.max(0, this.rideT - dt); this.wind = 100;
      this.trailT = (this.trailT || 0) - dt;
      if (this.ground && (go || this.st === "chase") && this.trailT <= 0) { this.trailT = 0.05; this.windTrail.push({ x: this.x, y: this.y, z: this.z || 0, life: W.trailLife }); }
      if (this.rideT <= 0 && !this.remote) this.fx.text(this.x, this.y - 120, "乘风结束", "#d8f0c8");
    } else if (go) this.wind = Math.min(100, (this.wind || 0) + W.gain * dt);
    else if (this.st === "hurt" || this.st === "stun") this.wind = Math.max(0, (this.wind || 0) - W.hurtDecay * dt);
    else if (this.st !== "chase" && !(this.windHold > 0)) this.wind = Math.max(0, (this.wind || 0) - W.decay * dt);
    for (const p of this.windTrail) p.life -= dt;
    if (this.windTrail.length) this.windTrail = this.windTrail.filter((p) => p.life > 0);
  }
  // 对手站在藤希的风痕上：慢 30%
  windSlowFrom(targets) {
    let v = 0;
    for (const T of targets) {
      const sl = T.char && T.char.wind ? T.char.wind.slow : T.trailSlow || 0; // 尘洛复刻的乘风：风痕慢 21%
      if (!sl || !T.windTrail || !T.windTrail.length) continue;
      for (const p of T.windTrail) if (Math.abs(this.x - p.x) < 26 && (this.belt ? Math.abs((this.z || 0) - p.z) < 22 : this.ground && Math.abs(this.y - p.y) < 8)) { v = Math.max(v, sl); break; }
    }
    this.windSlow = v;
  }
  // 闲材：从地下钻出来，顺手把身边的人顶飞
  emerge() {
    if (this.st !== "burrow") return;
    this.act = (this.act || 0) + 1; this.st = "emerge"; this.t = 0; this.burrowCd = 3; this.gainBarrier(0.1); /* 钻出来：得到 10% 最大生命的护盾 */ this.hitSet = new Set(); this.fx.burst(this.x, this.y, soilOf(this), 22, 260); this.fx.shake = Math.max(this.fx.shake, 6); if (!this.remote) sfx.from(this).emerge(skinOf(this.char) === "feitie" ? "feitie" : this._hare);
  }
  nearFoe(range = 820) { let best = null, bd = range; for (const f of this._targets || []) { if (f.ko || f.st === "burrow") continue; const d = Math.abs(f.x - this.x); if (d < bd) { bd = d; best = f; } } return best; }
  // 西蒙的箭：拖了方向就朝那边，不然自动瞄最近的对手
  manualAim() { const v = this.input.atkAim || (Array.isArray(this.atkHold) ? this.atkHold : null); if (!v) return null; const l = Math.hypot(v[0], v[1]); return l > 0.3 ? [v[0] / l, v[1] / l] : null; } // 西蒙手动瞄的方向（松手那一下 / 还按着拖）
  shootDir(peek) {
    let v = peek ? (Array.isArray(this.atkHold) ? this.atkHold : null) : (this.input.atkAim || (Array.isArray(this.atkHold) ? this.atkHold : null)); if (!peek) { this.input.atkAim = null; this.autoTarget = null; }
    if (v && Math.hypot(v[0], v[1]) > 0.3) { const l = Math.hypot(v[0], v[1]); v = [v[0] / l, v[1] / l]; } // 自己瞄：照手指方向（忍斗里往上拖 = 往里射，往下拖 = 往外射）
    else { const T = this.nearFoe(); v = T ? (this.belt ? this.beltAim(T) : this.char.joy ? joyLead(this, T) : this.leadAim(T)) : (this.belt ? this.beltStick() : [this.face, 0]); if (!peek) this.autoTarget = T; } // 自动：预判对手走位 + 补上下落；忍斗没人可瞄就照摇杆方向
    return v;
  }
  // 忍斗（平面模式）的箭在地面这一层飞：[左右, 前后]，前后正 = 往外（屏幕往下）。直接朝对手现在 / 待会儿站的地方
  beltAim(T) {
    const tvx = T.remote ? (T.nvx || 0) : (this.bot && T._vxS != null ? T._vxS : (T.vx || 0)), tvz = T.remote ? (T.nvz || 0) : (T.vz || 0); /* 联机：按对面发来的速度预判（以前不预判，走动的人射不中） */
    let px = T.x, pz = T.z ?? this.z;
    for (let i = 0; i < 3; i++) { const t = Math.hypot(px - this.x, pz - this.z) / ARROW_SPD; px = T.x + tvx * t; pz = clamp((T.z ?? this.z) + tvz * t, 0, this.belt.D); }
    const X = px - this.x, Z = pz - this.z, l = Math.hypot(X, Z);
    return l < 1 ? [this.face, 0] : [X / l, Z / l];
  }
  beltStick() { // 忍斗里够不着对手时：照摇杆方向射（往上推 = 往里），没推就朝面朝的方向
    const I = this.input; let x = (I.right ? 1 : 0) - (I.left ? 1 : 0), z = (I.down ? 1 : 0) - (I.up ? 1 : 0);
    if (!x && !z && Math.hypot(I.ax || 0, I.ay || 0) >= 0.4) { x = I.ax; z = I.ay; }
    const l = Math.hypot(x, z); return l ? [x / l, z / l] : [this.face, 0];
  }
  // 自动瞄准：算出箭飞过去要多久，对手那时会在哪，再按重力把弓抬高，让箭正好落在他身上
  leadAim(T) {
    const s = ARROW_SPD, g = ARROW_G, s2 = s * s, sx = this.x, sy = this.y - 52;
    const tvx = T.remote ? (T.nvx || 0) : (this.bot && T._vxS != null ? T._vxS : (T.vx || 0)), tvy = T.ground ? 0 : T.remote ? (T.nvy || 0) : (T.vy || 0); /* 联机：按对面发来的速度预判 */
    let t = Math.abs(T.x - sx) / s, d = [Math.sign(T.x - sx) || this.face, 0];
    for (let i = 0; i < 4; i++) {
      const zOff = this.belt ? (T.z || 0) - (this.z || 0) : 0; // 忍斗：对手站得靠里 / 靠外，只是前后位置不同，不是更高更低
      const px = clamp(T.x + tvx * t, 20, this.world.width - 20), py = Math.min(T.y + tvy * t, (T.world || this.world).ground) - 42 - zOff;
      const X = px - sx, ax = Math.max(1, Math.abs(X)), Y = sy - py; // Y：目标比箭高多少（往上为正）
      const disc = s2 * s2 - g * (g * ax * ax + 2 * Y * s2);
      const th = disc < 0 ? Math.PI / 4 : Math.atan((s2 - Math.sqrt(disc)) / (g * ax)); // 射程不够就 45 度
      d = [(Math.sign(X) || this.face) * Math.cos(th), -Math.sin(th)];
      t = ax / (s * Math.cos(th));
    }
    return d;
  }
  fireArrow(M) {
    if (this.char.tide) { this.fireTide(); return; }
    const [dx, dy] = this.shootDir();
    const mv = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const backShot = !this.belt && mv && mv === this.face && dx && Math.sign(dx) !== this.face; // 一边往前跑一边往身后射：不转身，转腰回射
    if (dx && !backShot && !this.belt) this.face = Math.sign(dx);
    this.shotA = Math.atan2(dy, dx * this.face); // 相对身体的方向：超过 90 度就是往身后射
    if (this.char.purse) { purseShoot(this, M, dx, dy); return; } /* 洛因：弹一枚铜钱 */
    if (this.char.joy) { joyShoot(this, M, dx, dy); return; } /* 喜灵：丢的是光球 */
    this.waves.push({ arrow: true, x: this.x + dx * 24, y: this.y - 52 + dy * 24, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), z: this.belt ? this.z + dy * 24 : null, spd: ARROW_SPD, range: ARROW_RANGE, r: 40,
      dmg: Math.round(this.atkV * M.dmg * 2), kb: M.kb, up: M.up, cc: M.cc !== false, bsKb: !!M.backstep, heavy: this.move === "heavy" || this.move === "l3", heavyEn: this.move === "heavy", g: this.belt ? 0 : ARROW_G, /* 忍斗没有高低，箭不往下掉 */ gy: this.world.ground, home: this.autoTarget || null }); // 自动瞄准的箭会追踪；普通箭能用闪避躲开
    if (skinOf(this.char)==="king") arrowBurst(this,this.waves.at(-1),this.x+dx*24,this.y-52+dy*24,true); else if (this.grudgeT > 0) this.waves.at(-1).grudge = true; /* 记仇时射出去的：「追星」画成红的，联机、录像也带着 */
    /* 射箭的声音：sfx.js 的 watchFighter 看到新箭就放 */
  }
  strike() { // 经典皮肤这一刻的出招姿势（没在出招就是 null）
    const M = this.st === "attack" ? this.M || (this.move && this.mv(this.move)) : this.st === "skill" && this.char.autoWave ? WAVE_M : null; if (!M) return null;
    return strikeOf(this.char, this.st === "skill" ? "skill" : this.move, M, this.t, { ground: this.ground, classic: true, mem: this.rig || (this.rig = {}), anim: this.anim, win: this.notch ? this.notch.n : this.lance ? lanceGrow(this) : undefined, shotA: this.shotA, bare: bareHand(this), pow: this.char.wrath ? hotCut(this) : this.char.scribe ? this.move === "heavy" && this.penT > 0 : this.remote ? this.illustratedEmpower === 2 : this.empOn, chain: this.chains() });
  }
  chains() { return !this.swift && this.queued && this.ground && this.st === "attack" && /^l[12]$/.test(this.move); } // 坦克：已经按了下一下，剑不收回去（strikes.js 的 chain）
  mv(name) {
    if (this.char.lean) { const q = leanMv(leanOf(this), name, this.braveT > 0); if (q) return q; } /* 费尔：拐杖三下、提灯、翻脸 */
    if (this.char.guard || name === "ram") { const g = guardMv(this, name); if (g) return g; } // 高尔德：矛、盾撞、还一矛、盾墙冲撞
    const B = MOVES[name], m = this.MM, k = (m.t || 1) * (this.decisiveT > 0 ? 0.7 : 1), sw = this.swift; // 闲材果断：出刀快 30%
    if (!sw && name === "heavy" && !this.char.stone) { // 重剑：三连重砍，每下 = 普攻伤害，没有霸体
      const L = MOVES.l1; if (this.char.combo) { const C = comboMv(this.char, L, m), h = duelOf(this.char).heavy; return h === 1 ? C : { ...C, dmg: C.dmg * h, dmgs: C.dmgs.map((v) => v * h) }; } /* 塞连斯：越砍越重，第三下砸地 */
      return { t: 1.05, hits: [0.18, 0.42, 0.66], win: 0.1, a0: 0.18, a1: 0.76, rx: L.rx * (m.rx || 1), ry: L.ry * (m.ry || 1),
        dmg: L.dmg * (m.dmg || 1), kb: 160, up: 0, step: 70, multi: true, cc: true };
    }
    if (this.char.tide) {
      return { t:.34, a0:.10, a1:.23, rx:0, ry:0, step:0, shoot:true, dmg:.25 };
    }
    if (this.char.king && name === "heavy") return { t: 0.32, a0: 0.08, a1: 0.12, rx: 0, ry: 0, dmg: 0, kb: 0, up: 0, step: 0, cc: false, cmd: true }; // 凯里·号令：只是抬手发令，伤害在手下身上
    if (this.char.analyze && name === "heavy") return { t: 0.86, a0: 0.16, a1: 0.3, rx: 86, ry: 80, dmg: 1.2, kb: 90, up: 90, step: 0, cc: true, grab: true }; // 尘洛·拆解：一抓，抓空后摇很长
    if (this.char.style === "ranged") { // 西蒙：三连射（第三箭更重），重击 = 后跳射击
      const A = { l1: { t: 0.36, a0: 0.1, dmg: 0.58, kb: 0, up: 0 }, l2: { t: 0.36, a0: 0.1, dmg: 0.58, kb: 0, up: 0 }, l3: { t: 0.48, a0: 0.15, dmg: 1.17, kb: 120, up: 0 }, // 2026-12-13 普攻 +30%（跳射改成 5 秒一次后靠普攻）
        air: { t: 0.36, a0: 0.08, dmg: 0.65, kb: 0, up: 0 }, dash: { t: 0.3, a0: 0.04, dmg: 0.65, kb: 0, up: 0 }, heavy: { t: 0.5, a0: 0.12, dmg: 0.9, kb: 260, up: 180, cc: true, backstep: true } }[name] || { t: 0.36, a0: 0.1, dmg: 0.52, kb: 0, up: 0 };
      const Q = { cc: false, ...A, a1: A.a0 + 0.05, rx: 0, ry: 0, step: 0, shoot: true }; return this.char.purse ? purseMv(purseOf(this), name, Q, emptyPurse(this)) : Q; /* 洛因：钱袋空了是戒尺 */
    }
    if (this.char.wrath && name === "judge") return wrathMv(this, name);
    if (this.char.notch && /^(heavy|pull|stand)$/.test(name)) return notchMv(this, name); /* 霍纳：插旗、拔旗横扫、站出来 */
    const R = { ...B, t: beatOf(this.char, name) || (!sw && TANK_REC[name]) ? beatOf(this.char, name) || B.a1 * k + TANK_REC[name] : B.t * k + (sw ? 0 : 0.24) + (name !== "heavy" ? (this.char.recover || 0) * (this.decisiveT > 0 ? 0.7 : 1) : 0), a0: B.a0 * k, a1: B.a1 * k, rx: B.rx * (m.rx || 1), ry: B.ry * (m.ry || 1),
      dmg: B.dmg * (m.dmg || 1) * (sw ? 0.9 : 1), kb: B.kb * (m.kb || 1), step: sw ? 0 : B.step,
      cc: true, flinch: (sw || duelOf(this.char).flinch) && name !== "heavy" ? FLINCH : 0 }; // 灵动型普攻：小控制（2026-12-19 加回来）：挨打的人往后仰一下、滑一点，0.2 秒后恢复
    if (this.char.wrath) return wrathMv(this, name, R); /* 岩谷：三刀差不多重，戏刃抬手 0.4 秒 */
    if (this.char.notch) return notchMv(this, name, R); /* 霍纳：刻痕越多出手越快，第三刀直刺 */
    if (this.char.lance) return lanceMv(this, name, R); /* 贝克：横着一圈、竖着一圈、往前冲着捅；清路 */
    if (this.char.scribe) return scribeMv(this, name, R); /* 梅墨：三笔都贴着写 */
    if (this.char.rush && name === "heavy") return rushMv(this.char, R); /* 未结：突刺 */
    if (this.char.twin) return twinMv(this.char, R, name); /* 尘洛：一次打两下 */
    return multiSplit(R, name, this.char.multiHit);
  }
  // 出刀方向：拖了攻击键 = 朝拖的方向（手动）；没拖 = 自动朝最近的对手，够不着就往前冲一小步（自动）
  aimMelee(name) {
    this.lg = null;
    if (this.remote || this.belt || this.char.tide || this.char.style === "ranged" || !/^(l[1-3]|air|heavy)$/.test(name)) return;
    this.faceLock = false; const m = this.input.meleeAim; this.input.meleeAim = null;
    if (m && Math.abs(m[0]) > 0.25) { this.face = Math.sign(m[0]); this.faceLock = true; return; } // 手动：这一刀锁定朝拖的方向，边走边砍也不转身
    if (this.bot || !lungeOn()) return; // 人机自己会转身；玩家在设置里关了自动索敌突进：朝面对的方向原地打
    const air = name === "air", G = this.world.ground;
    aimStrike(this, this._targets || [], this.mv(name), { up: 10, down: air ? 24 : 4, ground: G, hold: !air, skip: (f) => f.ko || f.st === "burrow", half: () => 0, tall: () => 78,
      walls: (this.world.solids || []).filter((w) => this.y > G - w.h + 2 && (!this.ground || this.y - G + w.h > 32 || w.kind === "fence")).map((w) => [w.x - 14, w.x + w.w + 14]) });
  }
  attack() {
    if (this.char.purse && !this.remote && !this.busy() && this.st !== "attack" && purseDry(this)) { this.start("heavy"); return; } /* 洛因：袋子空了、有账能收，点普攻就是收账（贴着人的时候照样用戒尺敲） */
    if (this.st === "dodge" && !this.dodgeAtk) { this.buf = "attack"; return; } /* 没有闪攻的人：先记着，闪完马上出普攻 */
    if (this.char.tide && this.anim < this.tideBasicReadyAt) { this.tideTap = this.anim + .3; return; } // 点早了先记着，到点自动放
    if (this.st === "burrow") { this.emerge(); return; } // 闲材：在地下按攻击 = 钻出来
    if (this.swift && this.st === "plunge") { this.buf = "attack"; return; } // 下砸途中按的键先记着，落地马上出
    if (this.st === "attack") { this.queued = true; return; }
    if (this.st === "dodge") { /* 闪攻：闪避途中出刀（这一刀不回血） */ const vx = this.vx || this.face * 400, vy = this.vy; this.start("dash"); this.vx = vx; this.vy = vy * 0.5; this.dashAtk = true; this.dashSkip = new Set(this.dodgeHit); if (this.dodgeHit) this.hitSet = this.dodgeHit; return; }
    if (this.busy() || (this.char.beat && beatWait(this))) return;
    if (this.char.tide && this.ground) { this.tideAlt = !this.tideAlt; this.start(this.tideAlt ? "l1" : "l2"); return; } // 潮琳：两个抬手的动作换着来
    this.start(this.ground ? "l1" : "air");
  }
  jump() {
    if (this.st === "burrow") { this.emerge(); return; }
    if (this.swift && this.st === "plunge") { this.buf = "jump"; return; }
    if (this.busy() || (this.st === "attack" && !this.swift && !(this.landed && this.M && this.t >= this.M.a1))) return; /* 重剑：打中后挥完这一刀可以跳起来取消收招（2026-12-19） */
    if ((this.ground || this.jumps < 2) && this.st === "attack") { const M = this.M || (this.move && this.mv(this.move)); if (M && M.shoot && !this.shot) { this.shot = true; this.fireArrow(M); } this.move = null; } // 西蒙：箭还没射出去就跳，先把箭射出去再跳（不吞箭）
    if (this.ground || this.jumps < 2) { this.vy = -(this.ground ? this.ST.jump : this.ST.airJump || this.ST.jump * 0.85); this.ground = false; this.jumps++; this.st = "jump"; if (this.char.tide) { this.t = 0; this.tideLand = null; if (this.tideGate===1) this.tideGate=2; } }
  }
  dodge() {
    // 忍斗模式：刚挨打的时候按闪 = 替身术（瞬移到对手身后，8 秒冷却）
    if (this.subst && this.hitT > 0 && this.subCd <= 0 && !this.ko && this.st !== "skill" && this.st !== "aim") { this.substitute(); return; }
    if (this.char.tide && this.tideUltPool && this.tideUltDash(this._targets || [])) return;
    if (this.swift && this.st === "plunge") { this.buf = "dodge"; return; }
    if (this.st === "hurt" || this.st === "stun" || this.st === "dodge" || this.st === "skill" || (this.st === "land" && !this.swift) || this.ko || this.dodgeCd > 0) return;
    if (!this.swift && this.st === "attack" && this.M && this.t < this.M.a1) return; // 重剑：出手那一下不能取消
    if (!this.ground) { if (this.airDash) return; this.airDash = true; } // 空中只能冲一次
    const I = this.input;
    let dx = I.ax, dy = I.ay;
    if (I.dodgeDir && performance.now() - I.dodgeT < 150) { dx = I.dodgeDir[0]; dy = I.dodgeDir[1]; I.dodgeDir = null; }
    if (Math.hypot(dx, dy) < 0.3 && I.lt && performance.now() - I.lt < 400) { dx = I.lx; dy = I.ly; }
    if (Math.hypot(dx, dy) < 0.3) { dx = (I.right ? 1 : 0) - (I.left ? 1 : 0); dy = (I.down ? 1 : 0) - (I.up ? 1 : 0); }
    if (this.ground && dy > 0 && !this.belt) dy = 0; // 平面模式可以往外冲
    this.act = (this.act || 0) + 1; // 新动作：闪撞也能点蜡烛
    if (!dx && !dy) dx = this.face;
    const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    [dx, dy] = snap8(dx, dy); // 吸附到 8 个方向
    this.dodgeBack = !!dx && Math.sign(dx) !== this.face;
    this.dodgeVertical = this.belt ? 0 : Math.sign(dy);
    if (dx && !this.belt) this.face = Math.sign(dx);
    this.st = "dodge"; this.t = 0; this.inv = 0.3; this.dodgeCd = DODGE_CD * (this.fear() ? this.char.analyze.fearDodge / 0.4 : 1) + (this.dodgeAdd || 0); /* 尘洛怕死：照旧快一半左右 */ /* 单挑每过 1 分钟 +0.1 秒 */ this.perfectWin = 0.16; this.perfected = false; this.dodgeHit = new Set(); this.buf = null;
    if (this.belt) { this.vx = dx * 620; this.vz = dy * 520; this.vy = 0; }
    else { this.vx = dx * 620; this.vy = dy * 600; if (dy < 0) this.ground = false; }
    this.dashPose = dashPose(dx, dy, this.face);
    this.tideDash = !this.belt && Math.abs(dy) > 0.5 ? Math.sign(dy) : 0; this.ghostT = 0;
  }
  // 平面模式（像 DNF / 火影那种 2.5D）：z 是前后深度，脚下的地面跟着 z 走
  beltMove(dt) {
    const B = this.belt, I = this.input, g0 = this.world.ground;
    if (this.tidePushZ) this.tidePushZ *= Math.pow(.012,dt);
    let zd = (I.down ? 1 : 0) - (I.up ? 1 : 0);
    if (!zd && Math.abs(I.ay || 0) > 0.3) zd = Math.max(-1, Math.min(1, I.ay * 1.3));
    if (this.st === "dodge") { this.vz *= Math.pow(0.02, dt); }
    else if (this.st === "idle" || this.st === "run" || this.st === "burrow" || (this.st === "attack" && this.swift)) { this.vz = zd * this.spdV * 0.62; if (zd && this.ground && this.st === "idle") this.st = "run"; }
    else if (this.st === "attack" && !this.swift && !this.remote && this.M && this.t <= (this.M.a1 || 0.3) + 0.05) { // 忍斗：坦克出招时往对手那条线上挪一点（2026-12-14）
      const T = this.nearFoe(260); this.vz = T && !T.minion ? clamp((T.z - this.z) * 8, -TANK_NUDGE, TANK_NUDGE) : 0;
    }
    else if (this.st === "chase") { /* 藤希追云：照冲刺方向往里 / 往外 */ }
    else this.vz = 0;
    this._zd = zd; const z0 = this.z;
    this.z = Math.max(0, Math.min(B.D, this.z + ((this.vz || 0) + (this.tidePushZ || 0)) * dt)); if (zd && this.st === "run") this.zWalk = (this.zWalk || 0) + Math.abs(this.z - z0); /* 往里往外走了多远，脚印用（belt-step.js） */
    this.world.width = B.base.width;
    this.world.ground = B.base.ground + this.z - B.D / 2;
    if (this.ground) this.y += this.world.ground - g0; else this.y += 0;
    if (this.st === "run" && !zd && !this.input.left && !this.input.right && !(this.input.stepT > 0) && this.ground) this.st = "idle";
  }
  substitute() {
    const t = (this._targets || [])[0];
    const ox = this.x, oy = this.y;
    this.fx.parts.push({ log: true, x: ox, y: oy, vx: 0, vy: 0, life: 0.8 }); // 原地留下一截木头
    this.fx.burst(ox, oy - 45, "#e9e4d6", 18, 220);
    if (t) { this.x = Math.max(20, Math.min(this.world.width - 20, t.x - (t.face || 1) * 55)); this.y = t.y; this.ground = t.ground; this.face = Math.sign(t.x - this.x) || -t.face; }
    this.vx = 0; this.vy = 0; this.st = this.ground ? "idle" : "jump"; this.t = 0; this.move = null;
    this.inv = 0.5; this.subCd = 8; this.hitT = 0; this.jumps = Math.min(this.jumps, 1); this.airDash = false;
    this.fx.burst(this.x, this.y - 45, "#e9e4d6", 18, 220); this.fx.text(this.x, this.y - 125, "替身术", "#f3e9cc", true); sfx.from(this).dash(this.char.id);
  }
  // ---------- 尘洛（解析）----------
  // 看透：自动闪开这一下，算一次完美闪避（回能量；玩家还有慢动作），之后冷却 3 秒
  seeThrough(info) {
    const A = this.char.analyze;
    this.sightCd = A.sightCd; this.inv = Math.max(this.inv, 0.25);
    this.gainEn(this.bot ? 15 : 30); if (!this.bot) this.fx.slow = 0.5; // 和完美闪避一样：人机不慢放、能量减半
    this.fx.text(this.x, this.y - 110, "看透 · 完美闪避", this.C.glow, true);
    if (this._thief) return "perfect"; /* 「怪盗」：留下的是一顶帽子，自己画 */
    this.fx.parts.push({ ghost: true, x: this.x, y: this.y, vx: 0, vy: 0, face: this.face, pose: dashPose(-(info.dir || this.face), 0, this.face), life: 0.3, col: this.C.glow });
    this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.3, col: this.C.glow, R: 60 });
    return "perfect";
  }
  // 拆解抓中：5 秒伤害 +30%（对面 -30%）
  gainSteal() {
    if (!this.char.analyze) return;
    this.stealT = this.char.analyze.stealT;
    if (!this.remote) { this.fx.text(this.x, this.y - 130, "拆解 · 偷来三成伤害", this.C.glow, true); this.fx.burst(this.x, this.y - 50, this.C.glow, 12, 180); }
  }
  // 复刻的对手大招属于哪一类
  copyKind(C) {
    if (!C || C.analyze || !C.skill) return null; /* 没有大招的（木桩）也复刻不到 */
    if (C.king) return "king"; /* 凯里·称王：叫来 2 个临时手下 */
    if (C.mend) return "robe"; /* 普利斯·百衲衣：穿在自己身上 */
    if (C.lean) return "turn"; /* 费尔·倒戈：对手的影子站过来 3.5 秒，时间到捅一下 */
    if (C.purse) return "class"; /* 洛因·开课：立起学堂 3.5 秒 */
    if (C.joy) return "joy"; /* 喜灵·哄堂大笑：瞬移过去，周围的人笑停 */
    if (C.scribe) return "rewrite"; /* 梅墨·凭记忆重写：按自己掉的血写一层盾 */
    if (C.notch) return "stand"; /* 霍纳·站出来：震开身边的人，这几秒打得更疼 */
    if (C.lance) return "city"; /* 贝克·城还在：这几秒打得更疼 */
    if (C.wrath) return "judge"; /* 岩谷·止戈：回血，往前一刀真伤 */
    if (C.guard) return "guard"; /* 高尔德·护到最后：盾墙 4.2 秒 */
    if (C.tide) return "tide"; if (C.wind) return "wind"; if (C.sealSkill) return "seal"; if (C.lifeSkill) return "life";
    if (C.burnSkill) return "burn"; if (C.stone) return "stone"; if (C.bowSkill || C.style === "ranged") return "bow";
    if (C.style === "heavy") return "oath"; return "wave";
  }
  analyzeTick(dt, targets) {
    this.sightCd = Math.max(0, (this.sightCd || 0) - dt); this.grabCd = Math.max(0, (this.grabCd || 0) - dt);
    if (this.copyT > 0) { // 复刻来的大招：8 秒内不放就作废（这次大招的能量也没了）
      this.copyT -= dt;
      if (this.copyT <= 0) { this.copyT = 0; this.copyChar = null; this.en = Math.max(0, this.en - 100); this.fx.text(this.x, this.y - 120, "复刻作废", "#bfb59a"); }
    }
    if (this.copyTrueT > 0) this.copyTrueT -= dt; /* 复刻的止戈：几秒真伤 */
    if (this.copyBuffT > 0) {
      this.copyBuffT -= dt;
      if (this.copyTrail) { // 复刻的乘风：跑过的地上留风痕
        this.trailT = (this.trailT || 0) - dt;
        const go = (this.input.left || this.input.right || this.st === "dodge") && this.ground;
        if (go && this.trailT <= 0) { this.trailT = 0.05; this.windTrail.push({ x: this.x, y: this.y, z: this.z || 0, life: 1.6 }); }
      }
      if (this.copyBuffT <= 0) { this.copyBuffT = 0; this.copyTrail = false; this.fx.text(this.x, this.y - 120, "复刻结束", "#d8cfa8"); }
    }
    if (this.windTrail.length) { for (const p of this.windTrail) p.life -= dt; this.windTrail = this.windTrail.filter((p) => p.life > 0); }
    if (!this.windTrail.length && !(this.copyBuffT > 0)) this.trailSlow = 0;
    if (this.copyStrikeT > 0 && (this.copyStrikeT -= dt) <= 0) { // 复刻的塞连斯大招：落下的那一剑
      this.copyStrikeT = 0; this.fx.shake = Math.max(this.fx.shake || 0, 6); this.fx.slash(this.x, this.y - 50, this.face, this.C.glow);
      for (const T of targets) {
        const b = T.hurtbox(), front = (T.x - this.x) * this.face, dy = this.dzY(T);
        if (T.ko || front < -5 || front > 130 || !this.zOk(T, 46) || b.y1 - dy < this.y - 90 || b.y0 - dy > this.y + 8) continue;
        this.hit(T, { dmg: Math.round(this.atkV * 2 * this.char.analyze.copyPow), dir: this.face, kb: 0, cc: false, heavy: true, spell: true });
      }
    }
  }
  // 复刻：第一次按 = 看透对手的大招存下来；8 秒内再按 = 放出 70% 的尘洛版本
  analyzeUlt() {
    const A = this.char.analyze, p = A.copyPow;
    if (!this.copyChar) {
      let T = null, bd = 1e9;
      for (const f of this._targets || []) { if (f.ko) continue; const d = Math.abs(f.x - this.x); if (d < bd) { bd = d; T = f; } }
      if (!T) return;
      if (!this.copyKind(T.char)) { if (!this.remote && !this.bot) this.fx.text(this.x, this.y - 125, T.char.analyze ? "看不透：对面也是尘洛" : "看不透：木桩没有大招", "#bfb59a"); return; } // 能量不扣
      this.copyVisual = {at:this.anim, kind:"read"};
      this.copyChar = T.char; this.copyName = T.char.skill.name; this.copyT = A.copyT;
      this.fx.text(this.x, this.y - 130, `复刻 · ${T.char.skill.name}`, this.C.glow, true);
      if (!this._thief) this.fx.parts.push({ ring: true, x: T.x, y: T.y - 45, life: 0.45, col: this.C.glow, R: 70 }, { ring: true, x: this.x, y: this.y - 45, life: 0.35, col: this.C.glow, R: 90 });
      return;
    }
    const C = this.copyChar, kind = this.copyKind(C), tg = (this._targets || []).filter((f) => !f.ko);
    this.copyVisual = {at:this.anim, kind};
    this.copyChar = null; this.copyT = 0; this.en = Math.max(0, this.en - 100);
    this.fx.flash = 0.18; this.fx.shake = Math.max(this.fx.shake || 0, 7); /* 声音：watchFighter 看 copyVisual */
    this.fx.text(this.x, this.y - 130, `${C.skill.name}（复刻）`, this.C.glow, true);
    const T = this.nearFoe(1400) || tg[0], dir = T ? Math.sign(T.x - this.x) || this.face : this.face;
    if (!this.belt) this.face = dir;
    if (kind === "seal") { // 乐尼·破魔：封 4.2 秒，近的吃一下
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.45, col: this.C.glow, R: 170 });
      for (const f of tg) {
        const near = Math.abs(f.x - this.x) < 170 && Math.abs(f.y - this.dzY(f) - this.y) < 140 && this.zOk(f, 170);
        this.hit(f, near ? { dmg: Math.round(this.atkV * p), kb: 160 * p, up: 160 * p, dir: Math.sign(f.x - this.x) || this.face, heavy: false, cc: true, seal: 6 * p }
                         : { dmg: 0, kb: 0, up: 0, dir: this.face, heavy: false, cc: false, seal: 6 * p, sealOnly: true });
      }
    } else if (kind === "life") { // 未结：每回合一次第二条命（站起来 70% 血）；用过之后是 3 秒强化
      if (!this.copyLifeUsed) { this.copyLifeUsed = true; this.spareLife = true; this.spareHp = p; this.fx.text(this.x, this.y - 112, "第二条命（70%）", this.C.glow, true); }
      else { this.copyBuffT = 3; this.copyDmgMul = 1 + 0.5 * p; this.copySpdMul = 1 + 0.25 * p; this.copyTrail = false; }
      this.fx.burst(this.x, this.y - 45, this.C.glow, 20, 220);
    } else if (kind === "burn") { // 闲材·焚卷：烧掉闲材写在自己身上的蜡烛，蜡烛越多越疼、给的盾越多
      const n = Math.min(5, this.records || 0); this.records = 0;
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.5, col: "#ff9a5c", R: 200 });
      for (const f of tg) if (Math.abs(f.x - this.x) < 200 && Math.abs(f.y - this.dzY(f) - this.y) < 150 && this.zOk(f, 200))
        this.hit(f, { dmg: Math.round(this.atkV * (1.2 + 0.9 * n) * p), kb: 220 * p, up: 220 * p, dir: Math.sign(f.x - this.x) || this.face, heavy: true, cc: true, stun: n >= 5 ? 0.7 : 0, spell: true, burn: [4, this.atkV * (0.25 + 0.07 * n) * p] });
      this.decisiveT = 3 * p; this.armorT = Math.max(this.armorT || 0, 3 * p);
      if (n > 0) { const sh = Math.round(this.max * 0.1 * p * n); setBase(this, sh, 5, true); this.fx.text(this.x, this.y - 112, `护盾 ${sh}`, "#e9f2ff", true); }
    } else if (kind === "stone") { // 岩心·恒定：1.4 秒不可选中，结束给 3.5% 护盾
      this.constT = 2 * p; this.constShield = 0.05 * p; this.vx = 0;
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.4, col: "#c9b48a", R: 110 });
    } else if (kind === "oath") { // 塞连斯：1.75 秒霸体，片刻后往前落一剑
      this.armorT = Math.max(this.armorT || 0, 2.5 * p); this.copyStrikeT = OATH_IMPACT_AT;
    } else if (kind === "bow") { // 西蒙·放不下的一箭：追着人飞、闪避躲不掉；身边的人被震开，自己往后退
      const hm = T || null, [dx, dy] = this.belt && hm ? this.beltAim(hm) : [dir, 0];
      this.waves.push({ arrow: true, big: true, pierce: true, x: this.x + dx * 30, y: this.y - 52 + dy * 30, dx, dy, dir, dist: 0, hit: new Set(), z: this.belt ? this.z + dy * 30 : null,
        spd: 1450, range: this.world.width * 1.2, r: 66, dmg: Math.round(this.atkV * 2.75 * p), kb: 680 * p, up: 300 * p, cc: true, heavy: true, noEn: true, sure: true, home: hm });
      for (const f of tg) { const b = f.hurtbox(), cx = (b.x0 + b.x1) / 2; if (Math.abs(cx - this.x) < 140 && Math.abs(b.y1 - this.dzY(f) - this.y) < 110 && this.zOk(f, 110)) this.hit(f, { dmg: Math.round(this.atkV * p), kb: 620 * p, up: 260 * p, dir: Math.sign(cx - this.x) || dir, heavy: true, cc: true }); }
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.4, col: this.C.glow, R: 140 });
      this.vx = -dir * 700; if (!this.belt && this.ground) { this.vy = -200; this.ground = false; }
    } else if (kind === "tide") { // 潮琳·开渠：往前推一道浪（不留水潭）
      for (const f of tg) {
        const along = (f.x - this.x) * dir, box = f.hurtbox(), ay = this.y + this.dzY(f);
        if (along < 0 || along > 275 || !this.zOk(f, 52) || (!this.belt && Math.abs(this.dzY(f)) > 52) || box.y1 < ay - 67 || box.y0 > ay + 20) continue;
        this.hit(f, { dmg: Math.round(this.atkV * 1.5 * p), dir, kb: 410 * p, up: 45, spell: true });
      }
      for (let i = 0; i < 14; i++) this.fx.parts.push({ x: this.x + dir * (20 + i * 19), y: this.y - rand(4, 40), vx: dir * rand(120, 260), vy: -rand(40, 140), life: 0.45, col: i % 2 ? "#7fe5cf" : "#b2e2bd", r: 4 });
    } else if (kind === "robe") { /* 普利斯·百衲衣：自己 3.5 秒护盾 */
      copyRobe(this, p);
    } else if (kind === "rewrite") { /* 梅墨·凭记忆重写：按尘洛自己最近 4 秒掉的血，写一层盾 */
      copyRewrite(this, p);
    } else if (kind === "stand") { /* 霍纳·站出来：往前一步震开身边的人；没有刻痕，换成 4.2 秒打得更疼 */
      this.copyBuffT = NOTCH_DEF.ultT * p; this.copyDmgMul = 1 + NOTCH_DEF.copy * p; this.copySpdMul = 1; this.copyTrail = false; this.vx = dir * 220;
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.45, col: "#ff8a62", R: NOTCH_DEF.ultR });
      for (const f of tg) if (Math.abs(f.x - this.x) < NOTCH_DEF.ultR && Math.abs(f.y - this.dzY(f) - this.y) < 120 && this.zOk(f, 60)) this.hit(f, { dmg: Math.round(this.atkV * NOTCH_DEF.mul.stand * 2 * p), kb: 460 * p, up: 240 * p, dir: Math.sign(f.x - this.x) || this.face, heavy: true, cc: true, spell: true });
    } else if (kind === "city") { /* 贝克·城还在：3.5 秒打得更疼；没有长枪，够不远 */
      this.copyBuffT = LANCE_DEF.ultT * p; this.copyDmgMul = 1 + LANCE_DEF.copy * p; this.copySpdMul = 1; this.copyTrail = false;
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.45, col: "#ffc46a", R: 130 }); this.fx.burst(this.x, this.y - 45, "#ffc46a", 16, 220);
    } else if (kind === "turn") { /* 费尔·倒戈 */
      openTurn(this, p);
    } else if (kind === "class") { /* 洛因·开课 */
      openClass(this, p);
    } else if (kind === "joy") { /* 喜灵·哄堂大笑：瞬移到对手身边，笑停 0.84 秒 */
      copyLaugh(this, p, T);
    } else if (kind === "judge") { /* 岩谷·止戈：回血，往前一刀真伤（没有怒气，威力固定），一样砍得穿锁血；之后 3.5 秒普攻是真伤 */
      const v = Math.min(this.max - this.hp, Math.round(this.max * WRATH_DEF.heal * p)); if (v > 0) { this.hp += v; this.fx.text(this.x, this.y - 108, `+${v}`, "#7dff8a", true); }
      this.copyTrueT = WRATH_DEF.burst * p;
      this.fx.slash(this.x, this.y - 50, dir, "#ff9d6e"); this.face = dir;
      for (const f of tg) { const along = (f.x - this.x) * dir; if (along > -30 && along < WRATH_DEF.reach && Math.abs(f.y - this.dzY(f) - this.y) < 100 && this.zOk(f, 48)) this.hit(f, { dmg: Math.round(WRATH_DEF.copy * p), kb: 420 * p, up: 240 * p, dir, heavy: true, cc: true, spell: true, trueDmg: true, noLock: true }); }
    } else if (kind === "guard") { // 高尔德·护到最后：4.2 秒盾墙，结束往前冲（伤害 ×0.7）
      copyWall(this, p, dir);
    } else if (kind === "king") { // 凯里·称王：叫来 2 个临时手下（4.2 秒后散掉），这段时间不会倒、伤害 ×1.7
      copyCrown(this, p); this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.45, col: "#ffe08a", R: 120 });
    } else if (kind === "wind") { // 藤希·乘风：3.5 秒更快更疼，跑过的地上留风痕（踩上慢 21%）
      this.copyBuffT = 5 * p; this.copyDmgMul = 1 + 0.5 * p; this.copySpdMul = 1 + 0.5 * p; this.copyTrail = true; this.trailSlow = 0.3 * p;
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.4, col: "#bff0a8", R: 120 });
    } else { // 没见过的大招：原地震一圈
      this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.4, col: this.C.glow, R: 160 });
      for (const f of tg) if (Math.abs(f.x - this.x) < 160 && Math.abs(f.y - this.dzY(f) - this.y) < 130 && this.zOk(f, 160)) this.hit(f, { dmg: Math.round(this.atkV * 2 * p), kb: 400, up: 220, dir: Math.sign(f.x - this.x) || this.face, heavy: true, cc: true, spell: true });
    }
  }
  // 大招：按下停住瞄准（最多 1.5 秒），松手放出。人机直接放（auto = true）
  skill(auto) {
    if (this.en < 100 || (this.busy() && !wrathFree(this)) || this.st === "aim" || this.oathPending) return; /* wrathFree：岩谷被控制着也放得出止戈 */
    if (this.sealT > 0) { if (!this.remote) this.fx.text(this.x, this.y - 120, `被破魔 ${this.sealT.toFixed(1)}`, "#c9a6ff"); return; } // 被乐尼破魔：6 秒内不能放大招
    if (this.char.analyze) { if (!auto) { this.skillPending = true; return; } this.analyzeUlt(); return; } // 尘洛·复刻：松手才放
    if (this.char.tide) {
      if (!auto) { this.skillPending = true; return; }
      const [dx, dz] = this.aimDir();
      const direction = Math.sign(dx) || this.face;
      this.face = direction;
      this.en -= 100;
      this.ultAt = this.anim;
      const depth = this.belt && Math.abs(dz) > Math.abs(dx);
      if (!this.remote && this.tideFlow && this.tideFlow.pooled === false) { this.tideFlow.pooled = true; this.placeUltPool(this._targets || []); } // 连放开渠：上一道浪还没到头就被新的顶掉，先把它的水潭放下（2026-12-12）
      this.tideFlow = { x:this.x, y:this.y, z:this.z ?? 0, dir:depth ? Math.sign(dz) : direction, depth, t:0, pooled:false };
      for (const enemy of this._targets || []) {
        const along = depth ? (enemy.z - this.z) * Math.sign(dz) : (enemy.x - this.x) * direction;
        const across = depth ? Math.abs(enemy.x - this.x) : Math.abs(this.dzY(enemy));
        const box = enemy.hurtbox(), adjustedY = this.y + this.dzY(enemy);
        if (enemy.ko || along < 0 || along > TIDE.ultRange || across > 52 ||
            box.y1 < adjustedY - 67 || box.y0 > adjustedY + 20) continue;
        const push = depth ? { pushz: Math.sign(dz) * 520 } : {};
        this.hit(enemy, { dmg:Math.round(this.atkV*1.5),dir:depth?0:direction,kb:depth?0:410,up:45,spell:true,...push });
      }
      return;
    }
    if (!auto && (this.char.sealSkill || this.char.lifeSkill || this.char.burnSkill || this.char.wind || this.char.king || this.char.guard || this.char.mend || this.char.wrath || this.char.scribe || this.char.notch || this.char.lance || this.char.purse || this.char.lean || !this.swift)) { this.skillPending = true; return; }
    if (this.char.lean) { leanUlt(this); return; } /* 费尔·倒戈 */
    if (this.char.purse) { purseUlt(this); return; } /* 洛因·开课 */
    if (this.char.lance) { lanceUlt(this); return; } /* 贝克·城还在 */
    if (this.char.notch) { notchUlt(this); return; } /* 霍纳·站出来 */
    if (this.char.wrath) { wrathUlt(this); return; } /* 岩谷·止戈：解控、回血、往前一刀，怒气回满 5 秒 */
    if (this.char.mend) { mendUlt(this); return; } /* 普利斯·百衲衣 */
    if (this.char.scribe) { scribeUlt(this); return; } /* 梅墨·凭记忆重写 */
    if (this.char.guard) { guardUlt(this); return; } // 高尔德·护到最后：6 秒盾墙，结束往前冲
    if (this.char.king) { kingCrown(this); return; } // 凯里·称王：补满 3 个手下，6 秒不会倒、伤害翻倍
    if (this.char.wind) { // 藤希·乘风：5 秒风势锁满，追云不花风势、冷却很短，跑过的地方留下风痕
      this.en -= 100; this.ultAt = this.anim; this.rideT = this.char.wind.ride; this.wind = 100; this.chaseCd = 0; this.fx.flash = 0.15; this.fx.shake = 6;
      this.fx.text(this.x, this.y - 130, this.char.skill.name, this.C.glow, true); if (!this._deer) this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.4, col: this.C.glow, R: 120 });
      this.fx.burst(this.x, this.y - 10, "#ffffff", 18, 260); return;
    } // 按下先记着，松手再放
    if (this.char.sealSkill) { // 乐尼：破魔——对手 6 秒内不能放大招，离得近的再吃一下小控制
      this.en -= 100; this.fx.flash = 0.2; this.fx.shake = 8; this.ultAt = this.anim; /* 逐帧动画：放破魔的画面（只管画，不影响判定） */
      this.fx.text(this.x, this.y - 130, this.char.skill.name, this.C.glow, true);
      if (!this._aur && !this._box) this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.45, col: this.C.glow, R: 170 });
      for (const f of this._targets || []) {
        if (f.ko) continue;
        const near = Math.abs(f.x - this.x) < 170 && Math.abs(f.y - this.dzY(f) - this.y) < 140 && this.zOk(f, 170); /* 忍斗：和画出来的圈一样大 */
        this.hit(f, near ? { dmg: Math.round(this.atkV), kb: 160, up: 160, dir: Math.sign(f.x - this.x) || this.face, heavy: false, cc: true, seal: 6 }
                         : { dmg: 0, kb: 0, up: 0, dir: this.face, heavy: false, cc: false, seal: 6, sealOnly: true });
      }
      return;
    }
    if (this.char.burnSkill) { // 闲材：焚卷——把记录一次烧光，然后果断 3 秒
      this.en -= 100; this.ultAt = this.anim; this.fx.flash = 0.25; this.fx.shake = 10;
      this.fx.text(this.x, this.y - 130, this.char.skill.name, this.C.glow, true);
      if (!this._hare && !this._ft) this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.5, col: "#ff9a5c", R: 200 }, { ring: true, x: this.x, y: this.y - 45, life: 0.35, col: "#ffd27a", R: 140 });
      if (!this._hare && !this._ft) for (let i = 0; i < 26; i++) this.fx.burst(this.x + rand(-170, 170), this.y - rand(0, 40), i % 2 ? "#ff9a5c" : "#ffd27a", 1, 220);
      let candles = 0;
      for (const f of this._targets || []) {
        if (f.ko) continue; const n = f.records || 0; candles = Math.max(candles, Math.min(5, n));
        if (Math.abs(f.x - this.x) < 200 && Math.abs(f.y - this.dzY(f) - this.y) < 150 && this.zOk(f, 200)) /* 忍斗：和画出来的圈一样大 */
          this.hit(f, { dmg: Math.round(this.atkV * (1.2 + 0.9 * n)), kb: 220, up: 220, dir: Math.sign(f.x - this.x) || this.face, heavy: true, cc: true, stun: n >= 5 ? 1 : 0, spell: true, burn: [4, this.atkV * (0.25 + 0.07 * n)] }); /* 焚卷：之后 4 秒烈火，蜡烛越多越旺 */
        if (n) this.fx.text(f.x, f.y - 140, `烧掉 ${n} 笔`, "#ff9a5c", true);
        f.records = 0;
      }
      this.decisiveT = 3; this.armorT = Math.max(this.armorT || 0, 3); /* 大招声音：watchFighter 看 ultAt */
      if (candles > 0) { // 一根蜡烛 = 把自己 10% 最大生命转成护盾（最多 5 根 = 50%，至少留 1 点血）
        const sh = Math.round(this.max * 0.1 * candles), take = Math.min(sh, Math.max(0, Math.floor(this.hp) - 1)); // 盾照满额给，血最多扣到剩 1 点（残血也能拿满盾）
        this.hp -= take; setBase(this, sh, 5, true); this.fx.text(this.x, this.y - 112, `血转盾 ${sh}`, "#e9f2ff", true);
      }
      this.burrowCd = 0; // 大招瞬间重置遁地，可以连着遁两次
      return;
    }
    if (this.char.lifeSkill) { // 未结：第一次存第二条命，之后强化 3 秒
      this.en -= 100; this.ultAt = this.anim; this.fx.flash = 0.15; this.fx.shake = 6;
      if (!this.lifeUsed) { this.lifeUsed = true; this.spareLife = true; this.fx.text(this.x, this.y - 130, "第二条命", this.C.glow, true); }
      else { this.buffT = 3; this.fx.text(this.x, this.y - 130, "强化", "#ffe08a", true); }
      if (!this._wick) this.fx.burst(this.x, this.y - 45, this.C.glow, 20, 220); return;
    }
    if (this.char.stone) { // 岩心·恒定：2 秒不可选中（挨打不掉血、不吃任何效果，但对面照样攒大招），不能移动；重击打中人刷新时间（最多 3 次）；结束给 5% 护盾
      this.en -= 100; this.ultAt = this.anim; this.constT = this.char.stone.ult; this.constRef = 0; this.vx = 0; this.fx.flash = 0.15; this.fx.shake = 6;
      this.fx.text(this.x, this.y - 130, this.char.skill.name, this.C.glow, true); if (!this._lava) this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.4, col: "#c9b48a", R: 110 }); return;
    }
    if (!this.swift) { // 塞连斯：2.5 秒霸体
      this.en -= 100; this.armorT = 2.5; this.oathLockT = this.char.id === "selians" ? 2.5 : 0; this.ultAt = this.anim; this.oathPending = this.char.id === "selians"; this.fx.flash = 0.15; this.fx.shake = 6;
      this.fx.text(this.x, this.y - 130, this.char.skill.name, this.C.glow, true); return;
    }
    this.st = "aim"; this.t = 0; this.vx = 0; this.vy = 0; this.aimVec = null; this.inv = Math.max(this.inv, 0.2);
    if (auto) this.releaseSkill(0.6);
  }
  // ---------- 六生相（召唤师技能） ----------
  spellDir(peek) {
    const I = this.input; let v = peek ? (Array.isArray(this.spellHold) ? this.spellHold : this.spellVec) : this.spellVec; if (!peek) this.spellVec = null;
    if (!v || Math.hypot(v[0], v[1]) < 0.3) v = Math.hypot(I.ax, I.ay) >= 0.3 ? [I.ax, I.ay] : null;
    if (!v) { const kx = (I.right ? 1 : 0) - (I.left ? 1 : 0), ky = (I.down ? 1 : 0) - (I.up ? 1 : 0); if (kx || ky) v = [kx, ky]; }
    if (!v) v = [this.face, 0];
    let [dx, dy] = v; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    [dx, dy] = snap8(dx, dy);
    if (this.ground && dy > 0 && !this.belt) dy = 0;
    if (!dx && !dy) dx = this.face;
    const k = Math.hypot(dx, dy); return [dx / k, dy / k];
  }
  // 返回 true = 放出去了
  castSpell() {
    const S = this.spell && spellById(this.spell);
    if (!S || this.ko || this.remote) return false;
    const say = (t) => { if (!this.bot) this.fx.text(this.x, this.y - 120, t, "#d8d2e6"); return false; };
    if (this.spellCd > 0) return say(`${S.name} ${this.spellCd.toFixed(1)}`);
    const cc = this.st === "hurt" || this.st === "stun";
    if (S.id !== "ai" && cc) return say("被控制中"); // 哀·终被控时也能放，也能提前放
    const tgt = (this._targets || []).find((f) => !f.ko);
    const fx = this.fx, D = this.belt ? this.belt.D : 0; let sub = "";
    if ((S.id === "si" || S.id === "nu") && this.spellVec && Math.abs(this.spellVec[0]) > 0.3) this.face = Math.sign(this.spellVec[0]); // 拖了方向：墙 / 地缝朝那边
    if (S.id === "xi") { // 喜·游：瞬移，不改当前动作（出招、大招照放）
      const [dx, dy] = this.spellDir(), ox = this.x, oy = this.y;
      if (!["anim", "tideIllustrated", "illustrated", "king", "sourceKing", "forestChild"].includes(skinOf(this.char))) fx.parts.push({ ghost: true, x: ox, y: oy, vx: 0, vy: 0, face: this.face, pose: dashPose(dx, dy, this.face), life: 0.35, col: S.col });
      fx.burst(ox, oy - 45, S.col, 12, 200);
      this.x = clamp(this.x + dx * 190, 20, this.world.width - 20);
      if (this.belt) {
        const g0 = this.world.ground; this.z = clamp(this.z + dy * 110, 0, D);
        this.world.ground = this.belt.base.ground + this.z - D / 2; this.y += this.world.ground - g0;
      } else if (dy) {
        this.y = clamp(this.y + dy * 150, 110, this.world.ground);
        if (dy < 0) { this.ground = false; this.vy = Math.min(this.vy, 0); }
      }
      for (const s of this.world.solids || []) { // 别闪进箱子里
        const top = this.world.ground - s.h;
        if (this.y > top && this.x > s.x - 14 && this.x < s.x + s.w + 14) { this.y = top; this.vy = 0; }
      }
      if (dx) this.face = Math.sign(dx);
      fx.burst(this.x, this.y - 45, S.col, 14, 220);
    } else if (S.id === "si") { // 思·构：身前一面小墙
      this.walls.push({ x: clamp(this.x + this.face * 80, 30, this.world.width - 30), y: this.world.ground, h: 120, w: 18, t: 2.5, z: this.z });
      fx.burst(this.x + this.face * 80, this.world.ground - 60, S.col, 16, 180);
    } else if (S.id === "ai") { // 哀·终：终止自己身上的控制和负面状态
      if (cc) { this.st = this.ground ? "idle" : "jump"; this.t = 0; this.vx = 0; this.vy = Math.min(this.vy, 0); }
      this.sealT = 0; this.stunT = 0; this.ccImm = 1.5; this.inv = Math.max(this.inv, 0.2); // 一瞬间无敌
      if (this.execP) { this.execP = null; fx.text(this.x, this.y - 140, "净化 · 解除斩杀", S.col, true); } // 和怒·崩一起放：斩杀被净化掉
      fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.45, col: S.col, R: 90 });
    } else if (S.id === "nu") { // 怒·崩：身前立刻眩晕，残血斩杀
      fx.shake = Math.max(fx.shake, 10); fx.parts.push({ crack: true, x: this.x, y: this.world.ground, face: this.face, life: 0.5, col: S.col });
      fx.burst(this.x + this.face * 90, this.world.ground, S.col, 22, 260);
      for (const f of this._targets || []) {
        if (f.ko) continue; const b = f.hurtbox(), rel = ((b.x0 + b.x1) / 2 - this.x) * this.face;
        if (rel > -30 && rel < 210 && Math.abs(b.y1 - this.dzY(f) - this.y) < 110 && this.zOk(f, 75))
          this.hit(f, { dmg: Math.round(this.atkV * 2), kb: 0, up: 0, dir: this.face, heavy: true, cc: false, stun: 1, exec: 0.1, spell: true });
      }
    } else if (S.id === "kong") { // 恐·备：贴身出盾，远了出飞刃
      if (this.hp >= this.max * 0.5) return say("血量低于 50% 才能用");
      const near = tgt && Math.abs(tgt.x - this.x) < 160 && Math.abs(tgt.y - this.y) < 120 && this.zOk(tgt, 75);
      if (near) { this.shieldT = 4; sub = "shield"; fx.text(this.x, this.y - 105, "盾", S.col); }
      else {
        let dx = tgt ? Math.sign(tgt.x - this.x) || this.face : this.face, dy = 0;
        if (tgt && !this.belt) { const vx = tgt.x - this.x, vy = (tgt.y - 45) - (this.y - 50), l = Math.hypot(vx, vy) || 1; dx = vx / l; dy = vy / l; }
        if (dx) this.face = Math.sign(dx);
        this.waves.push({ blade: true, x: this.x + dx * 30, y: this.y - 50, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), z: this.belt ? this.z : null });
      }
    } else if (S.id === "jing") { // 惊·醒：回血 + 4 秒减伤 20%，血越少回得越少
      const heal = Math.max(1, Math.round(this.max * 0.14 * (0.4 + 0.6 * this.hp / this.max))); // 冷却短了，回得少一点
      this.hp = Math.min(this.max, this.hp + heal); this.drT = 4; fx.flash = Math.max(fx.flash, 0.35);
      fx.text(this.x, this.y - 100, "+" + heal, "#9ff0b0"); fx.burst(this.x, this.y - 45, S.col, 20, 240);
    }
    this.spellCd = S.cd; this.spellVec = null; sfx.from(this).spell(S.id, sub); /* 六生相的声音（联机对手 / 回放由 watchFighter 按冷却变化放） */
    fx.text(this.x, this.y - 140, S.name, S.col, true);
    return true;
  }
  // 按住六生相键时的预览：喜·游的落点，思·构的墙位置，怒·崩的范围
  drawSpellPreview(ctx) {
    const S = spellById(this.spell); if (S.id !== "xi" && S.id !== "si" && S.id !== "nu") return;
    const x = this.x, y = this.y, G = this.world.ground;
    let face = this.face; const hv = Array.isArray(this.spellHold) ? this.spellHold : null;
    if (hv && Math.abs(hv[0]) > 0.3) face = Math.sign(hv[0]);
    ctx.save(); ctx.strokeStyle = S.col; ctx.fillStyle = S.col; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
    if (S.id === "xi") {
      const [dx, dy] = this.spellDir(true);
      const tx = clamp(x + dx * 190, 20, this.world.width - 20);
      let ty = y;
      if (this.belt) { const D = this.belt.D, nz = clamp(this.z + dy * 110, 0, D); ty = y + (nz - this.z); }
      else if (dy) ty = clamp(y + dy * 150, 110, G);
      ctx.beginPath(); ctx.moveTo(x, y - 45); ctx.lineTo(tx, ty - 45); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.ellipse(tx, ty - 42, 16, 40, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(tx, ty + 2, 24, 7, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx - 6, ty + 2); ctx.lineTo(tx + 6, ty + 2); ctx.moveTo(tx, ty - 4); ctx.lineTo(tx, ty + 8); ctx.stroke();
    } else if (S.id === "si") {
      const wx = clamp(x + face * 80, 30, this.world.width - 30);
      ctx.globalAlpha = 0.8; ctx.strokeRect(wx - 9, G - 120, 18, 120); ctx.globalAlpha = 0.15; ctx.fillRect(wx - 9, G - 120, 18, 120);
    } else {
      const x0 = face > 0 ? x - 30 : x - 210;
      ctx.globalAlpha = 0.8; ctx.strokeRect(x0, y - 110, 240, 110); ctx.globalAlpha = 0.12; ctx.fillRect(x0, y - 110, 240, 110);
    }
    ctx.restore();
  }
  // 乐尼空中蓄力的方向：拖攻击键 > 摇杆 > 方向键 > 面朝方向（8 个方向）
  hoverDir() {
    const I = this.input; let v = I.hAim ? I.hAim : Math.hypot(I.ax || 0, I.ay || 0) >= 0.3 ? [I.ax, I.ay] : [(I.right ? 1 : 0) - (I.left ? 1 : 0), (I.down ? 1 : 0) - (I.up ? 1 : 0)];
    if (!v[0] && !v[1]) v = [this.face, 0];
    const l = Math.hypot(v[0], v[1]); return snap8(v[0] / l, v[1] / l);
  }
  hoverFire() {
    if (this.st !== "hover") return; const [dx, dy] = this.hoverDir();
    this.waves.push({ x: this.x + dx * 30, y: this.y - 50 + dy * 30, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), ctl: true, z: null });
    this.fx.shake = Math.max(this.fx.shake, 7); this.fx.burst(this.x + dx * 40, this.y - 50 + dy * 40, glowOf(this, this.C.glow), 14, 260); /* 新月斩的声音：watchFighter 看到新的波就放 */
    this.waveVisual = {at:this.anim,dx,dy};
    this.st = "jump"; this.t = 0; this.vx = -dx * 120; this.vy = -dy * 120; // 放出去那一下轻轻往反方向一顿
  }
  aimDir() {
    if (this.char.joy && this.joy && this.joy.aim && this.joy.aim.to) { const q = this.joy.aim.to, X = q.x - this.x, Y = q.y - this.y, l = Math.hypot(X, Y); return l > 1 ? [X / l, Y / l] : [this.face, 0]; } /* 喜灵：朝着光标 */
    let v = this.aimVec;
    const I = this.input;
    if ((!v || Math.hypot(v[0], v[1]) < 0.3) && this.char.bowSkill) { // 西蒙的大招：没拖方向就自动瞄准，预判对手走位（重箭不往下掉）
      const T = this.nearFoe(1400);
      if (T) {
        const spd = 1000 + 900 * clamp(this.st === "aim" ? this.t : (this.bowCharge || 0), 0, 1), sy = this.y - 52;
        let t = Math.abs(T.x - this.x) / spd, px = T.x, py = T.y - 42;
        for (let i = 0; i < 3; i++) { px = T.x + (T.remote ? T.nvx || 0 : T.vx || 0) * t; py = (T.ground || T.remote ? T.y : Math.min(T.y + (T.vy || 0) * t, (T.world || this.world).ground)) - 42; t = Math.hypot(px - this.x, py - sy) / spd; }
        const vx = px - this.x, vy = this.belt ? 0 : py - sy, l = Math.hypot(vx, vy) || 1;
        return [vx / l, vy / l];
      }
    }
    if (!v || Math.hypot(v[0], v[1]) < 0.3) v = Math.hypot(I.ax, I.ay) >= 0.3 ? [I.ax, I.ay] : null;
    if (!v) { const kx = (I.right ? 1 : 0) - (I.left ? 1 : 0), ky = (I.down ? 1 : 0) - (I.up ? 1 : 0); if (kx || ky) v = [kx, ky]; }
    if (!v) v = [this.face, 0];
    const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l];
  }
  releaseSkill(charge) {
    if (this.st !== "aim") return;
    if (this.char.joy) { joyUlt(this, charge != null); return; } /* 喜灵·哄堂大笑：瞬移到光标那里（人机直接落在对手身上） */
    this.bowCharge = charge ?? clamp(this.t / 1, 0, 1); // 西蒙：蓄了多久
    const d = this.aimDir(); if (d[0]) this.face = Math.sign(d[0]);
    this.en -= 100; this.st = "skill"; this.t = 0; this.inv = Math.max(this.inv, 0.4); this.fired = false; this.skillDir = d; this.quickWave = false;
    this.fx.text(this.x, this.y - 130, this.char.skill.name, this.C.glow, true); this.fx.flash = 0.2;
  }

  // 潮琳·回溯：记下最近挨的每一下（真正扣掉的血），穿越水潭时回复最近 3 秒里最大的那一下，用过的那下删掉（2026-12-12）
  noteTideHurt(hp0) {
    if (!this.char.tide) return;
    const lost = hp0 - this.hp;
    if (lost > 0) this.tideHurt.push({ at: this.anim, dmg: lost });
  }

  tideRewind() {
    this.tideHurt = this.tideHurt.filter(h => this.anim - h.at <= TIDE.rewindWindow);
    if (!this.tideHurt.length || this.hp >= this.max) return;
    const best = this.tideHurt.reduce((a, b) => (b.dmg > a.dmg ? b : a));
    this.tideHurt.splice(this.tideHurt.indexOf(best), 1);
    const heal = Math.min(best.dmg, this.max - this.hp);
    this.hp += heal;
    this.fx.text(this.x, this.y - 128, "回溯 +" + heal, "#9ff0d8", true);
  }

  nearestTidePool(pools) {
    const distance = (pool) => Math.hypot(pool.x-this.x,pool.y-this.y);
    return pools.filter(pool => pool.life > 0).reduce((best,pool) =>
      !best || distance(pool) < distance(best) ? pool : best, null);
  }

  shiftTide(pool, targets) {
    const safe = this.tideSurface([pool.x,pool.y],targets);
    if (!safe) return false;
    Object.assign(pool,safe);
    if (!this._koi) this.fx.burst(this.x,this.y-14,this.C.glow,12,140);
    if (this.belt) {
      this.z = pool.z; this.vz = 0; this.tidePushZ = 0;
      this.world.ground = this.belt.base.ground + this.z - this.belt.D/2;
    }
    Object.assign(this,{x:pool.x,y:pool.y,vx:0,vy:0,ground:true,st:"idle",t:0,move:null,M:null,
      jumps:0,airDash:false,airLeap:false,lungeT:0,dropT:0,queued:false,buf:null,tideShift:.36,tideAim:null,tideCursor:null,tideGate:1});
    if (!this._koi) this.fx.burst(this.x,this.y-14,this.C.glow,18,195); /* 「锦鲤」自己画水花 */
    return true;
  }

  checkTideGate(targets) {
    const standing = this.ground && this.nearestTidePool(this.tidePools.filter(pool =>
      (this.belt ? Math.abs(pool.x-this.x)<=TIDE.beltRadius && Math.abs(pool.z-this.z)<=TIDE.beltDepth // 忍斗：前后深度会改变脚下高度，只看 x 和 z，范围放大（2026-12-13）
        : Math.abs(pool.x-this.x)<=TIDE.radius && Math.abs(pool.y-this.y)<=16)));
    if (this.ground && !standing) this.tideGate=0;
    if (!standing || this.tideGate || this.ko) return;
    if (this.tideWarpCd > 0) { if (!this.belt) this.tideGate = 1; return; } // 传送冷却中踩进水潭不传送，要走出去再进来（2026-12-12）；忍斗：站在水潭里等冷却好了直接传（2026-12-14）
    const exit = this.nearestTidePool(this.tidePools.filter(pool => pool !== standing));
    if (exit) this.warpTide(exit,targets);
  }

  warpTide(exit,targets) {
    const standing = this.tidePools.find(pool => pool !== exit && pool.life > 0);
    if (!this.shiftTide(exit,targets) || !standing) return;
    this.tideWarpCd = this.belt ? TIDE.beltWarpCd : TIDE.warpCd; // 忍斗：传送冷却 2→1 秒（2026-12-14）
    this.tideRewind();
    this.tideStrikeLine(standing, exit, targets);
  }

  // 沿两点连线打一下（水潭传送、大招后闪到水潭都用）
  tideStrikeLine(standing, exit, targets) {
    this.tideLine = { from:standing, to:exit, life:.32 };
    const lane = Boolean(this.belt);
    const dx = exit.x - standing.x, dz = lane ? exit.z - standing.z : 0;
    const length2 = dx*dx + dz*dz;
    if (!length2) return;
    for (const target of targets) {
      if (target.ko) continue;
      const tx = target.x-standing.x, tz = lane ? target.z-standing.z : 0;
      const along = (tx*dx+tz*dz)/length2;
      if (along < 0 || along > 1 || Math.hypot(tx-along*dx,tz-along*dz) > (lane ? TIDE.beltLine : 27)) continue; // 忍斗连线判定宽一些（2026-12-13）
      const lineY = standing.y+(exit.y-standing.y)*along-19;
      const box = target.hurtbox();
      if (lineY < box.y0-8 || lineY > box.y1+8) continue;
      if (this.hit(target,{dmg:TIDE.lineDamage,kb:0,dir:Math.sign(dx)||this.face,cc:false,tideCharge:"line"}) === "hit") {
        this.gainEn(this.char.energy.line);
      }
    }
  }

  // 开渠的潮浪推到头，在落点留一个水潭（2026-12-12）
  tideUltLanding(x, y, z, dir, depth, targets) {
    let point;
    if (depth && this.belt) { const zz = clamp(z + dir * TIDE.ultRange, 0, this.belt.D); point = [x, this.belt.base.ground + zz - this.belt.D / 2]; }
    else point = [x + dir * TIDE.ultRange, y];
    return this.tideSurface(point, targets);
  }
  /* 潮琳挨打（2026-12-19）：脚下出一个水潭（和别的水潭一样最多两个），冒出来那一下把身边的人推开、打断 0.1 秒，好跑开。3 秒一次 */
  tideHitPool() {
    if (this.tideHitCd > 0) return; this.tideHitCd = TIDE_HIT.cd;
    const pool = { x: this.x, y: this.world.ground, z: this.z ?? 0, life: TIDE.life };
    this.tidePools.push(pool); if (this.tidePools.length > 2) this.tidePools.shift();
    if (!this._koi) { this.fx.parts.push({ ring: true, tide: true, x: pool.x, y: pool.y, life: .36, col: "#98f7e7", R: 91 });
    this.fx.burst(pool.x, pool.y - 13, this.C.glow, 14, 200); }
    for (const f of this._targets || []) {
      if (f.ko || f.minion || Math.abs(f.x - this.x) > TIDE_HIT.r || Math.abs(f.y - this.y) > 120 || !this.zOk(f, 60)) continue;
      this.hit(f, { dmg: 0, kb: TIDE_HIT.kb, up: 0, dir: Math.sign(f.x - this.x) || this.face, heavy: false, cc: true, shove: TIDE_HIT.t, spell: true, noRec: true });
    }
  }
  placeUltPool(targets) {
    const f = this.tideFlow;
    const safe = this.tideUltLanding(f.x, f.y, f.z, f.dir, f.depth, targets);
    if (!safe) return;
    const pool = { ...safe, life: TIDE.life };
    this.tidePools.push(pool);
    if (this.tidePools.length > 2) this.tidePools.shift();
    this.tideUltPool = { pool, until: this.anim + TIDE.ultDashWindow };
    if (this._koi) return;
    this.fx.parts.push({ ring: true, tide: true, x: pool.x, y: pool.y, life: .36, col: "#98f7e7", R: 91 });
    this.fx.burst(pool.x, pool.y - 13, this.C.glow, 18, 200);
  }

  // 开渠后 1.5 秒内按闪避：直接穿到开渠留下的水潭，算一次水潭传送（连线伤害、回溯回血、2 秒传送冷却）（2026-12-12）
  tideUltDash(targets) {
    const u = this.tideUltPool;
    if (!u || this.anim > u.until || !this.tidePools.includes(u.pool) || u.pool.life <= 0) { this.tideUltPool = null; return false; }
    if (this.st === "hurt" || this.st === "stun" || this.st === "skill" || this.st === "aim" || this.ko) return false;
    this.tideUltPool = null;
    const from = { x: this.x, y: this.y, z: this.z ?? 0 };
    if (!this.shiftTide(u.pool, targets)) return false;
    this.tideWarpCd = this.belt ? TIDE.beltWarpCd : TIDE.warpCd;
    this.tideRewind();
    this.tideStrikeLine(from, u.pool, targets);
    this.fx.text(this.x, this.y - 112, "穿潮", this.C.glow, true);
    return true;
  }

  tideCastBounds(view) {
    return {
      left:Math.max(20,this.x-TIDE.poolRange,view?.left ?? -Infinity),
      right:Math.min(this.world.width-20,this.x+TIDE.poolRange,view?.right ?? Infinity),
      top:view?.top ?? -Infinity, bottom:view?.bottom ?? Infinity,
    };
  }

  steerTideAim(input,view) {
    if (!Array.isArray(input)) {
      this.tideCursor = null;
      this.tideAim = null;
     
      return;
    }
    const bounds=this.tideCastBounds(view);
    if (!this.tideCursor) {
      const start=this.tideSurface([this.x+this.face*145,this.belt ? this.y : this.world.ground],undefined,bounds);
      this.tideCursor=start ? {x:start.x,y:start.y} : {x:this.x,y:this.y};
    }
    const cursor=this.tideCursor, world=this.world;
    const top=this.belt ? this.belt.base.ground-this.belt.D/2
      : world.ground-Math.max(0,...world.plats.map(p=>p.h),...(world.solids || []).map(p=>p.h));
    const bottom=this.belt ? this.belt.base.ground+this.belt.D/2 : world.ground;
    cursor.x=clamp(cursor.x+input[0],bounds.left,Math.max(bounds.left,bounds.right));
    cursor.y=clamp(cursor.y+input[1],top,bottom);
    this.tideAim=this.tideSurface([cursor.x,cursor.y],undefined,bounds);
  }

  tideObstacles(ground,z,clearance,targets) {
    const obstacles=(this.world.solids || []).map(part => ({
      left:part.x-clearance, right:part.x+part.w+clearance, top:ground-part.h
    }));
    for (const target of targets) {
      for (const wall of target.walls || []) {
        if (this.belt && Math.abs(z-(wall.z || 0))>40) continue;
        const half=wall.w/2+clearance;
        obstacles.push({left:wall.x-half,right:wall.x+half,top:ground-wall.h});
      }
    }
    return obstacles;
  }

  tideSurface([px,py],targets=this._targets || [],bounds={}) {
    const world=this.world, left=bounds.left ?? 20, right=bounds.right ?? world.width-20;
    if (left>right) return null;
    const x=clamp(px,left,right);
    const z=this.belt ? clamp(py-this.belt.base.ground+this.belt.D/2,0,this.belt.D) : 0;
    const ground=this.belt ? this.belt.base.ground+z-this.belt.D/2 : world.ground;
    const solids=world.solids || [];
    const obstacles=this.tideObstacles(ground,z,16,targets);
    const surfaces = [{left,right,y:ground}];
    if (!this.belt) {
      for (const part of [...world.plats,...solids]) {
        if (part.kind==="fence" || x<part.x || x>part.x+part.w) continue;
        surfaces.push({left:Math.max(left,part.x),right:Math.min(right,part.x+part.w),y:ground-part.h});
      }
    }
    let best = null, distance = Infinity;
    for (const surface of surfaces) {
      if (surface.left>surface.right || surface.y<(bounds.top ?? -Infinity) || surface.y>(bounds.bottom ?? Infinity)) continue;
      const blockers = obstacles.filter(wall => surface.y>wall.top+2);
      // The nearest valid point on each surface is either the aimed x or an edge of a blocker.
      const candidates = [clamp(x,surface.left,surface.right)];
      for (const wall of blockers) candidates.push(wall.left,wall.right);
      for (const candidate of candidates) {
        if (candidate<surface.left || candidate>surface.right ||
            blockers.some(wall => candidate>wall.left && candidate<wall.right)) continue;
        const error = Math.hypot(candidate-x,surface.y-py);
        if (error<distance) {
          best={x:candidate,y:surface.y,z};
          distance=error;
        }
      }
    }
    return best;
  }

  fireTide(heavy=false,point=null,view) {
    if (heavy && this.tideCastCd>0) { // 水潭重击冷却中：本机玩家提示还要等多久
      if (!this.bot && !this.remote && !(this._tideCdTip > this.anim)) { this._tideCdTip = this.anim + .5; this.fx.text(this.x, this.y - 118, `水潭冷却 ${this.tideCastCd.toFixed(1)}`, "#b4f9e6"); }
      return;
    }
    if (!heavy && this.anim < this.tideBasicReadyAt) return;
    const target=this.nearFoe(900);
    let dir=Math.sign((target?.x ?? this.x)-this.x) || this.face;
    const R0=heavy ? TIDE.range : TIDE.basicRange;
    const x=clamp(this.x+clamp(target ? target.x-this.x : dir*240,-R0,R0),20,this.world.width-20);
    const aimY=target ? target.y-36 : this.y-42;
    const bounds=heavy ? this.tideCastBounds(view) : null;
    const impact=heavy ? this.tideSurface(point ? [point.x,point.y] : [x,target?.y ?? this.world.ground],undefined,bounds) : {x,y:aimY,z:target?.z ?? this.z ?? 0};
    if (!impact) return;
    if (heavy) { this.tideCastCd=TIDE.heavyCd; this.poolVisual={at:this.anim,dir}; }
    else {
      this.tideBasicReadyAt = this.anim + TIDE.basicCd - (this.st==="attack" ? this.t : 0); // 抬手那 0.1 秒算在里面
      this.queued = false;
    }
    dir=Math.sign(impact.x-this.x) || dir;
    if (!heavy) this.tideCastFace=dir;
    else if (!this.belt) this.face=dir;
    const duration=clamp(Math.hypot(impact.x-this.x,impact.y-this.y+42)/1400,.15,.57);
    this.tideShots.push({...impact,ox:this.x+dir*15,oy:this.y-42,t:0,duration,heavy,dir,bounds,dmg:Math.round(this.atkV*(heavy ? 1.9 : this.mv("l1").dmg*2*(this.belt ? TIDE.beltShotMul : 1)))}); // 忍斗：水弹伤害 +15%（2026-12-14，老哥从 +30% 改回） /* 水弹 / 水潭的声音：watchFighter 看到新的就放 */
  }

  tideShotPoint(shot,t) {
    const p=clamp(t/shot.duration,0,1);
    return {x:shot.ox+(shot.x-shot.ox)*p,y:shot.oy+(shot.y-shot.oy)*p-Math.sin(p*Math.PI)*(shot.heavy?50:0)};
  }

  updateTide(dt, targets) {
    if (this.ko) this.steerTideAim(null);
    if (this.tideTap) { // 点早了的那一下：到点就放；过了 0.3 秒、挨打了、在瞄水潭就不算
      if (this.anim > this.tideTap || this.tideCursor || this.ko || this.st === "hurt" || this.st === "stun") this.tideTap = 0;
      else if (this.anim >= this.tideBasicReadyAt && this.st !== "attack" && !this.busy()) { this.tideTap = 0; this.attack(); }
    }
    this.tideCastCd = Math.max(0,this.tideCastCd-dt);
    this.tideWarpCd = Math.max(0,this.tideWarpCd-dt);
    if (this.tideHurt.length && this.anim - this.tideHurt[0].at > TIDE.rewindWindow) this.tideHurt = this.tideHurt.filter(h => this.anim - h.at <= TIDE.rewindWindow);
    this.tideShift = Math.max(0,this.tideShift-dt);
    if (this.tideLine && (this.tideLine.life-=dt)<=0) this.tideLine=null;
    this.tidePools = this.tidePools.filter(pool => (pool.life-=dt)>0);
    if (this.tideFlow) {
      this.tideFlow.t += dt;
      if (!this.remote && this.tideFlow.pooled === false && this.tideFlow.t >= .24 && !this.ko) { this.tideFlow.pooled = true; this.placeUltPool(targets); } // 浪头到 ultRange 的时候
      if (this.tideFlow.t >= .42) this.tideFlow = null;
    }
    if (this.ko) { this.tideShots=[]; return; }
    this.checkTideGate(targets);
    this.tideShots = this.tideShots.filter(shot => {
      const previous=this.tideShotPoint(shot,shot.t);
      shot.t+=dt;
      if (!shot.heavy) {
        const current=this.tideShotPoint(shot,shot.t);
        const hit=targets.find(enemy=>{
          if (enemy.ko || (this.belt && Math.abs(enemy.z-shot.z)>TIDE.beltShotZ)) return false;
          const box=enemy.hurtbox();
          if (this.belt) return Math.max(previous.x,current.x)>=box.x0-14 && Math.min(previous.x,current.x)<=box.x1+14; // 忍斗：只看左右和前后（前后 52→72），对手一偏也能打中（2026-12-14）
          return Math.max(previous.x,current.x)>=box.x0-8 && Math.min(previous.x,current.x)<=box.x1+8 &&
            Math.max(previous.y,current.y)>=box.y0-7 && Math.min(previous.y,current.y)<=box.y1+7;
        });
        if (!hit) return shot.t<shot.duration;
        if(this.hit(hit,{dmg:shot.dmg,dir:shot.dir,kb:0,cc:false,tideCharge:"basic"})==="hit" && !hit.minion) this.gainEn(this.enFor(false));
        return false;
      }
      if (shot.t<shot.duration) return true;
      const safe = this.tideSurface([shot.x,shot.y],targets,shot.bounds ?? {});
      if (!safe) return false;
      Object.assign(shot,safe);
      this.tidePools.push({x:shot.x,y:shot.y,z:shot.z,life:TIDE.life});
      if (this.tidePools.length>2) this.tidePools.shift();
      const [clipLeft,clipRight]=this.tideWaterEdges(shot,targets);
      if (!this._koi) { this.fx.parts.push({ring:true,tide:true,x:shot.x,y:shot.y,life:.36,col:"#98f7e7",R:91,clipLeft,clipRight});
      this.fx.burst(shot.x,shot.y-13,this.C.glow,shot.heavy?22:13,shot.heavy?230:155); }
      for (const enemy of targets) {
        if (enemy.ko || Math.abs(enemy.x-shot.x) > (shot.heavy?86:TIDE.radius) ||
            Math.abs(enemy.y-shot.y) > (shot.heavy?96:62) || (this.belt && Math.abs(enemy.z-shot.z)>52)) continue;
        this.hit(enemy,{dmg:shot.dmg,kb:0,dir:shot.dir,cc:false,heavy:true,hv:1});
      }
      return false;
    });
  }

  tideWaterEdges(point,targets=this._targets || []) {
    const ground=this.belt ? this.belt.base.ground+point.z-this.belt.D/2 : this.world.ground;
    let left=0, right=this.world.width;
    for (const wall of this.tideObstacles(ground,point.z,0,targets)) {
      if (point.y<=wall.top+2) continue;
      if (point.x<=wall.left) right=Math.min(right,wall.left);
      else if (point.x>=wall.right) left=Math.max(left,wall.right);
      else return [point.x,point.x];
    }
    return [left,right];
  }

  clipTideWater(ctx,point) {
    const [left,right]=this.tideWaterEdges(point);
    ctx.beginPath();
    ctx.rect(left,point.y-60,right-left,120); // 忍斗水潭画得更高，裁剪框也放大
    ctx.clip();
  }

  clearTidePools(x,y,z=0) {
    let cleared=0;
    this.tidePools=this.tidePools.filter(pool => {
      if (Math.abs(pool.x-x)>120 || Math.abs(pool.y-y)>26 || (this.belt && Math.abs(pool.z-z)>48)) return true;
      const [clipLeft,clipRight]=this.tideWaterEdges(pool);
      if (!this._koi) { this.fx.parts.push({ring:true,tide:true,x:pool.x,y:pool.y,life:.26,col:"#a6e9ef",R:59,clipLeft,clipRight});
      this.fx.burst(pool.x,pool.y-4,"#8dece3",9,135); }
      cleared++;
      return false;
    });
    return cleared;
  }

  drawTidePreview(ctx) {
    if (this.skillPending && !this.ko && this.en >= 100 && !(this.sealT > 0)) this.drawTideUltGuide(ctx);
    if (!this.tideAim || this.ko) return;
    const firstPool = this.tidePools.find(pool => pool.life > 0);
    const origin = firstPool || this;
    if (this._koi) { koiAim(ctx, this.C, {x:origin.x,y:origin.y-(firstPool ? 1 : 35)}, {x:this.tideAim.x,y:this.tideAim.y-1}, this.belt ? TIDE.beltRadius : TIDE.radius, this.belt ? TIDE.beltDepth : 10, this.anim); return; }
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#dcfff8";
    ctx.lineWidth = 3;
    ctx.setLineDash([9,5]);
    ctx.beginPath();
    ctx.moveTo(origin.x,origin.y-(firstPool ? 1 : 35));
    ctx.lineTo(this.tideAim.x,this.tideAim.y);
    ctx.stroke();
    ctx.restore();
  }

  // 按住开渠时的辅助线：潮浪推多远、水潭会落在哪（只画自己的）（2026-12-12）
  drawTideUltGuide(ctx) {
    const [dx, dz] = this.aimDir();
    const depth = Boolean(this.belt) && Math.abs(dz) > Math.abs(dx);
    const dir = depth ? Math.sign(dz) : (Math.sign(dx) || this.face);
    const land = this.tideUltLanding(this.x, this.y, this.z ?? 0, dir, depth);
    if (!land) return;
    if (this._koi) { koiAim(ctx, this.C, {x:this.x,y:this.y-19}, {x:land.x,y:land.y-1}, this.belt ? TIDE.beltRadius : TIDE.radius, this.belt ? TIDE.beltDepth : 10, this.anim, true); return; }
    ctx.save();
    ctx.strokeStyle = "#dcfff8"; ctx.lineWidth = 3; ctx.setLineDash([9,5]);
    ctx.beginPath(); ctx.moveTo(this.x, this.y - 19); ctx.lineTo(land.x, land.y - 19); ctx.stroke();
    ctx.setLineDash([6,4]); ctx.globalAlpha = .8;
    ctx.beginPath(); ctx.ellipse(land.x, land.y - 1, this.belt ? TIDE.beltRadius : TIDE.radius, this.belt ? TIDE.beltDepth : 10, 0, 0, 2 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  /* 「锦鲤」要知道的：池子、水弹、浪、瞬移、传送冷却、归潮还在不在。联机对手和录像里没有最后两样（null），特效那边自己记 */
  koiOpt() {
    const pt = (q) => { const p = this.tideShotPoint(q, q.t), n = this.tideShotPoint(q, q.t + 0.012); return { x: p.x, y: p.y, a: n.x === p.x && n.y === p.y ? (q.dir > 0 ? 0 : Math.PI) : Math.atan2(n.y - p.y, n.x - p.x), heavy: q.heavy, big: 1, t: q.t, tx: q.x }; };
    return { rx: this.belt ? TIDE.beltRadius : TIDE.radius, ry: this.belt ? TIDE.beltDepth : 10, slam: 120, blast: 86, floor: deerOpt(this).floor, clip: (g, p) => this.clipTideWater(g, p),
      st: () => ({ pools: this.tidePools, shots: this.tideShots.map(pt), flow: this.tideFlow, shift: this.tideShift, line: this.tideLine, cd: this.remote ? null : this.tideWarpCd, lives: this.remote ? null : this.tideRevived ? 0 : 1, belt: !!this.belt, aim: !!this.tideAim, near: this.duel().near }) };
  }

  /* 「追星」要知道的：飞着的箭、记仇还剩几秒、瞄哪。far：联机对手、录像，箭打中没打中只能照位置猜 */
  starOpt() { return this._starOpt || (this._starOpt = { slam: 120, floor: deerOpt(this).floor, st: () => ({ arrows: this.waves.filter((w) => w.arrow && !w.orb && !w.coin), red: this.grudgeT || 0, aim: this.st === "aim" ? this.aimDir() : null, far: !!this.remote, near: this.duel().near }) }); }

  /* 「熔岩」要知道的：不动如岩、强化还剩几秒（联机对手、录像只知道有没有，给 -1）、是不是强化那一刀、恒定还剩几秒 */
  lavaOpt() { return this._lavaOpt || (this._lavaOpt = { slam: 120, floor: deerOpt(this).floor, st: () => ({ bar: (this.stoneB || 0) / 100, emp: this.remote ? (this.illustratedEmpower === 1 ? -1 : 0) : Math.max(0, this.empT || 0), on: this.st === "attack" && (this.remote ? this.illustratedEmpower === 2 : !!this.empOn), con: this.constT || 0, near: this.duel().near }) }); }

  /* 「纸鸢」要知道的：城还在还剩几秒、竿子长了几成、脚下那一圈 */
  kiteOpt() { return this._kiteOpt || (this._kiteOpt = { slam: 120, floor: deerOpt(this).floor, st: () => ({ ...lanceLook(this), near: this.duel().near }) }); }
  feitieOpt() { return this._ftOpt || (this._ftOpt = { floor: deerOpt(this).floor, st: () => ({ ult: (this.decisiveT || 0) > 0, ...this.duel() }) }); }

  /* 「纸箱骑士」要知道的：下砸、破魔打得到多远，悬停指着哪，飞着的剑气，最近的对手多远 */
  boxOpt() { const o = this; return this._boxOpt || (this._boxOpt = { slam: 120, ult: 170, hover: HOVER_MAX, dir: () => o.hoverDir(), get waves() { return o.waves; }, floor: deerOpt(this).floor, near: () => o.duel().near }); }

  drawTide(ctx) {
    this._koi = skinOf(this.char) === "koi"; if (this._koi) { const R = this._koiOpt || (this._koiOpt = this.koiOpt()); R.rx = this.belt ? TIDE.beltRadius : TIDE.radius; R.ry = this.belt ? TIDE.beltDepth : 10; koiPools(ctx, this, 0, R); koiWater(ctx, this, 0, R); return; } /* 潮琳的「锦鲤」：荷花池、小锦鲤水弹、鱼群 */
    ctx.save();
    const foe = this.C !== this.char.colors; /* 对手也是潮琳时，他的水潭画成红的、不写号码，免得当成自己多了一个（2026-12-25） */
    for (const [index,pool] of this.tidePools.entries()) {
      ctx.globalAlpha = Math.min(.88,pool.life);
      ctx.fillStyle = foe ? "#8a3a4e" : "#2e9e9d"; ctx.strokeStyle = foe ? "#ffb3bf" : "#b4f9e6"; ctx.lineWidth = 2;
      ctx.save(); this.clipTideWater(ctx,pool);
      ctx.beginPath(); ctx.ellipse(pool.x,pool.y-1,this.belt?TIDE.beltRadius:TIDE.radius,this.belt?TIDE.beltDepth:10,0,0,2*Math.PI); ctx.fill(); ctx.stroke(); // 忍斗：画出来的水潭 = 能踩进去传送的范围
      ctx.restore();
      if (foe) continue;
      ctx.fillStyle = "#defdf6"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center";
      ctx.fillText(String(index+1),pool.x,pool.y-5);
    }
    for (const shot of this.tideShots) {
      const {x,y} = this.tideShotPoint(shot,shot.t);
      ctx.globalAlpha = .8; ctx.fillStyle = "#3cd4c6"; ctx.shadowColor="#44e5d6"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.ellipse(x,y,shot.heavy?18:11,shot.heavy?10:6,.4*shot.dir,0,2*Math.PI); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = "#d6fff4";
      ctx.beginPath(); ctx.ellipse(x,y,shot.heavy?10:6,shot.heavy?5:3,.4*shot.dir,0,2*Math.PI); ctx.fill();
    }
    const line = this.tideLine;
    if (line) {
      ctx.globalAlpha = clamp(line.life/.32,0,1);
      ctx.beginPath(); ctx.moveTo(line.from.x,line.from.y-19); ctx.lineTo(line.to.x,line.to.y-19);
      ctx.strokeStyle="#5de9ed"; ctx.lineWidth=11; ctx.stroke();
      ctx.strokeStyle="#e4fffe"; ctx.lineWidth=3; ctx.stroke();
    }
    const flow = this.tideFlow;
    if (flow) {
      ctx.globalAlpha = clamp(1-flow.t/.42,0,1);
      const front = Math.min(TIDE.ultRange,55+900*flow.t);
      ctx.translate(flow.x,flow.y-5);
      if (flow.depth) { ctx.rotate(flow.dir*Math.PI/2); ctx.scale(0.58,.45); }
      else ctx.scale(flow.dir,1);
      ctx.strokeStyle="#d6fff6"; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(0,0);ctx.quadraticCurveTo(front*.5,-17,front,0);ctx.stroke();
      ctx.fillStyle="#67e7d5";ctx.beginPath();ctx.moveTo(Math.max(0,front-126),0);
      ctx.bezierCurveTo(front-69,0,front-50,-70,front,-30);
      ctx.bezierCurveTo(front+16,-13,front-26,-30,front-12,-9);
      ctx.quadraticCurveTo(front-1,-1,front+4,0);ctx.fill();
    }
    ctx.restore();
  }

  // 打中别人：交给 onHit（联机时发给对面），乐尼顺便回血（冲刺中那一刀不回）
  hit(t, info) {
    if (info.laugh) t._hat = skinOf(this.char); /* 冬天皮肤：笑的人头上扣一顶小帽子 */
    if (info.sx == null) info = { ...info, sx: this.x }; // 从哪边打过来的（高尔德的盾看这个）
    if (isTank(this.char)) info = { ...info, byTank: 1 }; /* 重装打的：岩谷多攒怒气 */
    if (this.ramp > 1 && info.dmg > 0) info = { ...info, dmg: Math.round(info.dmg * this.ramp) }; /* 单挑越拖越疼：arena 每帧给 ramp */
    if (this.grudgeT > 0 && info.dmg) info = { ...info, dmg: Math.round(info.dmg * (1 + this.char.grudge.add)) }; // 记仇：伤害 +20%
    if (this.char.notch && info.dmg > 0) info = { ...info, dmg: Math.round(info.dmg * notchMul(this)) }; /* 霍纳：刻痕越多越疼 */
    if (this.penT > 0 && info.dmg > 0) info = { ...info, dmg: Math.round(info.dmg * penMul(this)) }; /* 梅墨·落笔：自己和身边的队友多打一点 */
    if (this.char.recorder && info.dmg > 0 && !info.spell && !info.noRec && !info.burn) info = { ...info, burn: [2.5, this.atkV * 0.3] }; // 闲材：打出伤害就点火，2.5 秒灼烧
    // 在扣盾前记录，打破护盾的这一击也会削减吸血。
    const shielded = info.dmg > 0 && (t.barrier > 0 || t.shieldT > 0);
    if (info.hv == null) info = { ...info, hv: !info.spell && ((this.st === "attack" && (this.move === "heavy" || this.move === "counter" || this.move === "pull" || (this.char.stone && this.empOn))) || this.st === "chase" || this.st === "emerge") ? 1 : 0 }; /* 重击键打出来的：数字是黄的（岩心按完重击强化的那一刀也算，普攻第三刀不算；箭、水弹、新月斩自己带） */
    const result = (this.onHit || ((tt, i) => tt.receive(i)))(t, info);
    if (info.seal) t._sealBy = this; /* 谁封的：封印画成什么样看他穿的皮肤 */
    if (this._aur && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); auroraHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._deer && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); deerHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._lamb && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); lambHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._par && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); parHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, !!info.minion); }
    if (this._thief && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); thiefHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy || info.grab ? 1.3 : 1, info.dir || 0); }
    if (this._koi && info.dmg > 0 && (!info.spell || this.char.tide) && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); koiHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy || info.spell || info.tideCharge === "line" ? 1.3 : 1, info.dir || 0); }
    if (this._star && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); starHit(this, t, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._lava && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); lavaHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._box && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); boxHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._kite && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); kiteHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._shadow && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); shadowHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._voyage && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); voyageHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._pd && info.dmg > 0 && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); pdHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._yx && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); yxHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._bloom && info.dmg > 0 && (!info.spell || (this.ultAt != null && Math.abs(this.anim - this.ultAt - OATH_IMPACT_AT) < 0.04)) && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); bloomHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._wick && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); wickHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._fw && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); fwHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1); }
    if (this._ram && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); ramHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0); }
    if (this._har && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); harvestHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1, info.dir || 0, !!info.trueDmg); }
    if (this._hare && info.dmg > 0 && !info.spell && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); hareHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, info.heavy ? 1.3 : 1); }
    if (this._ft && info.dmg > 0 && !["ko", "blocked", "immune", "dodged", "perfect", "sealed"].includes(result)) { const b = t.hurtbox(); feitieHit(this, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); }
    mendDealt(this, info, result); /* 普利斯：普攻打中攒补丁 */
    if (this.char.stone && info.dmg > 0) this.stoneAdd(this.char.stone.deal);
    if (this.char.wind && info.dmg > 0) this.windHold = this.char.wind.hold; // 藤希：打中人后 1 秒风势不掉
    // 闲材：只要打出伤害就点一根蜡烛（普攻、闪撞、钻出来、下砸都算；六生相和大招不算）。同一个动作对同一个人只点一根
    if (this.char.recorder && info.dmg > 0 && !info.spell && !info.noRec && !(t.armored && t.armored()) && !(t._recBy === this && t._recAct === this.act)) { t._recBy = this; t._recAct = this.act; t.records = Math.min(this.char.recorder, (t.records || 0) + 1); }
    if (this.remote) return result;
    const ls = (this.char.lifesteal || 0) * (shielded ? 0.8 : 1);
    if (info.spell) return result; // 六生相打中不回血
    if (this.st === "attack" && this.lsDone) return result; // 一刀只回一次（多段也是）
    if (ls && !this.dashAtk && !this.ko && this.hp < this.max) { if (this.st === "attack") this.lsDone = true; this.hp = Math.min(this.max, this.hp + ls); sfx.from(this).heal(); }
    return result;
  }

  // ---------- 受击 ----------
  hurtbox() { return { x0: this.x - 15, x1: this.x + 15, y0: this.y - 78, y1: this.y }; }
  // 持续伤害（闲材的灼烧）和延迟斩杀：每 0.5 秒烧一次，吃抗性和护盾，不打断、不闪白
  tickDot(dt) {
    if (this.ko) { this.burnT = 0; this.execP = null; return; }
    if (this.execP && (this.execP.t -= dt) <= 0) {
      const k = this.execP.k; this.execP = null;
      if (this.hp > 0 && this.hp <= this.max * k && !(this.inv > 0)) { this.hp = 0; this.fx.flash = 0.2; if (this.infinite) this.hp = this.max; else this.down(); return; }
    }
    if (this.burnT > 0) {
      this.burnT -= dt; this.burnTick = (this.burnTick || 0.5) - dt;
      if (Math.random() < 0.35) this.fx.parts.push({ x: this.x + rand(-12, 12), y: this.y - rand(20, 70), vx: rand(-20, 20), vy: -rand(60, 140), life: 0.35, col: Math.random() < 0.5 ? "#ff9a5c" : "#ffd27a", r: 3 });
      if (this.burnTick <= 0) {
        this.burnTick += 0.5;
        let d = this.constT > 0 ? 0 : this.burnDps * 0.5; const rs = this.char.resist || 0; d *= (1 - rs) * (this.drT > 0 ? 0.8 : 1) * (1 - this.stoneDr()); d = Math.max(1, Math.round(d));
        if (this.barrier > 0) { const a = Math.min(this.barrier, d); absorb(this, a); d -= a; this.num(a, "shield", { small: true }); }
        this.hp = Math.max(0, this.hp - d); this.num(d, "hit", { small: true });
        if (this.hp <= 0) { if (this.infinite) this.hp = this.max; else this.down(); }
      }
      if (this.burnT <= 0) this.burnT = 0;
    }
  }
  // 霸体：塞连斯大招（armorT）和重剑普攻中。挡控制，也挡负面效果（破魔、眩晕、蜡烛这些），纯伤害照吃
  armored() { return this.armorT > 0 || this.braveT > 0 || /* 费尔·那几夜 */ (!!this.char.notch && standing(this)) || /* 霍纳：站出来那一步打不断 */ (!!this.char.combo && this.st === "attack" && this.move === "heavy" && slamArmor(this, this.M || this.mv("heavy"))) /* 塞连斯砸地 */ || (this.move === "judge" && this.st === "attack" && this.t <= ((this.M && this.M.a1) || 0.36)) || (!this.swift && this.st === "attack" && this.move !== "heavy" && (this.char.stone || this.t <= ((this.M && this.M.a1) || 0.3))); } /* 岩心例外：后摇也霸体 */ /* 重剑普攻：只有出招到挥完剑那一段霸体，后摇没有 */
  receive(info) { if (info.gift) { takeGift(this, info); return "gift"; } /* 捡到洛因的钱 */
    if (this.ko) return "ko";
    if (info.inner) return takeInner(this, info); /* 费尔翻脸：从里头疼的，挡不住、闪不开 */
    if (this.shade && leanCover(this, info)) return "blocked"; /* 费尔：躲在影子身后 */
    if (this._mates) for (const m of this._mates) if (m !== this && m.shade && !m.ko && leanCover(this, info, m)) return "blocked"; /* 2 对 2：队友也能躲 */
    this._noLock = !!info.noLock;
    if (this.char.guard || this.wallT > 0) { const g = guardReceive(this, info); if (typeof g === "string") return g; info = g; } // 高尔德：盾墙、举盾、硬化
    if (this._mates && wallCover(this, info)) return "blocked"; // 2 对 2：躲在队友高尔德的盾墙后面
    if (this.constT > 0) { this.stoneAdd(this.char.stone ? this.char.stone.take : 0); if (!(this._ctxT > 0)) { this._ctxT = 0.4; this.fx.text(this.x, this.y - 118, "不可选中", "#d8c79a"); } return "immune"; } // 岩心恒定：什么都打不到（对面出招照样攒大招）
    if (info.seal && this.armored()) { this.fx.text(this.x, this.y - 125, "霸体", "#ffd9a0"); if (info.sealOnly) return "immune"; info = { ...info, seal: 0 }; } // 霸体不被破魔
    if (this.st === "burrow" && this.t > 0.12) return "dodged"; // 闲材在地下：什么都打不到
    if (info.seal && this.ccImm > 0) { this.fx.text(this.x, this.y - 125, "免疫", "#b7c3ff"); if (info.sealOnly) return "immune"; info = { ...info, seal: 0 }; } // 哀·终期间不被破魔
    if (info.seal) { dropRewrite(this); /* 梅墨写的那层盾，破魔一碰就散 */ this.sealT = Math.max(this.sealT || 0, info.seal); this.fx.text(this.x, this.y - 125, "被破魔", "#c9a6ff", true); if (info.sealOnly) return "sealed"; } // 破魔躲不掉
    if (this.char.analyze && !info.seal && !info.sure && !(this.inv > 0) && !(this.sightCd > 0) && (info.dmg > 0 || info.cc)) return this.seeThrough(info); // 尘洛·看透：自动闪开这一下（破魔、必中的箭躲不掉）
    if (this.char.joy && joyRobe(this, info, skinOf(this.char))) return "dodged"; /* 喜灵·百衲衣：裹走，这一下没打着 */
    const brk = info.sure && this.st === "dodge"; // 西蒙大招：闪避躲不掉，闪到一半直接被打断
    if (brk) this.fx.text(this.x, this.y - 125, "闪避被打断", "#ffb3b3", true);
    if (this.inv > 0 && !(info.sure && (this.st === "dodge" || this.inv < 0.5))) {
      if (this.st === "dodge" && this.perfectWin > 0 && !this.perfected) {
        this.perfected = true; this.gainEn(this.bot ? 15 : 30); if (!this.bot) this.fx.slow = 0.5; // 人机完美闪避：不慢放，能量减半（2026-12-12）
        this.fx.text(this.x, this.y - 110, "完美闪避", "#9fe7ff", true);
        return "perfect";
      }
      return "dodged";
    }
    if (this.shieldT > 0 && info.dmg > 0) { // 恐·备的盾：挡下一次攻击
      this.shieldT = 0; this.fx.text(this.x, this.y - 110, "格挡", "#c9a6ff", true); this.fx.burst(this.x + (info.dir ? -info.dir : this.face) * 22, this.y - 50, "#c9a6ff", 14, 200); sfx.block();
      return "blocked";
    }
    if (info.burn) { const [bt, dps] = info.burn; if (!(this.burnT > 0) || dps >= (this.burnDps || 0)) this.burnDps = dps; this.burnT = Math.max(this.burnT || 0, bt); this.burnTick = this.burnTick || 0.5; } // 灼烧：纯伤害，霸体挡不住
    if (this.char.grudge) this.grudgeT = this.char.grudge.t; // 西蒙：记仇
    this.hitT = 0.6; // 刚挨打：0.6 秒内可以替身
    if (this._mates && info.dmg > 0) info = mendShare(this, info); /* 2 对 2：身边有普利斯，两成转给他 */
    if (this.char.lean) leanTaken(this, info); /* 费尔：挨打攒怕 */
    if (this.char.notch) notchTaken(this, info); /* 霍纳：挨打掉一道刻痕 */
    if (this.char.wrath) wrathTaken(this, info); /* 岩谷：挨打攒怒气 */
    const rs = info.trueDmg ? 0 : this.char.resist || 0; // 伤害抗性：受到的伤害按比例减少；真伤不吃
    const dr = info.trueDmg ? (this.exposedT > 0 ? 1.25 : 1) * tankMul(this.char, info) /* 真伤：什么减伤都不吃，只有普利斯「留在里面」的加伤照算；岩谷的真伤打重装更疼（tankMul） */ : (this.drT > 0 ? 0.8 : 1) * (1 - this.stoneDr()) * mendTakeMul(this); /* 普利斯：补丁减伤、留在里面 +25% */ // 惊·醒：减伤 20%；岩心被动：最多再减 20%
    if (this.char.stone) this.stoneAdd(this.char.stone.take);
    if ((rs || dr !== 1) && info.dmg) info = { ...info, dmg: Math.max(1, Math.round(info.dmg * (1 - rs) * dr)) }; // 抗性 / 减伤：真伤（岩谷）不吃，上面算好了
    if (this.barrier > 0 && info.dmg > 0 && !info.trueDmg) { // 护盾：先扣护盾；真伤（trueDmg）无视护盾，直接扣血
      // 有盾时这一下整下伤害减 10%：先扣盾，盾被打破的话剩下的扣血（这一下仍然是减过 10% 的），盾消失后就没有减免了
      const want = info.dmg * 0.9; let a, left;
      if (want <= this.barrier) { a = Math.max(1, Math.round(want)); left = 0; } else { a = this.barrier; left = Math.max(0, Math.round(want - this.barrier)); }
      absorb(this, a); info = { ...info, dmg: left };
      this.num(a, "shield"); if (this.barrier <= 0) { this.fx.burst(this.x, this.y - 45, "#e9f2ff", 12, 200); sfx.shieldBreak(); }
    }
    if (info.grab) { // 尘洛拆解：被抓中 5 秒攻击 -30%（霸体、免控不吃）
      if (this.armored() || this.ccImm > 0) this.fx.text(this.x, this.y - 125, "霸体", "#ffd9a0");
      else { this.weakT = info.grab; this.weakNew = true; this.fx.text(this.x, this.y - 125, "被拆解 · 攻击 -30%", "#f2dc8a", true); }
    }
    if (info.flinch && info.cc !== false) { /* 灵动普攻的小控制：连着吃到 3 下就护住（只掉血不被打断），免得被一直连到死；0.6 秒没挨打重新算 */
      if (this.anim - (this.flinchAt ?? -9) > 0.6) this.flinchN = 0;
      if ((this.flinchN || 0) >= FLINCH_MAX) { info = { ...info, cc: false }; this.guardAt = this.anim; }
      else { if (this.anim - (this.flinchAt ?? -9) > 0.1) this.flinchN = (this.flinchN || 0) + 1; this.flinchAt = this.anim; } /* 未结一刀三段只算一下 */
    }
    if (!this.swift && info.dmg > 0 && !this.ko) { /* 坦克（塞连斯、岩心）挨打：回能量，之后 3 秒伤害 +15%（2026-12-19） */
      if (!(info.sw && info.sw === this.tankSw)) this.gainEn(TANK_HIT.en); /* 一刀分几段的（未结），同一刀只回一次 */
      this.tankSw = info.sw || null;
      const up = duelOf(this.char).hit - 1; if (up > 0 && !(this.rageT > 0) && !this.remote) this.fx.text(this.x, this.y - 128, `受击 · 伤害 +${Math.round(up * 100)}%`, "#ffb38a");
      this.rageT = TANK_HIT.t;
    }
    if (this.char.tide && info.dmg > 0 && !this.ko && !this.remote) this.tideHitPool(); /* 潮琳挨打：脚下出水潭，把身边的人推开一下 */
    const noCC = this.armored() || this.ccImm > 0 || info.cc === false;
    this.hitVisual(info, !noCC); /* 打击感：停顿、抖、火花、震屏、闪白、声音（2026-12-19） */
    this.lastTaken = info.dmg; /* 这一下实际扣的血（减伤、护盾之后），训练场统计用 */
    if (noCC) { // 霸体或无控制的攻击：掉血但不被打断
      const hp0 = this.hp; this.hp = Math.max(0, this.hp - info.dmg); this.inv = info.seg ? 0 : 0.12; this.noteTideHurt(hp0);
      this.num(info.dmg, kindOf(info.trueDmg, info.hv));
      this.spellHit(info);
      if (this.hp <= 0 && this.infinite) this.hp = this.max; else if (this.hp <= 0) this.down();
      return "hit";
    }
    const hp0 = this.hp; this.hp = Math.max(0, this.hp - info.dmg); this.noteTideHurt(hp0);
    this.gainEn(4);
    this.st = "hurt"; this.t = 0; this.move = null; this.inv = info.seg ? 0 : 0.12; this.carryT = 0; this.hurtDur = info.flinch || info.shove || 0.38; /* 挨打多久：灵动普攻 0.2 秒，潮琳水潭推人 0.1 秒，别的 0.38 秒 */
    const pop = !info.flinch && (!!info.up || !!info.heavy || !this.ground || !!this.belt); /* 轻击（没有 up、不是重击）在地上挨打：贴着地往后滑，不再被挑起来（2026-12-19）；忍斗照旧 */
    this.vx = info.dir * info.kb * 0.8; if (pop) { this.vy = -(info.up ? info.up : 140); this.ground = false; } else this.vy = this.ground ? 0 : Math.max(0, this.vy || 0); /* 灵动普攻打到空中的人：往上的劲没了，往下掉的速度留着，不会一刀一刀停在半空 */
    if (info.carry) { [this.carryV, this.carryT, this.carryWall, this.carryStun] = info.carry; this.vx = this.carryV; } // 被藤希追云顶着一起跑
    if (this.char.wind) this.wind = Math.max(0, (this.wind || 0) - this.char.wind.hitLoss); // 藤希被打退：风势掉一截
    if (this.belt && info.pushz) this.tidePushZ = info.pushz;
    this.num(info.dmg, kindOf(info.trueDmg, info.hv));
    if (info.stun || info.exec) this.spellHit(info); // 带眩晕 / 斩杀的控制技（闲材 5 笔焚卷等）
    if (this.hp <= 0 && this.infinite) this.hp = this.max;
    else if (this.hp <= 0) this.down();
    return "hit";
  }
  /* 打击感（2026-12-19）：只管画面和声音，不改血。receive 里调；联机时打中对面，自己这边也先调一次，不等网络
     停顿：轻 0.08 / 重 0.14 秒（霸体、无控制的短一点，未结一刀三段的每段更短）；停顿时挨打的人左右抖；
     火花从刀砍到的那一侧冒出来，顺着打过来的方向喷；画面往挨打的方向推一下再弹回（arena 的 fx.kickTo） */
  hitVisual(info, ccHit = true) {
    const fx = this.fx; if (!fx) return;
    const H = !!info.heavy, d = info.dir || -(this.face || 1);
    const stop = info.seg ? (H ? 0.07 : 0.05) : ccHit ? (H ? 0.14 : 0.08) : (H ? 0.1 : 0.06);
    fx.stop = Math.max(fx.stop || 0, stop);
    fx.shake = Math.max(fx.shake || 0, H ? 4 : 1.5);
    if (fx.kickTo) fx.kickTo(d, H ? 11 : 5);
    this.flashT = 0.12; this.jolt = 0.12; this.joltDir = d; this.quake = H ? 5 : 3;
    sfx.hit(H, this.char.id);
    if (!fx.parts) return;
    if (info.tip) tipFx(this, d); /* 贝克：枪尖打中 */
    const cx = this.x - d * 16, cy = this.y - 55, a0 = d > 0 ? 0 : Math.PI;
    fx.parts.push({ x: cx, y: cy, vx: 0, vy: 0, life: 0.12, col: "#fff", r: 10, spark: true, rot: a0 + rand(-0.35, 0.35), sz: H ? 1.4 : 1 });
    for (let i = 0, n = H ? 10 : 6; i < n; i++) { const a = a0 + rand(-0.6, 0.6), v = rand(H ? 380 : 300, H ? 820 : 600); fx.parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rand(0.12, 0.24), col: i % 3 ? "#ffe7b0" : "#ffffff", r: 2, streak: true }); }
    if (fx.burst) fx.burst(this.x, this.y - 45, "#ff8a9a", H ? 6 : 3, 160);
  }
  /* 普利斯·替人说话：队友那边转过来的伤害，先扣盾再扣血，不打断、不击退 */
  takeShared(v) {
    if (this.ko || this.constT > 0) return;
    if (this.barrier > 0) { const a = Math.min(this.barrier, v); absorb(this, a); v -= a; this.num(a, "shield"); }
    if (v <= 0) return;
    this.hp = Math.max(0, this.hp - v); this.num(v, "hit");
    if (this.hp <= 0) { if (this.infinite) this.hp = this.max; else this.down(); }
  }
  // 护盾：按最大生命的比例给，持续 5 秒，不叠加（取大的那个）；stack = true：塞连斯的叠层盾，每层各自 5 秒
  gainBarrier(frac, dur = 5, stack = false) {
    const v = Math.round(this.max * frac);
    if (stack) addLayer(this, v, dur); else setBase(this, v, dur);
    if (!this.remote) { this.fx.text(this.x, this.y - 125, "护盾 +" + v, "#e9f2ff", true); this.fx.burst(this.x, this.y - 45, "#e9f2ff", 16, 220); }
  }
  // 怒·崩：眩晕（霸体、免控时不晕）+ 残血斩杀
  spellHit(info) {
    if (info.exec && this.hp > 0 && this.hp <= this.max * info.exec) { this.execP = { t: 0.2, k: info.exec }; this.fx.text(this.x, this.y - 130, "斩杀", "#ff8a6a", true); } // 0.2 秒后结算：同时放哀·终（净化）能解掉
    if (info.stun && this.hp > 0 && !this.armored() && !(this.ccImm > 0)) { this.st = "stun"; this.t = 0; this.stunT = info.stun; this.move = null; this.vx = 0; this.laughT = info.laugh ? info.stun : 0; this.fx.text(this.x, this.y - 125, info.laugh ? "笑停了" : "眩晕", "#ffd27a"); }
  }

  // ---------- 更新 ----------
  update(dt, targets) {
    const W = this.world;
    this.anim += dt; this.t += lungeClock(this, this.M, dt);
    if (this.char.tide && !this.remote) this.updateTide(dt, targets);
    if (!this.remote && this.oathPending && this.anim - this.ultAt >= OATH_IMPACT_AT) {
      this.oathPending = false;
      if (ultimatePose(this.char, this.st, OATH_IMPACT_AT, this.ground)) {
        this.fx.shake = Math.max(this.fx.shake || 0, 7);
        for (const target of targets) {
          const box = target.hurtbox();
          const front = (target.x - this.x) * this.face;
          const dy = this.dzY(target);
          if (target.ko || front < -5 || front > 130 || !this.zOk(target, 46) ||
              box.y1 - dy < this.y - 90 || box.y0 - dy > this.y + 8) continue;
          this.hit(target, { dmg: Math.round(this.atkV * 2), dir: this.face, kb: 0, cc: false, heavy: true, spell: true });
        }
      } else this.ultAt = null;
    }
    if (this.char.king || (this.minions && this.minions.length)) kingTick(this, dt, targets); // 凯里的分灵（尘洛复刻称王也有）
    if (this.remote && this.char.lance) lanceTick(this, dt); /* 联机对面的贝克：大招还剩几秒，往前走时间 */
    if (this.remote && this.char.notch) notchTick(this, dt); /* 联机对面的旗：往前走时间，画面才连着 */
    if (this.char.lean || this.shade || this.beam || this.ghost || this.stabFx) leanTick(this, dt, targets); /* 费尔：影子、怕、那几夜（尘洛复刻的倒戈也在这里） */
    if (this.pouch || this.klass) purseTick(this, dt, targets); /* 洛因：铜钱、学堂（尘洛复刻的学堂也在这里） */
    joyTick(this, dt, targets); /* 喜灵：拐杖、百衲衣、瞬移的画面；被逗笑的人也在这里倒数 */
    this.flashT = (this.flashT || 0) - dt; this.jolt = (this.jolt || 0) - dt; if (!(this.fx && this.fx.stop > 0)) this.quake = 0; /* 联机对手也减：自己这边打中对面时先闪白、抖一下 */
    if (this.remote) { // 联机对手：平滑移到网络给的位置
      if (this.char.tide) {
        this.tideShift=Math.max(0,this.tideShift-dt);
        if (this.tideLine && (this.tideLine.life-=dt)<=0) this.tideLine=null;
        for(const shot of this.tideShots) shot.t=Math.min(shot.duration,shot.t+dt);
        if (this.tideFlow && (this.tideFlow.t+=dt)>=.42) this.tideFlow=null;
      }
      /* 联机预测（2026-12-17）：快照之间按对面发来的速度先往前挪（最多猜 0.12 秒），新快照到了再拉回来，对手走动不再一顿一顿 */
      this.netAge = (this.netAge || 0) + dt;
      /* 闪避、冲刺很快、说停就停：猜满 0.12 秒会冲过头，下一份快照到了又拽回来，看着闪一下。所以快的时候只猜一小段（最多 0.045 秒） */
      const quick = this.st === "dodge" || this.st === "chase" || Math.abs(this.nvx || 0) > 520 || Math.abs(this.nvz || 0) > 400;
      const ahead = Math.min(this.netAge, quick ? 0.045 : 0.12), W0 = this.world && this.world.width ? this.world.width - 20 : 1e9;
      const px = Math.max(20, Math.min(W0, this.tx + (this.nvx || 0) * ahead)); let py = this.ground ? this.ty : this.ty + (this.nvy || 0) * ahead;
      if (this.belt && this.tz0 != null) { /* 2.5D：前后也往前猜（地面高度跟着 z 走）。跟左右一样慢慢靠过去：以前新快照一到就直接跳到新位置，前后闪避时影子和人会上下闪 */
        const nz = Math.max(0, Math.min(this.belt.D, this.tz0 + (this.nvz || 0) * ahead)), g0 = this.world.ground, at = (z) => this.belt.base.ground + z - this.belt.D / 2;
        const z0 = this.z, hop = Math.abs(nz - this.z) > 120; this.z += (nz - this.z) * (hop ? 1 : Math.min(1, dt * 18)); this.world.ground = at(this.z);
        if (dt > 0) { const mz = hop ? 0 : this.z - z0; this.vz = hop ? 0 : clamp((this.vz || 0) + (mz / dt - (this.vz || 0)) * Math.min(1, dt * 12), -900, 900); if (this.st === "run") this.zWalk = (this.zWalk || 0) + Math.abs(mz); } /* 往里往外走多快：照挪了多少估，皮肤的步子才知道在走（只给画面用） */
        this.y += this.world.ground - g0; py += this.world.ground - at(this.tz0);
      }
      const k = Math.min(1, dt * 18), ox = this.x, oy = this.y, back = px - this.x;
      /* 刚冲完，画面比真的位置多跑出去一点：慢慢靠回去，不一下拽回来。差得远的（传送、换回合）照旧马上过去 */
      if (quick) this.quickT = 0.3; else this.quickT = Math.max(0, (this.quickT || 0) - dt);
      const drag = this.quickT > 0 && Math.abs(back) < 90 && back * (this.netDir || 0) < 0; if (quick && this.nvx) this.netDir = Math.sign(this.nvx);
      this.x += back * (drag ? Math.min(1, dt * 7) : k); this.y += (py - this.y) * k;
      if (!this.char.tide && dt > 0) { // 联机对手 / 回放：快照里没有速度，按位置变化估一个，手绘皮肤的跑步快慢、跳跃姿势才对（2026-12-12）
        const mx = this.x - ox, my = this.y - oy, far = Math.abs(mx) > 40 || Math.abs(my) > 40; // 换回合、传送这种瞬移不算速度
        const kv = Math.min(1, dt * 12);
        this.vx = far ? 0 : clamp(this.vx + (mx / dt - this.vx) * kv, -1500, 1500);
        this.vy = far || this.ground ? 0 : clamp(this.vy + (my / dt - this.vy) * kv, -1600, 1600);
      }
      for (const w of this.waves) { const sp = w.coin ? 900 : w.orb ? (w.cane ? 760 : 860) : w.arrow ? 950 : 900; w.x += (w.dx ?? w.dir) * sp * dt; w.y += (w.dy || 0) * sp * dt; }
      return;
    }
    this.tickDot(dt);
    this.inv -= dt; this.hReady = Math.max(0, (this.hReady || 0) - dt); this.dodgeCd -= dt; this.perfectWin -= dt; this.dropT -= dt; this.armorT = (this.armorT || 0) - dt; this.oathLockT = Math.max(0, (this.oathLockT || 0) - dt); this.buffT = (this.buffT || 0) - dt; this.sealT = Math.max(0, (this.sealT || 0) - dt);
    this.subCd = Math.max(0, (this.subCd || 0) - dt); this.hitT = Math.max(0, (this.hitT || 0) - dt);
    this.spellCd = Math.max(0, this.spellCd - dt); this.shieldT = Math.max(0, this.shieldT - dt); this.drT = Math.max(0, this.drT - dt); tickShield(this, dt); this.ccImm = Math.max(0, this.ccImm - dt); this.grudgeT = Math.max(0, (this.grudgeT || 0) - dt); this.bsCd = Math.max(0, (this.bsCd || 0) - dt); this.kbCd = Math.max(0, (this.kbCd || 0) - dt); this.burrowCd = Math.max(0, (this.burrowCd || 0) - dt); this.decisiveT = Math.max(0, (this.decisiveT || 0) - dt);
    for (const w of this.walls) w.t -= dt; this.walls = this.walls.filter((w) => w.t > 0);
    this.stealT = Math.max(0, (this.stealT || 0) - dt); this.weakT = Math.max(0, (this.weakT || 0) - dt); this.rageT = Math.max(0, (this.rageT || 0) - dt); this.tideHitCd = Math.max(0, (this.tideHitCd || 0) - dt);
    if (this.char.analyze) this.analyzeTick(dt, targets);
    if (this.char.guard || this.wallT > 0 || this.ramPending > 0) guardTick(this, dt);
    if (this.char.lance) lanceTick(this, dt); /* 贝克：城还在还剩几秒 */
    if (this.char.notch) notchTick(this, dt); /* 霍纳：旗、站出来还剩几秒 */
    if (this.char.wrath) wrathTick(this, dt); /* 岩谷：多久没出手 */
    mendTick(this, dt); /* 普利斯：缝补冷却、百衲衣、留在里面 */
    scribeTick(this, dt); /* 梅墨：落笔、重写还剩几秒 */
    if (this.belt) this.beltMove(dt);
    if (this.empT > 0) this.empT -= dt; if (this.empCd > 0) this.empCd -= dt; /* 强化冷却 3 秒 */ // 岩心的强化：2 秒没用掉就没了
    if (this.constT > 0) { this.constT -= dt; this._ctxT = (this._ctxT || 0) - dt; if (this.constT <= 0) { this.constT = 0; if (!this.remote) { this.gainBarrier(this.char.stone ? this.char.stone.shield : this.constShield || 0); this.fx.text(this.x, this.y - 120, "恒定结束 · 护盾", "#e9f2ff"); } } }
    if (this.char.stone && this.constT > 0) { this.stoneB = 100; this.stoneIdle = 3; } // 恒定期间被动条一直满，结束后 3 秒才开始掉（2026-12-12）
    if (this.char.stone) { this.stoneIdle = (this.stoneIdle || 0) - dt; if (this.stoneIdle <= 0 && this.stoneB > 0) this.stoneB = Math.max(0, this.stoneB - 12 * dt); }
    const held = this.constT > 0 ? 0 : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0); /* 恒定中不能移动 */
    this.input.stepT = (this.input.stepT || 0) - dt;
    const moving = held || (this.input.stepT > 0 && !(this.constT > 0) ? this.input.stepDir : 0);
    this.windSlowFrom(targets);
    if (this.char.wind) this.windTick(dt, moving);
    const spd = this.spdV * (held ? (this.input.walk ?? 1) : 1) * (this.wallT > 0 ? GUARD_WALL_MOVE : 1); /* 盾墙期间慢一点 */
    if (this.beatTap && !this.remote && beatDue(this)) this.attack(); /* 塞连斯、岩心：点早了的那一下，到点就出 */
    if (this.char.style === "ranged" && this.heavyHeld && !this.bot && !this.remote && (this.st === "idle" || this.st === "run" || this.st === "jump")) { if (this.char.purse) { if (this.pouch.n <= 1) purseHeavy(this); else this.attack(); } else if (this.char.joy) { if (!(this.joy && this.joy.hold > 0)) this.attack(); } else if (this.bsCd > 0) this.attack(); else this.start("heavy"); } // 西蒙按住重击：跳步射击 5 秒一次，冷却中一直普通射箭（中途跳了也接着射）
    if (this.heavyGap > 0) { // 塞连斯三连砍之间的空档
      this.heavyGap -= dt;
      if (this.heavyGap <= 0) { this.heavyGap = 0; if (this.heavyHeld && this.ground && (this.st === "idle" || this.st === "run")) this.start("heavy"); }
      else if (!(this.st === "idle" || this.st === "run")) this.heavyGap = 0; // 空档里自己跳了 / 闪了 / 挨打了：这一轮就断了
    }
    if (this.st === "idle" || this.st === "run" || this.st === "jump") {
      if (moving) { this.vx = moving * spd; if (!this.belt && !(this.wallT > 0)) this.face = moving; if (this.ground) this.st = "run"; } /* 盾墙期间往后走不转身 */
      else { this.vx = this.ground ? 0 : this.vx * 0.9; if (this.ground) this.st = this.belt && this._zd ? "run" : "idle"; } /* 忍斗光往里、往外走也是在走（2027-01-01，以前又改回站着，人是滑过去的） */
    } else if (this.st === "attack") {
      let M = this.M || this.mv(this.move);
      if (this.move === "dash") this.vx *= Math.pow(0.08, dt);
      else if (M.rush && rushStep(this, M, dt, targets.filter((f) => !f.ko && this.zOk(f) && Math.abs(f.y - this.y - this.dzY(f)) < 90))) { /* 未结突刺：正在往前冲 */ }
      else if (M.ram) this.vx *= Math.pow(0.25, dt); // 盾墙冲撞：往前滑
      else if (this.move === "counter") this.vx *= Math.pow(0.002, dt);
      else if (M.backstep) this.vx *= Math.pow(0.12, dt); // 后跳：顺着惯性往后滑
      else if (this.swift) { if (moving) { this.vx = moving * spd * (M.shoot ? 0.55 : this.char.wind ? 1 : 0.85); if (!this.belt && !this.faceLock) this.face = moving; } else this.vx *= Math.pow(0.002, dt); } // 忍斗：边退边打，刀还是往前
      else { this.vx *= Math.pow(0.0005, dt); if (moving && this.t > M.t * 0.75 && !this.faceLock) this.face = moving; }
      let active = this.t >= M.a0 && this.t <= M.a1;
      if (M.multi) {
        const i = M.hits.findIndex((h0) => this.t >= h0 && this.t <= h0 + M.win);
        active = i >= 0;
        if (i >= 0 && i !== this.hitIdx) { this.hitIdx = i; this.hitSet = new Set(this.move === "dash" ? this.dashSkip : null); /* 闪过去已经自动挨过一刀的人，分段的闪攻（未结）不再打 */ if (!M.noLunge) this.slashed = false; if (this.ground && !M.noLunge && !M.twin) this.vx = this.face * 120;
          if (M.twin) this.enDone = false; /* 尘洛：两下各攒各的能量 */
          if (i === M.slam) { this.fx.shake = Math.max(this.fx.shake || 0, 10); sfx.from(this).land(true); } }
      }
      if (M.shoot && !this.shot && this.t >= M.a0) { this.shot = true; this.fireArrow(M); } // 西蒙：到点放箭
      if (this.move === "heavy" && this.char.autoWave && !this.shot && this.t >= M.a0) { // 乐尼：重击同时放出一道带控制的新月斩（和这一刀共用命中名单，近身不会吃两次）
        this.shot = true; const d = this.belt ? this.face : this.face;
        this.waves.push({ x: this.x + d * 30, y: this.y - 50, dx: d, dy: 0, dir: d, dist: 0, hit: this.hitSet, ctl: true, z: this.belt ? this.z : null }); this.fx.shake = Math.max(this.fx.shake, 6);
      }
      if (active && M.dmgs) M = segOf(M, this.hitIdx); /* 塞连斯：这一下多疼、砸多远 */
      if (active && !M.shoot && !M.cmd) {
        const back = M.both ? M.bx || M.rx : this.swift ? 30 : 40; /* both：前后一起打（霍纳的横扫、站出来） */ /* 身后的判定：自己身体也算（2026-12-19，以前灵动只有 10，两个人叠在一起、对面稍微靠后就打不到）；塞连斯的剑能扫到自己身后一小段 */
        const pass = this.passing && this.move === "l3"; // 藤希穿身而过的第三下：身前身后都算
        const x0 = pass ? this.x - 50 : this.face > 0 ? this.x - back : this.x - M.rx, x1 = pass ? this.x + 50 : this.face > 0 ? this.x + M.rx : this.x + back;
        const y0 = this.y - M.ry - 10, y1 = this.y + (this.move === "air" ? 24 : 4);
        if (!this.slashed && M.judge) { M.fix = this.mv("judge").fix; judgeSwing(this); } if (!this.slashed && this.char.notch) notchSwing(this, M); if (!this.slashed && this.char.purse) purseSwing(this, M); if (!this.slashed && this.char.lean && (M.lamp || M.stab || M.turn)) { this.slashed = true; leanSwing(this, M); } if (M.call) this.slashed = true; /* 霍纳：旗插进地里、扫出去、站出来 */ /* 岩谷·止戈：挥出去的那一刻，按放之前的怒气算伤害，然后怒气回满 5 秒 */
        if (!this.slashed) { this.slashed = true; if (!this.remote) sfx.from(this).swing(this.move === "heavy", this.char.id); if (!ownSlash(this.char, skinOf(this.char))) this.fx.slash(this.x, this.y - M.ry * 0.55, this.face, this.move === "heavy" ? "#ffe08a" : this.C.glow); } /* 以前谁出招都是同一道半圆弧光；现在刀光跟着各自的武器走，画在人身上（strikes.js） */
        for (const f of targets) {
          if (f.ko || M.call || this.hitSet.has(f)) continue; /* call：洛因收账，只是一伸手 */
          const b = f.hurtbox();
          const tank = this.belt && !this.swift, dzy = tank ? this.dzY(f) : 0; // 忍斗：坦克的普攻、重击前后判定加宽一倍（48→96），不再被前后高度差卡住（2026-12-14）
          if (b.x1 > x0 && b.x0 < x1 && b.y1 - dzy > y0 && b.y0 - dzy < y1 && this.zOk(f, tank ? TANK_Z : 48)) {
            this.hitSet.add(f); if (this.segHits) this.segHits.add(M.multi ? this.hitIdx : 0);
            let info = { dmg: M.fix != null ? M.fix : Math.round(this.atkV * M.dmg * 2), kb: M.kb, up: M.up, dir: M.both ? Math.sign(f.x - this.x) || this.face : this.face, heavy: this.move === "heavy" || this.move === "l3" || !!M.ram || !!M.big || this.move === "counter", cc: M.cc !== false, seg: !!M.noLunge, ...(M.noLunge ? { sw: this.char.id + this.act } : {}), /* sw：第几刀，坦克回能量用 */ flinch: M.flinch || 0 }; /* fix：高尔德还一矛的固定伤害 */ /* flinch：灵动普攻的小控制 */
            if (M.grab) info.grab = this.char.analyze.stealT; // 尘洛拆解：对手 5 秒攻击 -30% // seg：多段普攻的一段，挨打后不给无敌帧，不然后两段打不上
            if (this.char.lance) info = lanceInfo(this, info, f, M); /* 贝克：是不是枪尖打中的 */
            if (this.char.wrath) info = wrathInfo(this, info, M); /* 岩谷：这一刀是不是真伤 */
            else if (this.copyTrueT > 0 && /^(l[1-3]|air|dash)$/.test(this.move)) info.trueDmg = true; /* 尘洛复刻了止戈：几秒真伤 */
            const first = !this.enDone && !f.minion;
            if (!this.enDone && !f.minion) { // 一次出招只算一次（多段也是）；打凯里的分灵手下不攒能量
              this.enDone = true; if (!M.judge && !M.stand && !M.pull) this.gainEn(this.enFor(this.move === "heavy")); /* 闲材的蜡烛在 hit() 里统一点 */
              if (this.char.king) gainHeart(this); // 凯里：普攻打中攒人心
              if (this.char.autoWave && /^(l[1-3]|air|dash)$/.test(this.move)) { // 乐尼：普攻要打中才算数，打中两下存一发新月斩
                this.lc = (this.lc || 0) + 1;
                if (this.lc >= 2) { this.lc = 0; this.hReady = 5; if (!this.remote) this.fx.text(this.x, this.y - 120, "破魔斩就绪", "#ffe08a"); }
              }
            }
            if (this.char.stone && this.empOn && !this.empHit && !(this.constT > 0)) { this.empHit = true; this.en = Math.max(this.en, Math.min(this.enMax, 100)); if (!this.remote) this.fx.text(this.x, this.y - 140, "大招刷新", "#e8d8a8", true); } // 岩心：强化普攻打中 → 大招直接好了
            const hr = this.hit(f, info); if (hr === "hit" || hr === undefined) { this.landed = true; if (first && this.char.wrath) wrathLanded(this, M); if (first && this.char.scribe) scribeLanded(this); if (first && this.char.notch) notchLanded(this); } /* 打中了（联机时对面算，返回 undefined 也当打中）：下一刀可以提前接 */
            if (M.grab) { if (f.weakNew) { f.weakNew = false; this.gainSteal(); } this.M = { ...M, t: Math.min(M.t, this.t + 0.28) }; } // 抓中了：后摇变短（联机时偷伤由对面回传）
          }
        }
      }
      const early = this.queued && this.landed && this.ground && /^l[12]$/.test(this.move) && !M.multi && !M.shoot && !this.char.tide && !this.char.beat && this.t >= M.a1 + 0.03; /* 打中了：挥完这一刀就接下一刀，不用等收招（2026-12-19 灵动型；2026-12-25 两个坦克也给，和高尔德一样）；打中后也可以跳起来取消收招 */
      if (this.t >= M.t || early) {
        if (this.move === "heavy" && M.multi && this.char.heavyShield && this.segHits && this.segHits.size >= M.hits.length) this.gainBarrier(this.char.heavyShield, 5, true); // 塞连斯：重击三下全中 → 叠一层护盾（每层各自 5 秒）
        if (this.move === "heavy" && M.multi && this.heavyHeld) this.heavyGap = HEAVY_GAP;
        this.hitIdx = -1;
        if (this.passing) { const P = this.passing; this.passing = null; if (!this.belt && !P.ko && Math.abs(P.x - this.x) > 4) this.face = Math.sign(P.x - this.x); } // 穿过去之后回头对着对手
        const next = this.swift && (!M.shoot || this.char.tide) && !this.char.chain3 ? { l1: "l2", l2: "l1" }[this.move] : { l1: "l2", l2: "l3" }[this.move]; // 西蒙：三连射 // 乐尼：第三下会被存着的重击换掉
        if (this.queued && next && this.ground) this.start(next);
        else { this.st = this.ground ? "idle" : "jump"; this.move = null; }
      }
    } else if (this.st === "block") { // 高尔德举盾
      guardBlockStep(this, dt, moving, spd);
    } else if (this.st === "dodge") {
      if (this.dodgeAtk && !this.char.noDodgeHit && this.dodgeHit) { /* 剑士、刺客：闪本身就是攻击，不用按，穿过的人必定吃 1.5 倍普攻伤害（不回血、不控） */
        for (const f of targets) {
          if (f.ko || this.dodgeHit.has(f)) continue;
          const b = f.hurtbox();
          if (b.x1 > this.x - 46 && b.x0 < this.x + 46 && b.y1 > this.y - 110 && b.y0 < this.y + 20 && this.zOk(f, 50)) {
            this.dodgeHit.add(f); if (!f.minion) this.gainEn(this.enFor(false));
            let info = { dmg: Math.round(this.atkV * MOVES.l1.dmg * 1.5 * 2), kb: 0, up: 0, dir: this.face, heavy: false, cc: false }; if (this.char.wrath) info = wrathDash(this, info); /* 岩谷：算一刀普攻 */
            this.dashAtk = true; const hr = this.hit(f, info); if (this.char.wrath && this.dodgeHit.size === 1 && !f.minion && (hr === "hit" || hr === undefined)) wrathLanded(this, {}, true); if (this.char.notch && !f.minion && (hr === "hit" || hr === undefined)) notchLanded(this, true);
            this.fx.slash(this.x, this.y - 50, this.face, this.C.glow);
          }
        }
      }
      this.vx *= Math.pow(0.02, dt); this.vy *= Math.pow(0.02, dt);
      if (this.t > 0.32) { this.vy *= 0.35; this.st = this.ground ? "idle" : "jump"; if (this.buf === "attack") { this.buf = null; this.attack(); } } /* 闪的时候按了攻：现在出 */
    } else if (this.st === "skill") {
      const q = this.quickWave; // 普攻第三刀放的新月斩：出得快、收得快
      if (this.char.bowSkill && !q) { // 西蒙：放不下的一箭（蓄力重箭 + 后坐力把自己往后推）
        if (this.t > 0.1 && !this.fired) {
          this.fired = true; const [dx0, dy0] = this.skillDir || [this.face, 0], c = this.bowCharge || 0;
          const hm = this.aimVec && Math.hypot(this.aimVec[0], this.aimVec[1]) >= 0.3 ? null : this.nearFoe(1400);
          const [dx, dy] = this.belt && hm ? this.beltAim(hm) : [dx0, dy0], dir = dx >= 0 ? 1 : -1; /* 忍斗：直接朝对手射（左右 + 前后），拖了方向就照拖的 */
          this.shotA = Math.atan2(dy, dx * this.face);
          this.waves.push({ arrow: true, big: true, pierce: true, x: this.x + dx * 30, y: this.y - 52 + dy * 30, dx, dy, dir, dist: 0, hit: new Set(), z: this.belt ? this.z + dy * 30 : null,
            spd: 1000 + 900 * c, range: W.width * 1.2, r: 66, dmg: Math.round(this.atkV * (2 + 1.5 * c)), kb: 680, up: 300, cc: true, heavy: true, noEn: true, sure: true, home: hm }); // 伤害不高，主要是把人打飞
          if (skinOf(this.char)==="king") arrowBurst(this,this.waves.at(-1),this.x,this.y-52,true); else if (this.grudgeT > 0) this.waves.at(-1).grudge = true;
          for (const f of targets) { // 射出那一下的冲击：身边的人被震开（保命）
            if (f.ko) continue; const b = f.hurtbox(), cx = (b.x0 + b.x1) / 2;
            if (Math.abs(cx - this.x) < 140 && Math.abs(b.y1 - this.dzY(f) - this.y) < 110 && this.zOk(f, 110)) this.hit(f, { dmg: Math.round(this.atkV), kb: 620, up: 260, dir: Math.sign(cx - this.x) || dir, heavy: true, cc: true });
          }
          if (!this._star) this.fx.parts.push({ ring: true, x: this.x, y: this.y - 45, life: 0.4, col: this.C.glow, R: 140 }); /* 「追星」自己画一圈星，一样大 */
          this.vx = -dir * (620 + 320 * c); if (!this.belt && this.ground) { this.vy = -240; this.ground = false; }
          this.fx.shake = 6 + 6 * c; if (!this._star) this.fx.burst(this.x + dx * 40, this.y - 52, this.C.glow, 12 + Math.round(10 * c), 260); /* 声音：watchFighter 看到大箭就放（弓弦 + 冲击） */
        }
        this.vx *= Math.pow(0.15, dt);
        if (this.t > 0.55) this.st = this.ground ? "idle" : "jump";
      } else
      if (this.t >= (q ? WAVE_M.a0 : 0.18) && !this.fired) { // 乐尼第三下：剑挥到身前的同一刻放出去
        this.fired = true; const [dx, dy] = this.skillDir || [this.face, 0];
        const wdy = this.belt ? 0 : dy; this.waves.push({ x: this.x + dx * 30, y: this.y - 50 + wdy * 30, dx: this.belt ? Math.sign(dx || this.face) : dx, dy: wdy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), noCC: q, z: this.belt ? this.z : null }); this.fx.shake = q ? 4 : 8;
      }
      if (this.t > (q ? WAVE_M.t : 0.5)) { this.st = this.ground ? "idle" : "jump"; this.quickWave = false; }
    } else if (this.st === "hover") { // 乐尼空中蓄力：停在空中
      this.vx = 0; this.vy = 0; const [hx] = this.hoverDir(); if (hx) this.face = Math.sign(hx);
      if (this.t >= HOVER_MAX) this.hoverFire();
    } else if (this.st === "aim") {
      this.vx = 0; this.vy = 0; const [dx] = this.aimDir(); if (dx) this.face = Math.sign(dx);
      if (this.t > (this.char.bowSkill ? 1.0 : 1.5) && !this.aimHold) this.releaseSkill(); // 西蒙：蓄满 1 秒自动射
    } else if (this.st === "land") {
      this.vx = 0;
      if (this.swift && this.buf) { const b = this.buf; this.buf = null; this.st = "idle"; this[b](); } // 执行下砸途中按的键
      else if (this.t > (this.swift ? 0.1 : 0.4)) this.st = "idle"; // 落地后摇：灵动型 0.1 秒，重剑 0.4 秒
    } else if (this.st === "plunge") {
      this.vy = Math.max(this.vy, 1500);
    } else if (this.st === "burrow") { // 闲材遁地：无敌、在地下跑得快（摸过去）、慢慢回血，最多 BURROW_MAX 秒
      this.inv = Math.max(this.inv, 0.1);
      if (this.sinkHit && this.t > 0.02 && this.t < 0.18) for (const f of targets) { // 钻下去那一下也刮一刀（点一根蜡烛）
        if (f.ko || this.sinkHit.has(f)) continue; const b = f.hurtbox();
        if (Math.abs((b.x0 + b.x1) / 2 - this.x) < 72 && b.y1 > this.y - 110 && b.y0 < this.y + 4 && this.zOk(f, 50)) {
          this.sinkHit.add(f); if (!f.minion) this.gainEn(this.enFor(false));
          this.hit(f, { dmg: Math.round(this.atkV * MOVES.l1.dmg * 2), kb: 60, up: 0, dir: Math.sign(f.x - this.x) || this.face, heavy: false, cc: false });
        }
      }
      if (this.t > 0.18) { this.vx = moving * spd * BURROW_SPD; if (moving && !this.belt) this.face = moving; this.hp = Math.min(this.max, this.hp + this.max * 0.1 * dt);
        if (Math.random() < 0.3) this.fx.parts.push({ x: this.x + rand(-16, 16), y: this.y - 2, vx: rand(-40, 40), vy: -rand(40, 120), life: 0.35, col: soilOf(this), r: 3 }); }
      else this.vx = 0;
      if (this.t > BURROW_MAX) this.emerge();
    } else if (this.st === "emerge") { // 钻出来：顶飞身边的人
      this.vx *= Math.pow(0.05, dt);
      if (this.t > 0.06 && this.t < 0.2) for (const f of targets) {
        if (f.ko || this.hitSet.has(f)) continue; const b = f.hurtbox();
        if (Math.abs((b.x0 + b.x1) / 2 - this.x) < 85 && b.y1 > this.y - 120 && b.y0 < this.y + 4 && this.zOk(f, 60)) {
          this.hitSet.add(f); if (!f.minion) this.gainEn(this.enFor(true));
          this.hit(f, { dmg: Math.round(this.atkV * 1.6 * 2), kb: 120, up: 420, dir: Math.sign(f.x - this.x) || this.face, heavy: true, cc: true });
        }
      }
      if (this.t > 0.32) this.st = "idle";
    } else if (this.st === "stun") { // 怒·崩的眩晕：动不了
      this.vx *= Math.pow(0.02, dt);
      if (this.t > this.stunT) { this.st = this.ground ? "idle" : "jump"; this.stunT = 0; }
    } else if (this.st === "chase") { // 藤希追云
      this.updateChase(dt, targets);
    } else if (this.st === "hurt") {
      if (this.carryT > 0) { // 被追云顶着一起跑，顶到场边就撞墙
        this.carryT -= dt; this.vx = this.carryV;
        if (this.carryV > 0 ? this.x >= W.width - 21 : this.x <= 21) this.wallSlam();
      } else this.vx *= Math.pow(0.1, dt);
      if (this.t > (this.hurtDur || 0.38) && (this.ground || this.hurtDur < 0.38) && !(this.carryT > 0)) this.st = this.ground ? "idle" : "jump";
    } else if (this.st === "ko") {
      this.vx *= Math.pow(0.05, dt);
    }
    // 忍斗（平面模式）：永远面朝对手，往后走也是倒退着走，方便边退边打
    if (this.belt && this.st !== "ko" && this.st !== "aim" && this.st !== "skill" && this.st !== "attack" && this.st !== "chase" && this.st !== "block") { /* 举盾也不转身：绕到背后就能打 */ // 出招中不转身：对手闪到身后就是躲开了
      const T = targets.find((f) => !f.ko);
      if (T && Math.abs(T.x - this.x) > 4) this.face = Math.sign(T.x - this.x);
    }
    // 技能波
    for (const w of this.waves) {
      const sp = w.spd || 900, bA = w.arrow && w.z != null && this.belt; // bA：忍斗的箭，在地面这一层飞（dy 同时是前后方向，屏幕上往上 = 往里）
      if (bA) {
        if (w.home && !w.home.ko) { // 追踪：转向对手（转得再快也有上限，不会绕着原地打转）
          const b = w.home.hurtbox(), a = Math.atan2(w.dy, w.dx), ta = Math.atan2((w.home.z ?? w.z) - w.z, (b.x0 + b.x1) / 2 - w.x);
          let d = ta - a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; const na = a + clamp(d, -(w.sure ? 22 : 12) * dt, (w.sure ? 22 : 12) * dt);
          w.dx = Math.cos(na); w.dy = Math.sin(na); w.dir = w.dx >= 0 ? 1 : -1;
        }
      } else if (w.home && !w.home.ko) { // 追踪箭：一直转向目标，必定命中（还在射程内的话）
        const b = w.home.hurtbox(), tx = (b.x0 + b.x1) / 2 - w.x, ty = this.belt ? 0 : (b.y0 + b.y1) / 2 - w.y, l = Math.hypot(tx, ty) || 1, k = Math.min(1, dt * 14);
        w.dx += (tx / l - w.dx) * k; w.dy += (ty / l - w.dy) * k; const m = Math.hypot(w.dx, w.dy) || 1; w.dx /= m; w.dy /= m; w.dir = w.dx >= 0 ? 1 : -1;
        if (this.belt && w.z != null && w.home.z != null) { const dz = clamp(w.home.z - w.z, -520 * dt, 520 * dt); w.z += dz; w.y += dz; } // 忍斗：箭也会往里 / 往外追过去
      } else if (w.g) w.dy += (w.g / sp) * dt; // 自己瞄的箭往下掉
      if ((w.g || (w.orb && !bA)) && !w.home && w.y >= (w.gy ?? W.ground) - 2) { w.dist = 1e9; this.fx.burst(w.x, w.y, "#d9c9a3", 4, 80); continue; } // 掉到地上就没了
      w.x += w.dx * sp * dt; w.y += w.dy * sp * dt; w.dist += sp * dt;
      if (bA) { w.z += w.dy * sp * dt; if (w.z < -30 || w.z > this.belt.D + 30) { w.dist = 1e9; this.fx.burst(w.x, w.y, "#d9c9a3", 4, 80); continue; } } // 忍斗：飞出场地前后边就没了
      for (const T of targets) for (const wl of T.walls || []) { // 撞上对手的思·构墙就碎掉
        if (Math.abs(w.x - wl.x) < 30 && w.y > wl.y - wl.h - 30 && (w.z == null || wl.z == null || Math.abs(w.z - wl.z) <= 40)) { w.dist = 1e9; this.fx.burst(w.x, w.y, "#9fe7ff", 12, 200); }
      }
      if (w.dist >= 1e9) continue;
      for (const f of targets) {
        if (f.ko || w.hit.has(f)) continue;
        const b = f.hurtbox();
        if (Math.hypot((b.x0 + b.x1) / 2 - w.x, (b.y0 + b.y1) / 2 - (w.z != null && f.belt ? f.z - w.z : 0) - w.y) < (w.r || 80) && (w.z == null || !f.belt || Math.abs(f.z - w.z) <= 55)) {
          w.hit.add(f);
          if (w.arrow) { // 西蒙的箭：普通箭打中一个就没了，大招的重箭贯穿
            if (skinOf(this.char)==="king") arrowBurst(this,w,(b.x0+b.x1)/2,(b.y0+b.y1)/2);
            if (w.orb && skinOf(this.char) === "winter") joyPop(this, (b.x0 + b.x1) / 2, w.y, w.heavy ? 1.4 : 1);
            if (!w.noEn && !f.minion) this.gainEn(this.enFor(w.heavyEn));
            if (w.bsKb && this.kbCd > 0) this.hit(f, { dmg: w.dmg, kb: 0, up: 0, dir: w.dir, heavy: false, hv: w.heavyEn ? 1 : 0, cc: false }); // 跳步射击的击退 5 秒一次，冷却中只打伤害
            else { if (w.bsKb) this.kbCd = BS_KB_CD; this.hit(f, { dmg: w.dmg, kb: w.kb, up: w.up, dir: w.dir, heavy: w.heavy, hv: w.heavyEn ? 1 : 0, cc: w.cc, sure: w.sure, seg: w.seg }); }
            if (!w.pierce && !(w.orb && joyHop(this, w, f, targets))) w.dist = 1e9; continue; /* 喜灵的光球会弹到旁边的人身上 */
          }
          if (w.blade) { this.hit(f, { dmg: Math.round(this.atkV * 2.5), kb: 140, up: 120, dir: w.dir, heavy: false, spell: true }); w.dist = 1e9; continue; } // 恐·备的飞刃：打中一个就没了
          if ((w.noCC || w.ctl) && !f.minion) this.gainEn(this.enFor(!!w.ctl)); // 普攻第三刀 / 重击放的新月斩打中也攒能量（大招的不攒）
          if (w.ctl) { this.hit(f, { dmg: Math.round(this.atkV * (this.char.waveMul || 4)), kb: 380, up: 280, dir: w.dir, heavy: true, hv: 1, cc: true }); continue; } // 重击的新月斩：有控制
          this.hit(f, w.noCC ? { dmg: Math.round(this.atkV * (this.char.waveMul || 4)), kb: 0, up: 0, dir: w.dir, heavy: true, hv: 0, cc: false } // 第三刀的新月斩：倍率看 char.waveMul
                             : { dmg: Math.round(this.atkV * 4), kb: 380, up: 280, dir: w.dir, heavy: true, hv: 1 });
        }
      }
    }
    if (this.pouch) purseLand(this); /* 洛因：飞完的铜钱掉到地上 */
    this.waves = this.waves.filter((w) => w.dist < (w.blade ? 700 : w.arrow ? w.range : W.width * 1.2));
    // 物理 + 平台
    if (this.ground && this.y < W.ground - 1 && (!this.onPlat(this.y) || this.dropT > 0)) this.ground = false;
    if (!this.ground && this.st !== "dodge" && this.st !== "aim" && this.st !== "plunge" && this.st !== "hover") this.vy += 1500 * dt;
    this._targets = targets;
    if (this.st === "dodge") {
      this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = 0.035; if (!["anim", "tideIllustrated", "illustrated", "king", "sourceKing", "forestChild", "hare", "aurora", "winter", "deer", "lamb", "harvest", "ram", "firework", "parade", "wick", "bloom", "thief", "koi", "star", "lava", "shadow", "voyage", "yuanxiao", "peddler", "kite", "feitie", "box"].includes(skinOf(this.char))) /* 逐帧皮肤不留代码小人残影 */ this.fx.parts.push({ ghost: true, x: this.x, y: this.y, vx: 0, vy: 0, face: this.face, pose: this.dashPose, life: 0.2, col: this.C.glow }); }
      if (Math.random() < 0.8 && !this._sled) this.fx.parts.push({ x: this.x + rand(-8, 8), y: this.y - rand(10, 70), vx: -this.vx * 0.2, vy: -this.vy * 0.2, life: 0.22, col: glowOf(this, this.C.glow), r: 3 });
    }
    const px = this.x;
    lungeStep(this, dt); // 自动出刀的小冲步
    this.x = clamp(this.x + this.vx * dt, 20, W.width - 20);
    // 实心障碍物（箱子、台阶、矮墙）：脚比它顶面低时，从侧面挡住
    for (const s of W.solids || []) {
      const top = W.ground - s.h;
      if (this.y > top + 2 && this.x > s.x - 14 && this.x < s.x + s.w + 14) {
        if (this.ground && this.y - top <= 32 && s.kind !== "fence") { this.y = top; continue; } // 台阶：不高于 32 的直接走上去
        this.x = px <= s.x + s.w / 2 ? s.x - 14 : s.x + s.w + 14; this.vx = 0;
      }
    }
    for (const T of targets) for (const wl of T.walls || []) { // 对手的思·构墙：从侧面挡住（跳得过去）
      if (this.belt && Math.abs((this.z || 0) - (wl.z || 0)) > 40) continue;
      const top = W.ground - wl.h, hw = wl.w / 2 + 14;
      if (this.y > top + 2 && this.x > wl.x - hw && this.x < wl.x + hw) { this.x = px <= wl.x ? wl.x - hw : wl.x + hw; this.vx = 0; }
    }
    const py = this.y; this.y += this.vy * dt;
    const ceiling = this.char.tide ? 58 : 104;
    if (this.y < ceiling) { this.y = ceiling; if (this.vy < 0) this.vy = 0; } // 天花板
    if (this.vy >= 0 && this.dropT <= 0) {
      for (const pl of W.solids ? W.plats.concat(W.solids) : W.plats) {
        const top = W.ground - pl.h;
        if (py <= top + 1 && this.y >= top && this.x > pl.x - 6 && this.x < pl.x + pl.w + 6) { this.land(top); break; }
      }
    }
    if (this.y >= W.ground) this.land(W.ground);
  }
  land(y) {
    this.y = y; this.vy = 0;
    if (!this.ground) {
      if (this.char.tide && this.tideGate>=2) this.tideGate=this.tideGate===3 ? 0 : 1;
      if (this.char.tide && ["jump","plunge","dodge"].includes(this.st)) {
        const strike = this.st === "plunge";
        this.tideLand = { at: this.anim, strike };
        if (!this._koi) this.fx.parts.push({ring:true,tide:true,x:this.x+(strike?35*this.face:0),y,life:0.38,col:"#8bf4df",R:strike?126:49});
      }
      this.jumps = 0; this.airDash = false; this.airLeap = false; if (this.st === "jump") this.st = "idle";
      if (this.st === "plunge") { // 下砸落地：全角色统一伤害
        this.st = "land"; this.t = 0; this.vx = 0; this.fx.shake = 9; this.fx.burst(this.x, y, this._aur ? "#d9f3ff" : this._wick ? "#ffb347" : this._bloom ? "#ff9fae" : this._lava ? "#ff9a2e" : this._kite ? "#ffd58a" : this._box ? "#ff9a3c" : this._shadow ? "#ffc860" : this._voyage ? "#9fe4ff" : this._pd ? "#ffd27a" : this._yx ? "#ffc24a" : this._thief ? "#e2b2ff" : this.char.tide ? this.C.glow : "#ffe08a", 22, 300); // 落地后摇 0.4 秒
        for (const f of this._targets || []) {
          if (f.ko) continue;
          if (f.char?.tide) {
            if (f.remote) this.onTidePlunge?.(this.x,y,this.z || 0);
            else f.clearTidePools(this.x,y,this.z || 0);
          }
          const b = f.hurtbox();
          if (Math.abs((b.x0 + b.x1) / 2 - this.x) < 120 && Math.abs(b.y1 - y) < 90)
            this.hit(f, { dmg: PLUNGE_DAMAGE, kb: 320, up: 300, dir: Math.sign((b.x0 + b.x1) / 2 - this.x) || 1, heavy: true });
        }
      }
    }
    this.ground = true;
  }
  onPlat(y) { return this.world.plats.some((pl) => Math.abs(this.world.ground - pl.h - y) < 2 && this.x > pl.x - 6 && this.x < pl.x + pl.w + 6) || this.onSolid(y); }
  onSolid(y) { return (this.world.solids || []).some((s) => Math.abs(this.world.ground - s.h - y) < 2 && this.x > s.x - 6 && this.x < s.x + s.w + 6); }

  // 出招前摇：给人机判断要不要闪
  threatening(range = 130, other) {
    if (this.st === "skill") return true;
    if (this.st === "chase") return this.t < (this.chaseT || 0.3) && Math.abs(this.x - other.x) < range + 220 && Math.sign(other.x - this.x) === (Math.sign(this.chaseVx) || this.face); // 藤希追云冲过来
    if (this.st !== "attack") return false;
    const M = this.M || this.mv(this.move);
    return this.t < M.a1 && Math.abs(this.x - other.x) < range && Math.sign(other.x - this.x) === this.face;
  }

  // ---------- 联机 ----------
  snap() {
    return { c: this.char.id, x: Math.round(this.x), y: Math.round(this.y), v: [Math.round(this.vx || 0), Math.round(this.vy || 0), Math.round(this.vz || 0)], f: this.face, st: this.st, /* v：速度，对面拿来往前预测（2026-12-17） */ m: this.move, t: +this.t.toFixed(2),
      tideV2: this.char.tide ? [
        this.jumps,this.vx,this.vy,this.tideDash || 0,
        this.tideLand ? [this.anim-this.tideLand.at,this.tideLand.strike] : null,
        this.tidePools.map(p => [p.x,p.y-this.y,p.z,p.life]),
        this.tideShots.map(q => [q.x,q.y-this.y,q.ox,q.oy-this.y,q.t,q.duration,q.heavy,q.dir]),
        this.tideShift,
        this.tideFlow ? [this.tideFlow.x,this.tideFlow.y-this.y,this.tideFlow.dir,this.tideFlow.t,this.tideFlow.depth] : null,
        this.tideLine ? [this.tideLine.from.x,this.tideLine.from.y-this.y,this.tideLine.to.x,this.tideLine.to.y-this.y,this.tideLine.life] : null,
        this.tideCastFace,
      ] : null,
      wd: this.char.wind ? [Math.round(this.wind || 0), +(this.rideT || 0).toFixed(1), this.windTrail.map((p) => [Math.round(p.x), Math.round(p.y), Math.round(p.z), +p.life.toFixed(2)]), this.st === "chase" ? +(this.chaseT || 0).toFixed(2) : 0] : null, ws: this.windSlow ? 1 : 0, wk: this.weakT > 0 ? +this.weakT.toFixed(1) : 0, // 藤希：风势、乘风剩余、风痕、追云时长；踩在风痕上
      an: this.char.analyze ? [+(this.sightCd || 0).toFixed(1), +(this.stealT || 0).toFixed(1), this.copyT > 0 ? this.copyName || "" : "", +(this.copyT || 0).toFixed(1), +(this.copyBuffT || 0).toFixed(1), +(this.trailSlow || 0).toFixed(2), this.windTrail.map((p) => [Math.round(p.x), Math.round(p.y), Math.round(p.z), +p.life.toFixed(2)])] : null, /* 尘洛：看透冷却、偷伤、复刻中的大招、复刻强化、风痕 */
      db: this.st === "dodge" && this.dodgeBack ? 1 : 0,
      dv: this.st === "dodge" ? this.dodgeVertical || 0 : 0,
      emp: this.char.stone ? (this.empT > 0 ? 1 : this.st === "attack" && this.empOn ? 2 : 0) : 0,
      ...(this.char.analyze && this.copyVisual && this.anim-this.copyVisual.at<1.4
        ? {cv:[this.copyVisual.kind, +(this.anim-this.copyVisual.at).toFixed(3)]} : {}),
      ua: this.ultAt != null && this.anim - this.ultAt <= 2.1 ? +(this.anim - this.ultAt).toFixed(3) : null,
      gd: this.ground ? 1 : 0, hp: this.hp, mx: this.max, en: Math.round(this.en), inv: this.inv > 0 ? 1 : 0, ar: this.armorT > 0 ? +this.armorT.toFixed(1) : 0, hr: this.hReady > 0 ? +this.hReady.toFixed(1) : 0, bn: this.burnT > 0 ? 1 : 0, ct: this.constT > 0 ? +this.constT.toFixed(1) : 0, sb: Math.round(this.stoneB || 0), lc: this.lc || 0, sl: this.sealT > 0 ? +this.sealT.toFixed(1) : 0, sc: this.subCd > 0 ? +this.subCd.toFixed(1) : 0, w: this.waves.map((w) => [Math.round(w.x), Math.round(w.y), +w.dx.toFixed(2), +w.dy.toFixed(2), w.blade ? 1 : w.big ? 3 : w.coin ? (w.heavy ? 8 : w.kind === 1 ? 9 : 7) : w.orb ? orbKind(w) : w.arrow ? 2 : 0, w.bsKb ? 1 : 0, w.grudge ? 1 : 0]),
      ...(this.grudgeT>0 ? {gr:+this.grudgeT.toFixed(3)} : {}),
      ...(this.arrowFx.length ? {afx:this.arrowFx.map(e=>[Math.round(e.x),Math.round(e.y),e.k,+e.angle.toFixed(2),e.launch?1:0,+(this.anim-e.at).toFixed(2)])}:{}),
      sp: this.spell || null, z: this.belt ? Math.round(this.z) : null, rc: this.records || 0, tm: this.teamIds || null, ti: this.teamIdx ?? null, mn: snapMinions(this), gu: snapGuard(this), wr: snapWrath(this), nt: snapNotch(this), ...(this.char.lance ? { lan: snapLance(this) } : {}), lu: snapPurse(this), ln: snapLean(this), pg: snapScribe(this), md: snapMend(this), jy: snapJoy(this), bar: this.barrier > 0 ? Math.round(this.barrier) : 0, ly: layerCount(this), scd: +this.spellCd.toFixed(1), sh: this.shieldT > 0 ? 1 : 0, dr: this.drT > 0 ? +this.drT.toFixed(1) : 0, wl: this.walls.map((w) => [Math.round(w.x), Math.round(w.y), +w.t.toFixed(2), Math.round(w.z || 0)]) };
  }
  load(s) {
    const lastTideShift = this.tideShift, jumped = this.st == null; /* jumped：回放拖进度条，位置直接过去 */
    this.tx = s.x; this.ty = s.y; this.face = s.f; this.netT = s.t;
    this.nvx = s.v ? s.v[0] || 0 : 0; this.nvy = s.v ? s.v[1] || 0 : 0; this.nvz = s.v ? s.v[2] || 0 : 0; this.netAge = 0; /* 联机预测：这份快照收到多久了 + 当时的速度 */ /* netT：对面这个动作做了多久（声音用来分出连着的几刀） */
    if (this.char.analyze) this.copyVisual = s.cv ? {kind:s.cv[0],at:this.anim-s.cv[1]} : null;
    this.ultAt = s.ua == null ? null : this.anim - s.ua;
    this.dodgeBack = !!s.db;
    this.dodgeVertical = s.dv || 0;
    this.illustratedEmpower = s.emp || 0;
    if (s.gd != null) this.ground = !!s.gd;
    const st = this.belt && s.st === "idle" && s.gd && Math.abs(this.nvz) > 12 ? "run" : s.st; /* 2027-01-01 以前的录像、没刷新网页的对手：往里往外走时发来的是站着 */
    if (st !== this.st || s.m !== this.move) { this.st = st; this.move = s.m; this.t = s.t; }
    if (this.char.tide) {
      const [jumps=0,vx=0,vy=0,dash=0,land,pools=[],shots=[],shift=0,flow,line,castFace] = s.tideV2 || [];
      this.jumps=jumps; this.vx=vx; this.vy=vy; this.tideDash=dash; this.t=s.t;
      this.tideLand = land ? {at:this.anim-land[0],strike:land[1]} : null;
      this.tidePools = pools.map(([x,y,z,life]) => ({x,y:s.y+y,z,life}));
      this.tideShots = shots.map(([x,y,ox,oy,t,duration,heavy,dir]) => ({x,y:s.y+y,ox,oy:s.y+oy,t,duration,heavy,dir}));
      const poolShot=this.tideShots.find(q=>q.heavy);
      if(poolShot)this.poolVisual={at:this.anim-poolShot.t,dir:poolShot.dir};
      this.tideShift=shift;this.tideCastFace=castFace ?? null;
      this.tideLine=line ? {from:{x:line[0],y:s.y+line[1]},to:{x:line[2],y:s.y+line[3]},life:line[4]} : null;
      this.tideFlow = flow ? {x:flow[0],y:s.y+flow[1],dir:flow[2],t:flow[3],depth:flow[4]} : null;
      if (shift && (!lastTideShift || shift > lastTideShift+.15)) { this.x=s.x; this.y=s.y; }
    }
    if (this.char.wind) { const [wd = 0, rd = 0, tr = [], ct = 0] = s.wd || []; this.wind = wd; this.rideT = rd; this.windTrail = tr.map(([x, y, z, life]) => ({ x, y, z, life })); this.chaseT = ct; }
    this.windSlow = s.ws ? 0.3 : 0; this.weakT = s.wk || 0;
    if (this.char.analyze) { const [sc = 0, stl = 0, cn = "", ct = 0, cb = 0, ts = 0, tr = []] = s.an || []; this.sightCd = sc; this.stealT = stl; this.copyName = cn; this.copyT = cn ? ct : 0; this.copyBuffT = cb; this.trailSlow = ts; this.windTrail = tr.map(([x, y, z, life]) => ({ x, y, z, life })); }
    this.constT = s.ct || 0; this.stoneB = s.sb || 0; this.hp = s.hp; this.max = s.mx; this.en = s.en; this.inv = s.inv ? 0.1 : 0; this.armorT = s.ar || 0; this.hReady = s.hr || 0; this.lc = s.lc || 0; this.sealT = s.sl || 0; this.subCd = s.sc || 0;
    this.grudgeT = s.gr || 0;
    this.arrowFx = (s.afx || []).map(([x,y,k,angle,launch,age])=>({x,y,k,angle,launch,at:this.anim-age}));
    this.waves = (s.w || []).map(([x, y, dx, dy, b, jump, red]) => ({ grudge:!!red, bsKb:!!jump, x, y, dx, dy: dy || 0, dir: dx >= 0 ? 1 : -1, blade: b === 1, arrow: b >= 2, big: b === 3, orb: b >= 4 && b < 7, coin: b >= 7, cane: b === 5, heavy: b === 6 || b === 8, kind: b === 8 ? 2 : b === 9 ? 1 : 0 }));
    this.barrier = s.bar || 0; this.barrierT = this.barrier ? 1 : 0; this.layers = []; this.lyN = s.ly || 0;
    if (this.belt && s.z != null) { const hop = this.tz0 == null || jumped || Math.abs(s.z - this.z) > 120; this.tz0 = s.z; if (hop) this.z = s.z; this.world.ground = this.belt.base.ground + this.z - this.belt.D / 2; } // 忍斗联机：对手的前后位置
    this.teamIds = s.tm || null; this.teamIdx = s.ti ?? null; this.records = s.rc || 0;
    this.spell = s.sp || null; this.spellCd = s.scd || 0; this.shieldT = s.sh ? 1 : 0; this.drT = s.dr || 0;
    this.walls = (s.wl || []).map(([x, y, t, z]) => ({ x, y, t, z, h: 120, w: 18 }));
    if (s.mn !== undefined) loadMinions(this, s.mn, s.y); // 凯里的分灵：位置、倒戈、称王
    if (s.md !== undefined) loadMend(this, s.md); /* 普利斯：补丁、百衲衣 */
    if (s.jy !== undefined) loadJoy(this, s.jy, s.y, () => skinOf(this.char)); /* 喜灵：拐杖、百衲衣、刚刚瞬移过；谁在笑 */
    if (s.pg !== undefined) loadScribe(this, s.pg); /* 梅墨：书页、落笔、重写 */
    if (s.ln !== undefined) loadLean(this, s.ln, s.y); /* 费尔：怕、信任、影子 */
    if (s.lu !== undefined) loadPurse(this, s.lu, s.y); /* 洛因：钱袋、地上的钱、学堂 */
    if (this.char.lance) loadLance(this, s.lan); /* 贝克：城还在还剩几秒 */
    if (this.char.notch) loadNotch(this, s.nt, s.y); /* 霍纳：刻痕、旗、站出来 */
    if (this.char.wrath) loadWrath(this, s.wr); /* 岩谷：怒气、还剩几刀真伤 */
    if (s.gu !== undefined) loadGuard(this, s.gu); // 高尔德：硬化、盾墙、存的伤害
  }

  // ---------- 绘制 ----------
  /* 「皮影戏」要知道的：几页、落笔和重写还剩几秒（都在自己身上，联机、录像也有）；重写往回看几秒 */
  shadowOpt() { return this._shOpt || (this._shOpt = { slam: 120, floor: deerOpt(this).floor, st: () => ({ pages: this.pages || 0, max: scribeOf(this).pageMax, penT: this.penT || 0, penK: this.penK || 0, wrapT: this.rewriteT || 0, back: scribeOf(this).back, ...this.duel() }) }); }
  /* 「糖霜」要知道的：留杖、换位、大招各用了几次（照瞬移的记录数，联机、录像也有），拐杖插着没有 */
  candyOpt() { if (this._cdOpt) return this._cdOpt; let seen = 0, hv = 0, ul = 0; return (this._cdOpt = { floor: deerOpt(this).floor, st: () => { const j = this.joy, M = j ? j.moves : []; if (j && j.n < seen) seen = 0; for (const m of M) if (m.n > seen) { seen = m.n; if (m.k === "ult") ul++; else if (m.k !== "robe") hv++; } return { hv, ul, cane: !!(j && j.cane), ...this.duel() }; } }); }
  /* 皮肤要看的：最近的对手多远、赢了没有（小动作、第二套走路只在身边没人的时候出来）。分灵手下、训练场的人偶（doll）不算人：站在人偶旁边也跟街上太平一样，好测试。只管画面，打不打得到跟这里没关系 */
  duel() { const T = (this._targets || []).filter((t) => !t.minion && !t.doll); return { near: T.reduce((m, t) => (t.ko ? m : Math.min(m, Math.abs(t.x - this.x))), 9999), won: T.length > 0 && T.every((t) => t.ko) }; }
  /* 「远航」要知道的：几道刻痕、站出来还剩几秒、旗、护盾（都在自己身上，联机、录像也有） */
  voyageOpt() { return this._voOpt || (this._voOpt = { slam: 120, floor: deerOpt(this).floor, st: () => { const s = this.notch || {}, D = notchOf(this), q = s.flag || null; return { n: s.n || 0, ultT: s.ultT || 0, flag: q, left: q ? clamp(1 - q.t / D.flagT, 0, 1) : 0, R: D.flagR, ry: this.belt ? 0.45 : 0.13, on: !!q && onGround(this), foe: !(this.isMe || this.isAlly) && !!this.overhead, barrier: this.barrier || 0 }; } }); }
  /* 「元宵」要知道的：怕多少、那几夜和倒戈还剩几秒、灯山立在哪、赢了没有（都在自己身上，联机、录像也有） */
  yxOpt() { return this._yxOpt || (this._yxOpt = { slam: 120, floor: deerOpt(this).floor, st: () => { const D = leanOf(this), s = this.shade; return { dread: this.dread || 0, brave: this.braveT || 0, brave0: D.braveT, turn: this.turnT || 0, turn0: D.turnT * (this.turnP || 1), mid: s ? (this.x + s.x) / 2 : this.x, ...this.duel() }; } }); }
  /* 「货郎」要知道的：还剩几枚、谁欠着几枚、学堂、最近的对手多远、赢了没有（联机、录像也有） */
  pdOpt() { return this._pdOpt || (this._pdOpt = { slam: 120, floor: deerOpt(this).floor, st: () => { const p = this.pouch, all = this._targets || []; return { n: p ? p.n : 0, max: purseOf(this).max, klass: this.klass, owe: p ? all.map((t, i) => ({ x: t.x, y: t.y, top: t.y - 186, n: t.ko ? 0 : this.remote ? (p.shows && p.shows[i]) || 0 : p.owe.get(t) || 0 })) : [], ...this.duel() }; } }); }
  drawBack(ctx) { if (this.char.burrow && (this._ft = skinOf(this.char) === "feitie")) feitieBack(ctx, this, 0, this.feitieOpt()); if (this.char.sealSkill && (this._box = skinOf(this.char) === "box")) boxBack(ctx, this, 0, this.boxOpt()); if (this.char.lance && (this._kite = skinOf(this.char) === "kite")) kiteBack(ctx, this, 0, this.kiteOpt()); if (this.char.joy && (this._sled = skinOf(this.char) === "winter")) candyBack(ctx, this, 0, this.candyOpt()); if (this.char.purse && (this._pd = skinOf(this.char) === "peddler")) pdBack(ctx, this, 0, this.pdOpt()); if (this.char.lean && (this._yx = skinOf(this.char) === "yuanxiao")) yxBack(ctx, this, 0, this.yxOpt()); if (this.char.notch && (this._voyage = skinOf(this.char) === "voyage")) voyageBack(ctx, this, 0, this.voyageOpt()); if (this.char.scribe && skinOf(this.char) === "shadow") shadowBack(ctx, this, 0, this.shadowOpt()); if (this.char.stone && skinOf(this.char) === "lava") lavaBack(ctx, this, 0, this.lavaOpt()); if (this.char.bowSkill && skinOf(this.char) === "star") starBack(ctx, this, 0, this.starOpt()); if (this.char.tide && skinOf(this.char) === "koi") koiBack(ctx, this, 0, this._koiOpt || (this._koiOpt = this.koiOpt())); if (this._aur) auroraBack(ctx, this, 0); if (this.char.wind && skinOf(this.char) === "deer") deerBack(ctx, this, 0, this._deerOpt || (this._deerOpt = deerOpt(this))); if (this.char.mend) { this._lamb = skinOf(this.char) === "lamb"; if (this._lamb) lambBack(ctx, this, 0, this._lambOpt || (this._lambOpt = lambOpt(this))); } if (this.char.wrath && skinOf(this.char) === "harvest") harvestBack(ctx, this, 0, this._harOpt || (this._harOpt = harvestOpt(this))); if (this.char.guard && skinOf(this.char) === "ram") ramBack(ctx, this, 0, this._ramOpt || (this._ramOpt = ramOpt(this))); if (this.char.lifeSkill && skinOf(this.char) === "firework") fwBack(ctx, this, 0, this._fwOpt || (this._fwOpt = { floor: deerOpt(this).floor })); if (this.char.lifeSkill && skinOf(this.char) === "wick") wickBack(ctx, this, 0, this._wickOpt || (this._wickOpt = { slam: 120, again: 0, floor: deerOpt(this).floor })); if (this.char.id === "selians" && skinOf(this.char) === "bloom") bloomBack(ctx, this, 0, this._bloomOpt || (this._bloomOpt = { slam: 120, floor: deerOpt(this).floor })); if (this.char.analyze && skinOf(this.char) === "thief") thiefBack(ctx, this, 0, this._thiefOpt || (this._thiefOpt = this.thiefOpt())); if (this.char.king && skinOf(this.char) === "parade") parBack(ctx, this, 0, this._parOpt || (this._parOpt = { king: () => this.kingT, cmd: () => this.cmdCd, twin: () => !this.isMe && (this._targets || []).some((t) => t._par), floor: deerOpt(this).floor })); } /* 谁都没画的时候先画的背景（arena.js 叫） */
  thiefOpt() { /* 「怪盗」要知道的：看透、偷伤、复刻各还剩几秒，手里拿的是谁的大招。联机对手、录像里只有大招的名字，照名字找 */
    let name = null, kind = null; const near = (at) => { let T = null, d = 1e9; for (const t of this._targets || []) if (!t.ko && Math.abs(t.x - this.x) < d) { d = Math.abs(t.x - this.x); T = t; } return T ? { ...at, x: T.x, y: T.y - 50 } : at; };
    return { slam: 120, floor: deerOpt(this).floor, st: () => { const n = this.copyT > 0 ? this.copyName : null; if (n !== name) { name = n; const c = n && (this.copyChar || CHARACTERS.find((q) => q.skill && q.skill.name === n)); kind = c ? this.copyKind(c) : null; } return { sight: this.sightCd || 0, steal: this.stealT || 0, copyT: this.copyT || 0, kind, fear: this.fear(), cv: this.copyVisual ? near(this.copyVisual) : null }; } };
  }
  drawLate(ctx) { if (this._ft) feitieOver(ctx, this, 0); if (this._box) boxOver(ctx, this, 0); if (this._kite) kiteOver(ctx, this, 0); if (this._sled) candyOver(ctx, this, 0); if (this._pd) pdOver(ctx, this, 0); if (this._yx) yxOver(ctx, this, 0); if (this._voyage) voyageOver(ctx, this, 0); if (this._shadow) shadowOver(ctx, this, 0); if (this._lava) lavaOver(ctx, this, 0); if (this._star) starOver(ctx, this, 0); if (this._koi) koiOver(ctx, this, 0); if (this._thief) thiefOver(ctx, this, 0); if (this._par) parOver(ctx, this, 0); if (this._fw) fwOver(ctx, this, 0); if (this._wick) wickOver(ctx, this, 0); if (this._bloom) bloomOver(ctx, this, 0); if (this._ram) ramOver(ctx, this, 0); if (this._har) harvestOver(ctx, this, 0); if (this._lamb) lambOver(ctx, this, 0, this._lambOpt); if (this._hare) hareOver(ctx, this, 0); if (this._deer) deerOver(ctx, this, 0); if (this._aur) auroraOver(ctx, this, 0); if (this.joy) joyLate(ctx, this, skinOf(this.char)); } /* 所有人都画完了再画的（arena.js 叫，叫之前记 late）：「雪兔」打中的爪印不会被对手挡住 */
  draw(ctx) {
    const C = this.C, x = this.x, y = this.y, f = this.face, G = this.world.ground;
    if (this.windTrail && this.windTrail.length) { if (this._deer) deerTrail(ctx, this.windTrail, 0, this.char.wind.trailLife); else drawWindTrail(ctx, this.windTrail, this.anim); } // 藤希乘风的风痕
    if (this.char.king) { this._par = skinOf(this.char) === "parade"; sfx.dress(this.char.id, this._par && "kairi-parade"); if (this._par) { if (!this.late) this.drawBack(ctx); parUnder(ctx, this, 0); } } /* 凯里的「拜年队」 */
    if (this.minions && this.minions.length) drawMinions(ctx, this); // 凯里的分灵手下（画在自己后面）
    if (this.char.burrow) { this._hare = skinOf(this.char) === "hare" && tintOf(this.char); /* 穿的哪个颜色，没穿这款 = false */ if (this._hare) hareUnder(ctx, this, 0, this._targets, { pop: 85, ult: 200 }); this._ft = skinOf(this.char) === "feitie"; if (this._ft) { sfx.dress(this.char.id, "xiancai-feitie"); if (!this.late) this.drawBack(ctx); feitieUnder(ctx, this, 0); } } /* 闲材的「雪兔」「飞帖」 */
    if (this.char.wind) { this._deer = skinOf(this.char) === "deer"; sfx.dress(this.char.id, this._deer && "tengxi-deer"); } if ((this._aur || this._deer) && !this.late) this.drawBack(ctx); if (this._deer) deerUnder(ctx, this, 0); /* 「鹿铃」 */
    if (this.char.sealSkill) { this._aur = skinOf(this.char) === "aurora"; this._box = skinOf(this.char) === "box"; sfx.dress(this.char.id, this._aur ? "lenie-aurora" : this._box && "lenie-box"); if (this._box) { if (!this.late) this.drawBack(ctx); boxUnder(ctx, this, 0, this.boxOpt()); } if (this._aur) auroraUnder(ctx, this, 0, this._aurOpt || (this._aurOpt = { slam: 120, ult: 170, hover: HOVER_MAX, dir: () => this.hoverDir(), get waves() { return this.f.waves; }, f: this, floor: () => this.world.ground })); } /* 乐尼的「极光」：打得到多远，圈就画多大 */
    if (this.char.mend) { this._lamb = skinOf(this.char) === "lamb"; sfx.dress(this.char.id, this._lamb && "pulis-lamb"); if (this._lamb) { if (!this.late) this.drawBack(ctx); lambUnder(ctx, this, 0, this._lambOpt); } } /* 普利斯的「暖绒」 */
    if (this.char.lean) { this._yx = skinOf(this.char) === "yuanxiao"; sfx.dress(this.char.id, this._yx && "feier-yuanxiao"); if (this._yx && !this.late) this.drawBack(ctx); } /* 费尔的「元宵」 */
    if (this.char.purse) { this._pd = skinOf(this.char) === "peddler"; sfx.dress(this.char.id, this._pd && "luoyin-peddler"); if (this._pd && !this.late) this.drawBack(ctx); } /* 洛因的「货郎」 */
    if (this.shade || this.ghost) leanUnder(ctx, this); /* 费尔：影子站在自己后面一层 */
    if (this._pd) pdUnder(ctx, this, 0);
    if (this._yx) yxUnder(ctx, this, 0);
    if (this.pouch || this.klass) purseUnder(ctx, this); /* 洛因：学堂、地上的钱 */
    joyUnder(ctx, this, skinOf(this.char)); /* 喜灵插着的拐杖 */
    if (this.char.scribe) { this._shadow = skinOf(this.char) === "shadow"; sfx.dress(this.char.id, this._shadow && "meimo-shadow"); if (this._shadow) { if (!this.late) this.drawBack(ctx); shadowUnder(ctx, this, 0); } } /* 梅墨的「皮影戏」 */
    scribeDraw(ctx, this, false); /* 梅墨：绕到身后的书页和字 */
    if (this.char.notch) { this._voyage = skinOf(this.char) === "voyage"; sfx.dress(this.char.id, this._voyage && "huona-voyage"); if (this._voyage) { if (!this.late) this.drawBack(ctx); voyageUnder(ctx, this, 0); } } /* 霍纳的「远航」 */
    if (this.char.lance) { this._kite = skinOf(this.char) === "kite"; sfx.dress(this.char.id, this._kite && "beike-kite"); if (this._kite) { if (!this.late) this.drawBack(ctx); kiteUnder(ctx, this, 0); } else lanceUnder(ctx, this); } /* 贝克：身后的城墙、脚下一圈；「纸鸢」自己画 */
    if (this.char.notch) notchUnder(ctx, this); /* 霍纳：插着的旗、地盘 */
    if (this.char.wrath) { this._har = skinOf(this.char) === "harvest"; sfx.dress(this.char.id, this._har && "yangu-harvest"); if (this._har) { if (!this.late) this.drawBack(ctx); harvestUnder(ctx, this, 0); } else wrathAura(ctx, this); } /* 岩谷：忍着、满了的那层气；「丰年」换成脚边的麦子 */
    if (this.char.lifeSkill) { const sk = skinOf(this.char); this._fw = sk === "firework"; this._wick = sk === "wick"; sfx.dress(this.char.id, (this._fw && "weijie-firework") || (this._wick && "weijie-wick")); if ((this._fw || this._wick) && !this.late) this.drawBack(ctx); if (this._fw) fwUnder(ctx, this, 0); if (this._wick) wickUnder(ctx, this, 0); } /* 未结的「烟花」「灯芯」 */
    if (this.char.id === "selians") { this._bloom = skinOf(this.char) === "bloom"; sfx.dress("selians", this._bloom && "selians-bloom"); if (this._bloom) { if (!this.late) this.drawBack(ctx); bloomUnder(ctx, this, 0); } } /* 塞连斯的「花开」 */
    if (this.char.analyze) { this._thief = skinOf(this.char) === "thief"; sfx.dress(this.char.id, this._thief && "chenluo-thief"); if (this._thief) { if (!this.late) this.drawBack(ctx); thiefUnder(ctx, this, 0); } } /* 尘洛的「怪盗」 */
    if (this.char.tide) { this._koi = skinOf(this.char) === "koi"; sfx.dress(this.char.id, this._koi && "chaolin-koi"); if (this._koi) { if (!this.late) this.drawBack(ctx); koiUnder(ctx, this, 0); } } /* 潮琳的「锦鲤」 */
    if (this.char.bowSkill) { this._star = skinOf(this.char) === "star"; sfx.dress(this.char.id, this._star && "ximeng-star"); if (this._star) { if (!this.late) this.drawBack(ctx); starUnder(ctx, this, 0); } } /* 西蒙的「追星」 */
    if (this.char.stone) { this._lava = skinOf(this.char) === "lava"; sfx.dress(this.char.id, this._lava && "yanxin-lava"); if (this._lava) { if (!this.late) this.drawBack(ctx); lavaUnder(ctx, this, 0); } } /* 岩心的「熔岩」 */
    if (this.char.guard) { this._ram = skinOf(this.char) === "ram"; sfx.dress(this.char.id, this._ram && "gaoerde-ram"); if (this._ram) { if (!this.late) this.drawBack(ctx); ramUnder(ctx, this, 0); } } /* 高尔德的「守岁」 */
    if (this.char.joy) { this._sled = skinOf(this.char) === "winter"; sfx.dress(this.char.id, this._sled && "xiling-winter"); if (this._sled) { if (!this.late) this.drawBack(ctx); candyUnder(ctx, this, 0); sledUnder(ctx, this, 0); } } /* 「糖霜」：特效，闪避坐的雪橇 */
    for (const wl of this.walls) { // 思·构的墙
      ctx.save(); ctx.globalAlpha = Math.min(1, wl.t * 3) * 0.85; ctx.shadowColor = "#9fe7ff"; ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(159,231,255,0.35)"; ctx.strokeStyle = "#cff4ff"; ctx.lineWidth = 2;
      ctx.fillRect(wl.x - wl.w / 2, wl.y - wl.h, wl.w, wl.h); ctx.strokeRect(wl.x - wl.w / 2, wl.y - wl.h, wl.w, wl.h);
      ctx.beginPath(); for (let k = 1; k < 4; k++) { ctx.moveTo(wl.x - wl.w / 2, wl.y - wl.h * k / 4); ctx.lineTo(wl.x + wl.w / 2, wl.y - wl.h * k / 4); } ctx.stroke(); ctx.restore();
    }
    const kingFx = this.char.id==="ximeng" && skinOf(this.char)==="king";
    if (kingFx) drawBowFx(ctx,this); if (this._star) starShots(ctx, this, 0);
    for (const w of this.waves) {
      if (w.coin) { coinWave(ctx, this, w); continue; }
      if (w.orb) { joyBall(ctx, this, w, skinOf(this.char)); continue; }
      if (w.arrow && kingFx) { drawArrow(ctx,w,this.anim); continue; }
      if (w.arrow && this._star) continue; /* 「追星」：流星、星狼，上面画过了 */
      if (w.arrow) { // 西蒙的箭（大招是发光的重箭）
        const L = w.big ? 64 : 34;
        ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(Math.atan2(w.dy || 0, w.dx || w.dir)); ctx.lineCap = "round";
        if (w.big) { ctx.shadowColor = C.glow; ctx.shadowBlur = 22; }
        ctx.strokeStyle = w.big ? "#f4ffe6" : "#d9c9a3"; ctx.lineWidth = w.big ? 5 : 2.5; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, 0); ctx.stroke();
        ctx.fillStyle = w.big ? "#ffffff" : "#e8e2d4"; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = C.glow; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L - 8, -5); ctx.moveTo(-L, 0); ctx.lineTo(-L - 8, 5); ctx.stroke();
        ctx.restore(); continue;
      }
      if (w.blade) { // 恐·备的飞刃：转着飞
        ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(this.anim * 22); ctx.shadowColor = "#c9a6ff"; ctx.shadowBlur = 14; ctx.strokeStyle = "#efe2ff"; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke(); ctx.restore(); continue;
      }
      if (this._box) { boxWave(ctx, C, w.x, w.y, Math.atan2(w.dy || 0, w.dx || w.dir), 1, this.anim, !!w.ctl || !!w._big, this.waves.length); continue; }
      if (this._aur) { auroraWave(ctx, w.x, w.y, Math.atan2(w.dy || 0, w.dx || w.dir), 1, this.anim, !!w.ctl, this.waves.length); continue; }
      if (skinOf(this.char) === "anim" && drawFx(ctx, "wave", w.x, w.y, 118, Math.atan2(w.dy || 0, w.dx || w.dir), 1, C.glow, 0.72, 0.5)) continue; // 新月斩：贴图剑气
      ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(Math.atan2(w.dy || 0, w.dx || w.dir));
      ctx.shadowColor = C.glow; ctx.shadowBlur = 24; ctx.fillStyle = "rgba(230,240,255,0.9)";
      ctx.beginPath(); ctx.arc(-20, 0, 80, -1.1, 1.1); ctx.arc(-50, 0, 72, 1.0, -1.0, true); ctx.fill(); ctx.restore();
    }
    if (this.sealT > 0 && this.hp > 0) { // 被破魔：头顶一道紫色封印
      const sy = y - (this.overhead ? 111 : 108); // 头顶有血条：封印挪到血条左边
      const ice = sealOn(this), box = !ice && boxSealOn(this); ctx.save(); if (box) boxSeal(ctx, x - (this.overhead ? 50 : 0), sy, this.sealT, this.anim, x, y - 67); else if (ice) sealMark(ctx, x - (this.overhead ? 48 : 0), sy, this.sealT, this.anim, x, y, 40); else { ctx.strokeStyle = "rgba(201,166,255,0.85)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - (this.overhead ? 46 : 0), sy, 9, 0, 7); ctx.moveTo(x - (this.overhead ? 46 : 0) - 6, sy - 6); ctx.lineTo(x - (this.overhead ? 46 : 0) + 6, sy + 6); ctx.stroke(); }
      ctx.fillStyle = box ? "#ffb3a6" : ice ? "#bfeaff" : "#c9a6ff"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.fillText(this.sealT.toFixed(1), x - (this.overhead ? box ? 50 : 46 : 0), sy - (ice || box ? 18 : 14)); ctx.restore();
    }
    if (this.st === "stun" && !(this.laughT > 0)) { // 眩晕：头顶转圈的星星（笑停了的画「哈」，在 joyOver）
      ctx.save(); ctx.fillStyle = "#ffd27a";
      for (let i = 0; i < 3; i++) { const a = this.anim * 6 + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 16, y - 100 + Math.sin(a) * 5, 3.5, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    if (this.ccImm > 0 && this.hp > 0) { // 哀·终：免控期间身上一圈淡蓝
      ctx.save(); ctx.strokeStyle = `rgba(183,195,255,${0.5 + 0.3 * Math.sin(this.anim * 10)})`; ctx.lineWidth = 2.5; ctx.shadowColor = "#b7c3ff"; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(x, y - 44, 33, 55, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (this.shieldT > 0 && this.hp > 0) { // 恐·备的盾
      ctx.save(); ctx.strokeStyle = "rgba(201,166,255,0.9)"; ctx.lineWidth = 4; ctx.shadowColor = "#c9a6ff"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(x, y - 45, 42, -1.2, 1.2); ctx.arc(x, y - 45, 42, Math.PI - 1.2, Math.PI + 1.2); ctx.stroke(); ctx.restore();
    }
    if (this.records > 0 && this.hp > 0 && lampOn(this)) lampRow(ctx, this.records, x + (this.overhead ? 42 : 30), y - (this.overhead ? 122 : 96), this.anim, 10.5, 4);
    else if (this.records > 0 && this.hp > 0) drawCandles(ctx, this.records, x + 36, y - (this.overhead ? 112 : 96), this.anim); // 被闲材记下的笔数：头顶右边一排蜡烛
    if (this.decisiveT > 0 && this.hp > 0 && !this._hare && !this._ft) { // 闲材果断：身上一层火光；「飞帖」自己画
      ctx.save(); ctx.globalAlpha = 0.25 + 0.1 * Math.sin(this.anim * 14); ctx.fillStyle = "#ff9a5c"; ctx.shadowColor = "#ff9a5c"; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.ellipse(x, y - 44, 30, 52, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    if (this.barrier > 0 && this.hp > 0 && !this._voyage && !this._bloom && !this._lava && !(this.rewriteT > 0 && troupeOf(this)) && !(this._lamb && this.robeT > 0)) { // 护盾：身上一层白光
      ctx.save(); ctx.globalAlpha = 0.22 + 0.08 * Math.sin(this.anim * 8); ctx.fillStyle = "#f2f6ff"; ctx.shadowColor = "#ffffff"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(x, y - 44, 30, 52, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    if (this.drT > 0 && this.hp > 0) { // 惊·醒的减伤
      ctx.save(); ctx.strokeStyle = `rgba(232,246,255,${0.35 + 0.2 * Math.sin(this.anim * 6)})`; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.ellipse(x, y - 44, 30, 52, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (this.spareLife && this.hp > 0 && !this._fw && !this._wick) { // 未结存着的第二条命：头顶一圈淡光（「烟花」「灯芯」自己画）
      ctx.save(); ctx.strokeStyle = `rgba(159,209,255,${0.45 + 0.25 * Math.sin(this.anim * 4)})`; ctx.lineWidth = 2.5; ctx.shadowColor = "#9fd1ff"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.ellipse(x, y - 98, 13, 4, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (this.buffT > 0 && this.hp > 0 && !this._fw && !this._wick) { // 未结强化中
      ctx.save(); ctx.globalAlpha = 0.18 + 0.1 * Math.sin(this.anim * 16); ctx.fillStyle = "#ffe08a"; ctx.shadowColor = "#ffe08a"; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.ellipse(x, y - 42, 32, 54, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    if (this.hReady > 0 && !this._aur && !this._box) { // 乐尼存着的重击
      ctx.save(); ctx.strokeStyle = `rgba(255,224,138,${0.5 + 0.3 * Math.sin(this.anim * 12)})`; ctx.lineWidth = 3; ctx.shadowColor = "#ffe08a"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(x, y + 2, 30, 8, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (this.swift && !this.char.noAutoHeavy && this.hp > 0) { // 乐尼的蓄重击计数：两个小点 = 两下攻击，金菱形 = 存好的重击
      const ready = this.hReady > 0, n = ready ? 2 : (this.lc || 0), yy = y + 16;
      ctx.save(); ctx.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(x - 18 + i * 12, yy, 4, 0, 7); ctx.fillStyle = i < n ? "#9fe7ff" : "rgba(255,255,255,0.12)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.stroke(); }
      ctx.translate(x + 14, yy); ctx.rotate(Math.PI / 4);
      if (ready) { ctx.shadowColor = "#ffe08a"; ctx.shadowBlur = 10 + 6 * Math.sin(this.anim * 12); }
      ctx.fillStyle = ready ? "#ffe08a" : "rgba(255,255,255,0.12)"; ctx.fillRect(-5, -5, 10, 10); ctx.strokeStyle = ready ? "#fff3c4" : "rgba(255,255,255,0.35)"; ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
      if (ready) { ctx.fillStyle = "#ffe08a"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(`${this.char.autoWave ? "下一刀放破魔斩" : "下一刀必定重击"} ${this.hReady.toFixed(1)}`, x, y + 34); }
    }
    if (this.armorT > 0) { // 霸体光环
      const pulse = 0.5 + 0.5 * Math.sin(this.anim * 10);
      if (!this._bloom) { ctx.save(); ctx.strokeStyle = `rgba(255,217,160,${0.45 + pulse * 0.35})`; ctx.lineWidth = 4; ctx.shadowColor = "#ffd9a0"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(x, y - 44, 34, 56, 0, 0, 7); ctx.stroke(); ctx.restore(); } /* 「花开」身后是一朵大花 */
      ctx.fillStyle = "#ffd9a0"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; if (!this._bloom || !this.overhead) ctx.fillText(`霸体 ${this.armorT.toFixed(1)}`, x, y - 112); /* 「花开」：剩几秒看花瓣，头顶的血条旁边也写着霸体，这行字压在大花上看不清 */
    }
    if (this.inv <= 0) this.noBlink = false;
    if (this.constT > 0 && !this._lava /* 「熔岩」外面有一层石壳 */) ctx.globalAlpha = 0.55 + 0.15 * Math.sin(this.anim * 8); // 恒定：半透明
    if (this.inv > 0 && !this.noBlink && this.st !== "dodge" && this.st !== "skill" && Math.sin(this.anim * 40) > 0.3) ctx.globalAlpha = 0.5;
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(x, G + 2, 20, 5, 0, 0, 7); ctx.fill();
    if (this.isMe || this.isFoe || this.isAlly) { // 脚下的圈：自己金色，对手红色，2 对 2 的队友蓝色
      ctx.save(); ctx.globalAlpha = 1; ctx.strokeStyle = this.isMe ? "rgba(243,210,122,0.85)" : this.isAlly ? "rgba(120,200,255,0.75)" : "rgba(255,110,120,0.6)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, G + 2, 27, 7, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    const jp = joyPlace(this, skinOf(this.char)); if (jp) { ctx.save(); if (jp.hide) { ctx.beginPath(); ctx.rect(x, y, 0, 0); ctx.clip(); } else ctx.translate(jp.x - x, jp.y - y); } /* 喜灵·百衲衣：先在原来的地方裹起来，飞过去的那一下只看见布 */
    const cloud = this.char.wind ? ride(this.rig || (this.rig = {}), { on: this.windCloud(), an: this.anim, vx: this.vx, vz: this.belt ? this.vz : 0, vy: this.vy, face: f, ground: this.ground, top: this.spdV, big: this.rideT > 0, wide: skinOf(this.char) === "illustrated" ? 1.15 : 1 }) : null, onCloud = cloud && skinOf(this.char) !== "forestChild"; // 藤希风势满：踩着云走（cloud.js）
    if (this.char.wind && !this.ko && (this.wind || 0) > 55 && Math.abs(this.vx || 0) > 120) { // 藤希风势高：身后几道风线
      ctx.save(); ctx.fillStyle = this._deer ? "#ffffff" : C.glow; const k = (this.wind - 55) / 45, dir = Math.sign(this.vx), a = ctx.globalAlpha;
      for (let i = 0; i < 3; i++) { const u = (this.anim * 2.2 + i * 0.37) % 1, e = Math.sin(Math.PI * u), yy = y - 17 - i * 19 - (onCloud ? cloud.lift : 0), x0 = x - dir * (15 + i * 5 + u * 30), l = dir * (14 + 30 * k) * (0.6 + 0.4 * e); ctx.globalAlpha = a * (0.2 + 0.5 * k) * e; ctx.beginPath(); ctx.moveTo(x0, yy - 1.1); ctx.lineTo(x0 - l, yy); ctx.lineTo(x0, yy + 1.1); ctx.fill(); }
      ctx.restore();
    }
    const realCtx = ctx, po = skinOf(this.char) === "pixel" ? pixBegin(this, x, y, 300, 300, 70, true, PX_HERO) : null; if (po) ctx = po.ctx; // 像素风：身体先画到小画布上（有立绘的角色不走像素）
    const jx = (this.jolt > 0 ? (this.joltDir || 1) * 6 * (this.jolt / 0.12) : 0) + (this.quake && this.fx && this.fx.stop > 0 ? Math.sin(performance.now() * 0.12) * this.quake : 0) + (this._thief ? thiefStep(this) : 0); // 挨打往后一抖；顿帧时左右抖；「怪盗」看透时往后一缩
    // 闲材遁地：往下沉进地里（地面以下的部分不画），完全下去后只剩一个会走的土包
    const sink = this.st === "burrow" ? clamp(this.t / 0.18, 0, 1) : this.st === "emerge" ? clamp(1 - this.t / 0.14, 0, 1) : this._koi ? koiSink(this) : 0; /* 「锦鲤」瞬移完从池子里冒出来 */
    if (this.st === "burrow" && sink >= 1 && this._hare) hareMound(ctx, x, G, this.anim, f, Math.min(1, Math.abs(this.vx) / 240), this._hare);
    else if (this.st === "burrow" && sink >= 1 && !this._ft) {
      ctx.save(); const wob = Math.sin(this.anim * 18) * 2;
      ctx.fillStyle = "#5a4430"; ctx.beginPath(); ctx.ellipse(x, G + 1, 26 + wob, 9, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#7a5c40"; ctx.beginPath(); ctx.ellipse(x - 6, G - 3, 9, 4, 0, Math.PI, 0); ctx.ellipse(x + 9, G - 2, 7, 3, 0, Math.PI, 0); ctx.fill();
      if (this.isMe) { ctx.globalAlpha = 0.35; ctx.strokeStyle = "#ff9a5c"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(x, G - 40, 16, 40, 0, 0, 7); ctx.stroke(); } // 自己能看到自己在哪
      ctx.restore();
    }
    const sinkClip = sink > 0;
    if (sinkClip) { ctx.save(); ctx.beginPath(); ctx.rect(x - 90, y - 240, 180, 240); ctx.clip(); }
    ctx.save(); ctx.translate(x + jx, y + sink * (this._hare ? 128 : 96)); ctx.scale(f, 1);
    if (onCloud) (this._deer ? skis : mount)(ctx, cloud, C, !!po);
    let fl = null; if (this.flashT > 0) { if (po) ctx.filter = "brightness(2.2)"; else { fl = flashOn(ctx, 2.2); ctx = fl.ctx; } } // 挨打闪白：先画到小图上，整张只过一次滤镜（flash.js）
    const ultAge = this.ultAt == null ? null : this.anim - this.ultAt;
    if (this.char.id === "selians" && skinOf(this.char) !== "art3d" && !this._bloom) drawOathImpact(ctx, ultAge);
    const classic = skinOf(this.char) === "classic", hit = classic && hasStrike(this.char) ? this.strike() : null, front = classic && this.char.guard && classicShieldFront(this);
    const dash = classic && this.st === "dodge" ? this.dashPose || dashPose(this.face, 0, this.face) : null;
    const pose = hit || (classic ? holdOf(this.char, this.st === "chase" ? "run" : this.st, { anim: this.anim, vx: this.vx * f, vy: this.vy, ground: this.ground, guard: front, bare: bareHand(this), cloud, mem: this.rig || (this.rig = {}), dash: dash && { lean: Math.max(dash.lean, dash.up ? -1 : 0.7), up: dash.up, leg: dash.legA }, cast: ultimatePose(this.char, this.st, ultAge, this.ground) }) : null);
    if (pose) { // 经典皮肤：出招（strikes.js）、站着跑着跳着拿武器（holds.js），每个角色照自己的来
      if (this.st === "ko") { const k = clamp(this.t / 0.4, 0, 1), e = k * (2 - k); ctx.translate(26 * e, 0); ctx.rotate(-1.45 * e); ctx.translate(11 * e, 0); } /* 0.4 秒倒在地上 */
      if (dash && dash.sy !== 1) ctx.scale(1, dash.sy);
      if (hit) strikeFx(ctx, "back", hit, C);
      classicStrike(ctx, this.char, C, pose, { win: this.notch ? this.notch.n : this.lance ? lanceGrow(this) : undefined, flag: this.char.notch ? flagAt(this) : undefined, vx: this.vx, anim: this.anim, bare: bareHand(this), ready: this.en >= 100 && !(this.sealT > 0), lookBack: !!hit && this.char.weapon === "bow" && Math.abs(this.shotA || 0) > Math.PI / 2, shieldFront: front, shield: this.char.guard ? (g, sx, sy, fr) => classicShield(g, this, 0, fr, sx == null ? null : [sx, sy]) : null });
      if (hit) strikeFx(ctx, "front", hit, C);
    } else if (classic) { // 经典皮肤：旧版动作
    let lean = 0, bob = 0, legA = 0, armA = -0.4;
    if (this.st === "run") { legA = Math.sin(this.anim * 14) * 0.7; bob = Math.abs(Math.sin(this.anim * 14)) * 3; lean = this.vx && Math.sign(this.vx) !== f ? -0.1 : 0.12; } // 倒退走：身子往后仰一点
    if (this.st === "idle") bob = Math.sin(this.anim * 3) * 1.5;
    if (this.st === "jump") { legA = 0.5; armA = -1.2; }
    let sy = 1;
    if (this.st === "dodge") { const d = this.dashPose || dashPose(this.face, 0, this.face); lean = d.lean; legA = d.legA; armA = d.armA; sy = d.sy; }
    if (this.st === "hurt") lean = -0.3;
    if (this.st === "ko") { const k = clamp(this.t / 0.4, 0, 1), e = k * (2 - k); ctx.rotate(-1.4 * e); ctx.translate(-30 * e, 10 * e); } /* 经典皮肤：0.4 秒倒下去 */
    if (this.st === "attack" && MOVES[this.move]) {
      const M = this.M || this.mv(this.move), k = clamp(this.t / M.a1, 0, 1);
      const MS = M.multi && !M.noLunge; // 未结的多段普攻：动作还是一刀，只是伤害分三下
      const seg = MS ? (this.t % (M.t / 3)) / (M.t / 3) : 0, odd = MS && Math.floor(this.t / (M.t / 3)) % 2 === 1;
      // 挥剑方向 a：0 = 正前方，负 = 往上，正 = 往下（都在身前挥，和刀光同一边）
      const a = MS ? (odd ? 1.0 - seg * 2.4 : -1.6 + seg * 2.6) : this.move === "heavy" ? -2.6 + k * 3.9 : this.move === "l3" ? -2.2 + k * 3.6 : this.move === "l2" ? 1.0 - k * 2.4 : -1.6 + k * 2.8;
      armA = a - Math.PI;
      lean = 0.15;
    }
    if (this.st === "skill") { armA = -1.8 + clamp(this.t / 0.2, 0, 1) * 2.0 - Math.PI; lean = 0.2; }
    if (this.st === "aim") { armA = -2.6; lean = -0.1; }
    if (this.st === "plunge") { armA = 3.0; legA = 0.3; }
    if (this.st === "land") { armA = 2.7; legA = 0.7; lean = 0.35; bob = -8; }
    if (this.belt && (this.st === "idle" || this.st === "run")) armA = -3.3 + Math.sin(this.anim * 3) * 0.05; // 忍斗：剑一直举在身前对着对手（有自己拿法的角色不走这里）
    const cast = ultimatePose(this.char, this.st, ultAge, this.ground);
    if (cast) {
      const w = cast.weight;
      lean += (cast.lean - lean) * w; bob += (-cast.y - bob) * w;
      legA += (cast.spread - legA) * w; armA += (cast.blade - Math.PI - armA) * w;
    }
    const BOW = this.char.weapon === "bow";
    if (BOW) { // 西蒙：手臂指着射箭的方向
      let a = this.belt ? 0 : this.st === "run" ? 0.5 : 0.7;
      if (this.st === "aim") { const [dx, dy] = this.aimDir(); a = Math.atan2(dy, Math.abs(dx) || 0.001); }
      else if ((this.st === "attack" || this.st === "skill") && this.shotA != null) { a = this.shotA; if (Math.abs(a) > Math.PI / 2) lean = -0.22; } // 往身后射：上身往后拧
      else if (this.st === "attack" && this.M && this.M.shoot) a = 0;
      armA = a - Math.PI;
    }
    if (sy !== 1) ctx.scale(1, sy);
    ctx.rotate(lean);
    const shieldFront = this.char.guard && classicShieldFront(this);
    if (this.char.guard && !shieldFront) classicShield(ctx, this, bob, false); // 高尔德：盾背在身后
    const lookBack = BOW && (this.st === "attack" || this.st === "skill") && this.shotA != null && Math.abs(this.shotA) > Math.PI / 2; // 回头看着身后的目标
    classicBody(ctx, this.char, C, { bob, legA, vx: this.vx, anim: this.anim, lookBack }); /* 每个角色的样子在 classic.js */
    if (hasHold(this.char)) leftAt(this.rig || (this.rig = {}), this.anim, armA + Math.PI + lean, 17, armA + Math.PI + lean, lean, -bob, legA);
    ctx.save(); ctx.translate(2, -50 - bob); ctx.rotate(armA + Math.PI / 2);
    classicArm(ctx, this.char, C);
    if (BOW) { // 弓：在手上横着，弦往回拉
      classicBow(ctx, C, this.st === "aim" ? 14 * Math.min(1, this.t) + 4 : (this.st === "attack" && this.M && this.t < this.M.a0) ? 12 * this.t / this.M.a0 : 0, this.en >= 100 && !(this.sealT > 0));
    } else classicWeapon(ctx, this.char, C, this.en >= 100 && !(this.sealT > 0), this.anim);
    ctx.restore();
    if (shieldFront) classicShield(ctx, this, bob, true); // 高尔德：盾挡在身前
    } else {
    // 骨架动画（rig.js）：起手、出手带刀光、收招；跑步手脚交替；斗篷和头发跟着飘
    const BOW = this.char.weapon === "bow";
    let aimA = null; if (this.st === "aim" && BOW) { const [dx, dy] = this.aimDir(); aimA = Math.atan2(dy, Math.abs(dx) || 0.001); }
    const chaseSt = this.st === "chase" ? (this.t < (this.chaseT || 0.3) ? "dodge" : "idle") : null; // 藤希追云：画成冲刺的样子
    drawRig(ctx, { face: f, st: chaseSt || (this.st === "hover" ? "aim" : this.st), t: this.st === "hover" ? Math.min(1, this.t) : this.t, cloud, worldX: this.x, worldY: this.y, anim: this.anim, vx: this.vx * f, vz: this.vz, vy: this.vy, ground: this.ground, move: this.move, chain: this.chains(), M: this.st === "attack" && (this.M || this.move) ? (this.M || this.mv(this.move)) : null,
      ...(this.char.analyze ? {fear:this.fear(), sightAge:this.char.analyze.sightCd-this.sightCd,
        copyT:this.copyT, stealT:this.stealT, copyAge:this.copyVisual?this.anim-this.copyVisual.at:-1,
        copyPose:this.copyVisual?.kind, oathContact:OATH_IMPACT_AT} : {}),
      rideT: this.rideT, chasing: this.st==="chase", chaseT:this.chaseT,
      poolAge: this.poolVisual ? this.anim-this.poolVisual.at : -1, poolBack:this.poolVisual?.dir===-f,
      waveAge: this.waveVisual ? this.anim-this.waveVisual.at : -1, waveBack:this.waveVisual?.dx*f<0,
      waveAngle: this.waveVisual ? Math.atan2(this.waveVisual.dy,Math.abs(this.waveVisual.dx))*180/Math.PI : 0,
      guardUp: this.st === "block" || (this.wallT > 0 && this.wallDir === f), guardBlock: this.st === "block", bare: bareHand(this), sack: !!this.joy && sackOff(this), candy: this._sled ? this.candyfx : null, pose: this._sled ? candyPose(this) : this._deer ? deerPose(this) : this._lamb ? lambPose(this) : this._thief ? thiefPose(this) : this._yx ? yxPose(this) : this._pd ? pdPose(this) : this._koi ? koiPose(this) : this._star ? starPose(this) : this._lava ? lavaPose(this) : this._shadow ? shPose(this) : this._kite ? kitePose(this) : this._box ? boxPose(this) : this._har ? harvestPose(this) : this._ft ? feitiePose(this) : null, har: this._har ? this.harvest : null, box: this._box ? this.boxfx : null, kite: this._kite ? this.kitefx : null, feitie: this._ft ? this.ftfx : null, pd: this._pd ? this.pdfx : null, yx: this._yx ? this.yxfx : null, thief: this._thief ? this.thieffx : null, lead: this._deer ? this.deer : null, lamb: this._lamb ? this.lamb : null, ram: this._ram ? this.ramfx : null, fw: this._fw ? this.fwfx : null, wick: this._wick ? this.wickfx : null, bloom: this._bloom ? this.bloomfx : null, par: this._par ? this.parfx : null, koi: this._koi ? this.koifx : null, star: this._star ? this.starfx : null, lava: this._lava ? this.lavafx : null, shadow: this._shadow ? this.shadowfx : null, voyage: this._voyage ? this.voyagefx : null, ...(this._har ? { rage: this.wrath || 0, cuts: this.cuts || 0 } : null),
      win: this.notch ? this.notch.n : this.lance ? lanceGrow(this) : undefined, flag: this.char.notch ? flagAt(this) : undefined,
      char: this.char, tideBack: this.tideCastFace!=null && this.tideCastFace!==f, tideShift: this.tideShift, tideDash: this.tideDash, tideLand: this.tideLand, skillPending: this.skillPending, jumps: this.jumps, quick: this.st === "skill" && !!this.quickWave, belt: !!this.belt, shotA: this.shotA, aimA, dashPose: this.dashPose, dodgeBack: this.dodgeBack, dodgeVertical: this.dodgeVertical, constT: this.constT, empowered: this.char.wrath ? hotCut(this) : this.char.scribe ? this.move === "heavy" && this.penT > 0 : this.remote ? this.illustratedEmpower === 2 : this.empOn, empowering: this.remote ? this.illustratedEmpower === 1 : this.empT > 0, glow: this.en >= 100 && !(this.sealT > 0), ult: ultAge, pend: !!this.skillPending,
      lookBack: BOW && (this.st === "attack" || this.st === "skill") && this.shotA != null && Math.abs(this.shotA) > Math.PI / 2 }, C, this.rig || (this.rig = {}));
    }
    if (onCloud && !this._deer) foam(ctx, cloud);
    if (fl) { ctx = realCtx; flashOff(ctx, fl); }
    ctx.restore(); ctx.globalAlpha = 1;
    if (sinkClip) ctx.restore();
    if (po) { ctx = realCtx; pixEnd(ctx, po); } ctx.globalAlpha = 1;
    if (jp) ctx.restore();
    if (this._sled) { sledOver(ctx, this, 0); if (!this.late) candyOver(ctx, this, 0); } if (this._deer && !this.late) deerOver(ctx, this, 0); if (this._lamb && !this.late) lambOver(ctx, this, 0, this._lambOpt); joyOver(ctx, this, skinOf(this.char)); scribeDraw(ctx, this, true); if (this.char.notch) notchOver(ctx, this); if (this.pouch || this.klass) purseOver(ctx, this); if (this.braveT > 0 && this.hp > 0 && !this._yx) drawBrave(ctx, x, y, this.anim, this.braveT); if (this.shade || this.beam || this.stabFx) leanOver(ctx, this); /* 梅墨：身前的书页和字；霍纳：站出来的刻痕；喜灵：瞬移的光、百衲衣、大招的光标；谁在笑 */
    if (this._ft && !this.late) feitieOver(ctx, this, 0); if (this._box && !this.late) boxOver(ctx, this, 0); if (this._kite && !this.late) kiteOver(ctx, this, 0); if (this._pd && !this.late) pdOver(ctx, this, 0); if (this._yx && !this.late) yxOver(ctx, this, 0); if (this._voyage && !this.late) voyageOver(ctx, this, 0); if (this._shadow && !this.late) shadowOver(ctx, this, 0); if (this._lava) { lavaShell(ctx, this, 0); if (!this.late) lavaOver(ctx, this, 0); } if (this._star && !this.late) starOver(ctx, this, 0); if (this._koi) { koiBed(ctx, this, 0); if (!this.late) koiOver(ctx, this, 0); } if (this._thief) { thiefBed(ctx, this, 0); if (!this.late) thiefOver(ctx, this, 0); } if (this._par && !this.late) parOver(ctx, this, 0); if (this._fw && !this.late) fwOver(ctx, this, 0); if (this._wick && !this.late) wickOver(ctx, this, 0); if (this._bloom && !this.late) bloomOver(ctx, this, 0); if (this._ram && !this.late) ramOver(ctx, this, 0); if (this._har && !this.late) harvestOver(ctx, this, 0); if (this._hare && !this.late) hareOver(ctx, this, 0); if (this._aur && !this.late) auroraOver(ctx, this, 0);
    if (!this._ram) drawWall(ctx, this); // 高尔德盾墙（「守岁」是一座城门，自己画）
    if (kingFx) drawGrudge(ctx,this);
    if (this.st === "hover" && !this.remote && !this._aur && !this._box) { // 乐尼空中蓄力：方向线 + 剩余时间
      const [dx, dy] = this.hoverDir(), k = Math.min(1, this.t / HOVER_MAX); ctx.save(); ctx.strokeStyle = C.glow; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(x, y - 50); ctx.lineTo(x + dx * 170, y - 50 + dy * 170); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 50, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke(); ctx.restore();
    }
    // 瞄大招的方向线
    if (this.st === "aim" && !this.remote && !this.char.joy) {
      const [dx, dy] = this.aimDir(); if (this._star) { const l = 180 + 260 * Math.min(1, this.t); starAim(ctx, this.C, [[x + dx * 40, y - 52 + dy * 40], [x + dx * l, y - 52 + dy * l]], this.anim, 1 + 0.5 * Math.min(1, this.t)); } else { ctx.save(); ctx.strokeStyle = this.aimHold ? "rgba(255,120,120,0.6)" : C.glow; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      const len = this.char.bowSkill ? 180 + 260 * Math.min(1, this.t) : 180; if (this.char.bowSkill) ctx.lineWidth = 2 + 3 * Math.min(1, this.t); // 西蒙：蓄得越久线越长越粗
      ctx.beginPath(); ctx.moveTo(x, y - 50); ctx.lineTo(x + dx * len, y - 50 + dy * len); ctx.stroke(); ctx.restore(); }
    }
    if (this.spellHold && !this.remote && !this.bot && this.spell) this.drawSpellPreview(ctx);
    if (this.atkHold && this.char.weapon === "bow" && !this.remote && !this.bot && !this.belt) { // 西蒙的辅助线：箭会飞到哪（忍斗里箭直接追人，不画）
      const [dx, dy] = this.shootDir(true); let px = x + dx * 24, py = y - 52 + dy * 24, vx = dx * ARROW_SPD, vy = dy * ARROW_SPD, d = 0; // 按真的下落画一条弧线
      ctx.save(); ctx.strokeStyle = "rgba(168,224,122,0.75)"; ctx.lineWidth = 2; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.moveTo(px, py); const pts = [[px, py]];
      const G = this.world.ground;
      while (d < ARROW_RANGE && py < G - 2) { const st = 1 / 60; vy += ARROW_G * st; px += vx * st; py += vy * st; d += Math.hypot(vx, vy) * st * (ARROW_SPD / Math.hypot(vx, vy)); ctx.lineTo(px, Math.min(py, G)); pts.push([px, Math.min(py, G)]); }
      if (this._star) starAim(ctx, this.C, pts, this.anim, 0.8); else { ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(168,224,122,0.85)"; ctx.beginPath(); ctx.arc(px, Math.min(py, G), 5, 0, 7); ctx.fill(); } ctx.restore();
    }
    const topUp = this._pd ? 18 + (this.pdfx ? 34 * this.pdfx.L.air : 0) : this.char.notch ? 18 : this._yx && this.yxfx ? 48 * Math.max(this.yxfx.air, this.yxfx.dance) * (1 - this.yxfx.gala) : this._shadow ? shadowTop(this) : this._sled ? candyTop(this) : this._deer ? deerTop(this) : this._har && this.harvest ? this.harvest.top : this._ft ? feitieTop(this) : this._box ? 15 + (this.boxfx ? 26 * this.boxfx.high : 0) : 0; /* 头顶上有东西的时候，血条、名字往上让：霍纳背上的旗、「货郎」的草帽和大竹蜻蜓、「元宵」飞起来的羊灯、「皮影戏」的翎子和马、「糖霜」的泡泡糖和雪球、「鹿铃」的金鹿角和小松树、落在「丰年」麦冠上的麻雀、「飞帖」跳起来的纸鹤、「纸箱骑士」推在头顶的头盔和举起来的剑 */
    if (this.overhead && !this.ko) { // 竞技场：头顶最上面是血条，下面一行是大招百分比（能存两个就两个百分比）
      const bw = 64, bx = x - bw / 2, hy = y - 114 - topUp, k = Math.max(0, Math.min(1, this.hp / this.max));
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(bx - 1, hy - 1, bw + 2, 8);
      ctx.fillStyle = this.isMe || this.isAlly ? (k < 0.3 ? "#ff6b6b" : this.isAlly ? "#7cc8ff" : "#7ee08a") : (k < 0.3 ? "#ff4f5e" : "#ff8a9a"); ctx.fillRect(bx, hy, bw * k, 6);
      if (this.barrier > 0) { const sk = Math.max(0.04, Math.min(1, this.barrier / this.max)), s0 = Math.min(k, 1 - sk); ctx.fillStyle = "#f2f6ff"; ctx.fillRect(bx + bw * s0, hy, bw * sk, 6); const ln = this.remote ? (this.lyN || 0) : layerCount(this); if (ln > 1) { ctx.font = "bold 10px system-ui"; ctx.textAlign = "left"; ctx.fillStyle = "#f2f6ff"; ctx.fillText("盾×" + ln, bx + bw + 4, hy + 7); } } // 护盾：接在血条后面的白色一段
      const n = Math.max(1, Math.round(this.enMax / 100)), parts = [];
      for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(100, this.en - i * 100)); parts.push(`${Math.floor(v + 0.001)}%`); }
      const ready = this.en >= 100 && !(this.sealT > 0);
      if (this.grudgeT > 0) { ctx.font = "bold 11px system-ui,sans-serif"; ctx.textAlign = "right"; ctx.fillStyle = "#ff7a7a"; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 3; ctx.strokeText("记仇", bx - 4, hy + 7); ctx.fillText("记仇", bx - 4, hy + 7); } // 西蒙被动生效中
      { // 通用状态小标签（血条左边往下排）：霸体、不可选中、减伤、护盾、灼烧、眩晕
        const tags = [];
        if (this.constT > 0) tags.push(["不可选中", "#e8d8a8"]);
        else if (this.armored()) tags.push(["霸体", "#ffd9a0"]);
        if (this.drT > 0 || this.stoneDr() >= 0.01) tags.push([`减伤${Math.round((1 - (this.drT > 0 ? 0.8 : 1) * (1 - this.stoneDr())) * 100)}%`, "#9fe7ff"]);
        if (this.barrier > 0) tags.push(["护盾", "#f2f6ff"]);
        if (this.burnT > 0) tags.push(["灼烧", "#ff9a5c"]);
        if (this.stunT > 0) tags.push([this.laughT > 0 ? "笑停了" : "眩晕", "#ffe36e"]);
        if (this.windSlow > 0) tags.push(["减速", "#bff0a8"]);
        if (this.rideT > 0) tags.push([`乘风 ${this.rideT.toFixed(1)}`, "#bff0a8"]);
        if (this.weakT > 0) tags.push([`被拆解 ${this.weakT.toFixed(1)}`, "#d8b46a"]);
        if (this.kingT > 0) tags.push([`称王 ${this.kingT.toFixed(1)}`, "#ffe08a"]);
        if (this.hard > 0) tags.push([`硬化×${this.hard}`, "#d8dce6"]); // 高尔德被动
        if (this.st === "block") tags.push([this.stored > 0 ? `举盾 存${Math.min(guardOf(this).storeMax, Math.round(this.stored))}` : "举盾", "#e8ecf4"]);
        else if (this.char.guard && this.guardCd > 0) tags.push([`举盾 ${this.guardCd.toFixed(1)}`, "rgba(220,225,235,0.7)"]);
        if (this.char.stone && !this.remote) { if (this.empT > 0) tags.push([`强化 ${this.empT.toFixed(1)}`, "#ffd98a"]); else if (this.empCd > 0) tags.push([`强化冷却 ${this.empCd.toFixed(1)}`, "rgba(232,216,168,0.7)"]); } /* 岩心：强化还剩几秒 / 几秒后能再强化 */
        mendTags(this, tags); /* 普利斯：补丁、缝补冷却、百衲衣 */
        notchTags(this, tags); /* 霍纳：旗、站出来 */
        lanceTags(this, tags); /* 贝克：城还在 */
        wrathTags(this, tags); /* 岩谷：还剩几刀真伤 */
        scribeTags(this, tags); /* 梅墨：几页、落笔、重写 */
        if (this.char.lean || this.shade) leanTags(this, tags); /* 费尔：投靠、影子、那几夜 */
        if (this.pouch || this.klass) purseTags(this, tags); /* 洛因：收账、开课 */
        joyTags(this, tags); /* 喜灵：拐杖、百衲衣、两颗光球 */
        if (this.char.king && this.cmdCd > 0) tags.push([`号令 ${this.cmdCd.toFixed(1)}`, "rgba(220,235,220,0.7)"]);
        if (this.char.analyze) { /* 尘洛：看透好没好、偷伤、怕死、复刻的强化 */
          tags.push(this.sightCd > 0 ? [`看透 ${this.sightCd.toFixed(1)}`, "rgba(220,210,180,0.7)"] : ["看透", "#f2dc8a"]);
          if (this.stealT > 0) tags.push([`偷伤 ${this.stealT.toFixed(1)}`, "#f2dc8a"]);
          if (this.fear()) tags.push(["怕死", "#ffb3b3"]);
          if (this.copyBuffT > 0) tags.push([`复刻 ${this.copyBuffT.toFixed(1)}`, "#c8ecff"]);
        }
        ctx.font = "bold 10px system-ui,sans-serif"; ctx.textAlign = "right"; ctx.strokeStyle = "rgba(0,0,0,0.75)"; ctx.lineWidth = 3;
        tags.forEach(([t, c], i) => { const ty = hy + 7 + (i + (this.grudgeT > 0 ? 1 : 0)) * 12; ctx.fillStyle = c; ctx.strokeText(t, bx - 4, ty); ctx.fillText(t, bx - 4, ty); });
      }
      if (this.char.stone) { ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(bx - 1, hy + 23, bw + 2, 5); ctx.fillStyle = "#c9a96a"; ctx.fillRect(bx, hy + 24, bw * (this.stoneB || 0) / 100, 3); } // 岩心被动条
      if (this.char.lean) leanBar(ctx, this, bx, hy + 23, bw); /* 费尔：怕 */
      if (this.char.purse) purseBar(ctx, this, x, hy + 27); /* 洛因：钱袋还剩几枚 */
      if (this.char.notch) notchBar(ctx, this, x, hy + 24); /* 霍纳：五道刻痕 */
      if (this.char.wrath) wrathBar(ctx, this, bx, hy + 23, bw); /* 岩谷：怒气条 */
      if (this.char.king) { const n = kingLoyal(this).length, hv = n >= ((this.char.king && this.char.king.max) || KING_DEF.max) ? 100 : this.heart || 0; ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(bx - 1, hy + 23, bw + 2, 5); ctx.fillStyle = hv >= 100 ? "#e9ffe0" : "#9fd8b0"; ctx.fillRect(bx, hy + 24, bw * hv / 100, 3); for (let i = 0; i < 3; i++) { ctx.fillStyle = i < n ? this.C.glow : "rgba(255,255,255,0.25)"; ctx.fillRect(bx + bw + 4 + i * 6, hy + 23, 4, 5); } } // 凯里：人心条（满了叫一个手下）+ 右边三个小格 = 现在几个手下
      if (this.char.wind) { const wv = this.wind || 0; ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(bx - 1, hy + 23, bw + 2, 5); ctx.fillStyle = wv >= 100 ? "#e9ffe0" : wv >= this.char.wind.pass ? "#bff0a8" : "#7fbf6a"; ctx.fillRect(bx, hy + 24, bw * wv / 100, 3); ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.fillRect(bx + bw * this.char.wind.pass / 100 - 0.5, hy + 23, 1, 5); } // 藤希风势条（中间一道线 = 过半，第三下能穿身）
      const txt = this.copyT > 0 ? `复刻：${this.copyName || ""} ${this.copyT.toFixed(1)}` : "大招 " + parts.join("  "); /* 尘洛：复刻到手，8 秒内再按放出 */
      ctx.font = "bold 11px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 3;
      ctx.fillStyle = ready ? "#c8ecff" : "rgba(190,215,240,0.85)"; ctx.strokeText(txt, x, hy + 19); ctx.fillText(txt, x, hy + 19);
      ctx.restore();
    }
    // 名字（自己：金色 + 头顶一个往下的箭头，好认）
    ctx.font = this.isMe ? "bold 12px system-ui,sans-serif" : "12px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = this.isMe ? "#f3d27a" : "rgba(230,225,245,0.85)";
    ctx.fillText(this.name, x, (this.overhead && !this.ko ? y - 121 : y - 96) - topUp); // 竞技场：名字在最上面，下面血条，再下面大招
    if (this.isMe && !this.ko) {
      const by = y - topUp - (this.overhead ? 136 : 116) + Math.sin(this.anim * 5) * 3;
      ctx.save(); ctx.fillStyle = "#f3d27a"; ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 8, by - 10); ctx.lineTo(x + 8, by - 10); ctx.lineTo(x, by); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    }
  }
}

// 木桩（站长叫它人偶）：只会挨打（可以开反击）。doll：打得到，但是不算对手，皮肤的小动作、第二套走路不躲它（见 duel）
export class Dummy extends Fighter {
  constructor(opts) { super(opts); this.infinite = true; this.doll = true; }
  /* 训练场：灵动普攻的小控制吃了几下（吃满 3 下就护住，后面只掉血不被打断）。0.6 秒没挨打重新算，字多留一会儿看得清 */
  drawFlinch(ctx, x, y) {
    const n = this.flinchN || 0, ago = this.anim - Math.max(this.flinchAt ?? -9, this.guardAt ?? -9); if (!n || ago > 1.6) return;
    const full = n >= FLINCH_MAX, col = full ? "#8ff3d0" : "#ffd27a"; ctx.save(); ctx.globalAlpha *= Math.min(1, (1.6 - ago) * 3); ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10,8,22,.75)"; ctx.fillStyle = col;
    const t = `小控制 ${n}/${FLINCH_MAX}` + (full ? " · 护住了" : ""); ctx.strokeText(t, x, y - 11); ctx.fillText(t, x, y - 11);
    for (let i = 0; i < FLINCH_MAX; i++) { ctx.beginPath(); ctx.arc(x + (i - (FLINCH_MAX - 1) / 2) * 12, y, 4, 0, 7); ctx.fillStyle = i < n ? col : "rgba(255,255,255,.22)"; ctx.fill(); }
    ctx.restore();
  }
  draw(ctx) {
    const x = this.x, y = this.y;
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(x, (this.ground ? this.y : this.world.ground) + 2, 22, 5, 0, 0, 7); ctx.fill();
    const jx = (this.jolt > 0 ? (this.joltDir || 1) * 7 * (this.jolt / 0.12) : 0) + (this.quake && this.fx && this.fx.stop > 0 ? Math.sin(performance.now() * 0.12) * this.quake : 0);
    const realCtx = ctx, po = pixBegin(this, x, y); if (po) ctx = po.ctx;
    ctx.save(); ctx.translate(x + jx, y); if (this.flashT > 0) ctx.filter = "brightness(1.8)";
    if (this.st === "hurt") ctx.rotate(Math.sin(this.t * 40) * 0.08 * Math.max(0, 1 - this.t * 2));
    ctx.fillStyle = "#6b4a2e"; ctx.fillRect(-5, -20, 10, 20);
    ctx.fillStyle = "#a07a4f"; ctx.beginPath(); ctx.roundRect(-16, -78, 32, 62, 8); ctx.fill();
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-16, -60); ctx.lineTo(16, -60); ctx.moveTo(-16, -36); ctx.lineTo(16, -36); ctx.stroke();
    ctx.fillStyle = "#c7a27a"; ctx.beginPath(); ctx.arc(0, -88, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-26, -58); ctx.lineTo(26, -58); ctx.stroke();
    ctx.restore();
    if (po) { ctx = realCtx; pixEnd(ctx, po); }
    ctx.font = "12px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(230,225,245,0.85)"; ctx.fillText(this.name, x, y - 108);
    joyOver(ctx, this, skinOf(this.char)); /* 木桩也会被逗笑 */
    this.drawFlinch(ctx, x, y + 40); /* 写在脚下：头上飘的字、数字太多，会挤在一起 */
    if (this.records > 0) (lampOn(this) ? lampRow : drawCandles)(ctx, this.records, x + 22, y - (lampOn(this) ? 124 : 118), this.anim); // 木桩也会显示被记下的蜡烛
  }
}

// 人机：每隔一小段时间“想一下”要做什么
export const BOT_LEVELS = {
  easy: { name: "简单", react: 0.33, dodge: 0.22, combo: 1, heavy: 0.12, skill: 0.42, reward: 10, sub: 0.25, spell: 0.25, iq: 0.22, description: "更主动靠近和出招，偶尔闪避，收招后有时间反打。" },
  normal: { name: "普通", react: 0.19, dodge: 0.48, combo: 2, heavy: 0.22, skill: 0.75, reward: 20, sub: 0.55, spell: 0.6, iq: 0.6, counter: 0.24, description: "更快贴身，会接两段普攻，偶尔在闪开后反打。" },
  hard: { name: "困难", react: 0.11, dodge: 0.72, combo: 3, heavy: 0.18, skill: 1, reward: 40, sub: 0.82, spell: 0.9, iq: 0.92, counter: 0.34, confirm: true, description: "普攻命中才续连段，会抓收招和落地，用重击打破绽，远程角色会避开墙角。" },
  abyss: { name: "归弃", react: 0.075, dodge: 0.9, combo: 3, heavy: 0.14, skill: 1, reward: 80, sub: 1, spell: 1, iq: 1, counter: 0.42, confirm: true, smart: true, description: "最快反应，有机会穿闪换边，闪完转身反打。会追击拉开的对手，留大招抓时机。" }
};
const TRAIN_BOT = { ...BOT_LEVELS.easy, react: 0.45, dodge: 0.12, heavy: 0.1, skill: 0.3, iq: 0.15 };
const EASY_HEAVY_BOT = { ...BOT_LEVELS.easy, react: 0.55, iq: 0 }; // 简单档的塞连斯（重剑）原来太强：反应慢一点、不挑时机（2026-12-12）
export class Bot {
  constructor(level, { training = false } = {}) {
    this.L = this.base = training ? TRAIN_BOT : (BOT_LEVELS[level] || BOT_LEVELS.normal);
    this.training = training;
    this.reset();
  }
  reset() {
    this.cd = 0;
    this.left = 0;
    this.finish = false;
    this.loopRolled = false;
    this.counterT = 0;
    this.lastDefendedAct = null;
    this.runDir = 0;
    this.portalEntry = null; this.portalUntil = 0;
  }
  dodgeIn(me, dir) {
    if (me.dodgeCd > 0 || me.constT > 0 || (!me.ground && me.airDash)) return false;
    me.press("dodgedir", [dir, 0]);
    const before = me.act;
    me.press("dodge", true);
    me.input.dodgeDir = null;
    if (me.act === before || me.st !== "dodge") return false;
    me.press("left", false);
    me.press("right", false);
    me.input.stepT = 0;
    this.left = 0;
    this.finish = false;
    return true;
  }
  meleeReach(me) {
    const move = me.mv(me.ground ? "l1" : "air");
    return Math.max(50, (move.rx || 75) - 4);
  }
  think(dt, me, opp) {
    if (me.ko || opp.ko) { me.press("left", false); me.press("right", false); return; }
    this.L = this.base === BOT_LEVELS.easy && !me.swift ? EASY_HEAVY_BOT : this.base;
    this.cd -= dt;
    { const k = Math.min(1, dt / 0.3); opp._vxS = opp._vxS == null ? (opp.vx || 0) : opp._vxS + ((opp.vx || 0) - opp._vxS) * k; } // 对手最近 0.3 秒的平均速度，给射箭预判用
    if (this.finish && me.st === "attack" && me.move !== "heavy" && this.left <= 0 && me.hitSet && me.hitSet.has(opp) && this.heavyFits(me, opp)) { this.finish = false; me.press("heavy", true); } // 收尾：最后一下普攻打中了、对手还在硬直里，马上接重击（重击出手前他缓不过来）
    if (me.st !== "attack") this.finish = false;
    if (!me.swift && me.heavyGap > 0) { if (!this.loopRolled) { this.loopRolled = true; me.heavyHeld = Math.abs(opp.x - me.x) < 150 && opp.st !== "dodge" && !opp.ko && Math.random() < 0.3 + 0.6 * (this.L.iq || 0); } }
    else { this.loopRolled = false; if (me.st !== "attack" && me.bot) me.heavyHeld = false; }
    const d = opp.x - me.x, ad = Math.abs(d), dir = Math.sign(d) || me.face;
    const dy = Math.abs(opp.y - me.y), aligned = dy < 85 && me.zOk(opp, 28);
    const ranged = me.char.style === "ranged" || me.char.tide, reach = me.char.tide ? TIDE.basicRange : ranged ? 430 : this.meleeReach(me); /* 2026-12-19 西蒙、潮琳普攻射程变短 */
    const stop = () => {
      me.press("left", false); me.press("right", false);
      if (!this.training) me.input.stepT = 0;
    };
    const go = (s) => { me.press(s > 0 ? "right" : "left", true); me.press(s > 0 ? "left" : "right", false); };
    if (this.counterT > 0) {
      if (me.st !== "dodge") this.counterT -= dt; // 闪避本身 0.33 秒，闪完才开始算反打时间（2026-12-12）
      if (!me.busy() && me.st !== "attack" && aligned && ad <= reach && !(opp.inv > 0)) {
        stop(); me.face = dir; this.counterT = 0;
        if (this.heavyFits(me, opp) && !(me.char.mend && me.patches > 0)) me.press("heavy", true);
        else { me.press("attack", true); this.left = this.L.combo - 1; this.finish = this.L.confirm; }
        return;
      }
    }
    // 高难近战确认上一击命中；远程按射程接箭，不等飞行中的箭命中。
    if (me.st !== "attack") this.left = 0;
    if (this.left > 0 && me.st === "attack" && /^l[12]$/.test(me.move) && me.t > 0.1 && !me.queued &&
        (!this.L.confirm || (aligned && ad <= reach + 28 && (ranged || me.hitSet?.has(opp))))) {
      me.press("attack", true);
      this.left--;
    }
    if (me.char.mend && botMend(me)) { me.press("heavy", true); me.press("heavy", false); return; } /* 普利斯：该缝补了 */
    if (me.char.guard && me.st === "block") { this.guardHold(dt, me, opp, ad, dir, stop); return; } // 高尔德举盾中：每帧看什么时候松手还一矛
    if (this.cd > 0) return;
    this.cd = this.L.react * rand(0.78, 1.22);
    if (me.char.wrath && botBreak(me) && Math.random() < 0.3 + 0.7 * (this.L.iq || 0)) { stop(); me.face = dir; me.skill(true); return; } /* 岩谷：被控制了，用止戈挣出来 */
    if (me.spell && me.spellCd <= 0 && Math.random() < this.L.spell && this.trySpell(me, opp, ad, dir)) return;
    const projectile = opp.waves.some((w) => {
      const dx = me.x - w.x;
      return Math.sign(dx) === Math.sign(w.dx || w.dir) && Math.abs(dx) < (this.L.confirm ? 220 : 145) &&
        Math.abs(me.y - 45 - w.y) < 62 && (!me.belt || w.z == null || Math.abs(w.z - me.z) < 40);
    });
    if (me.char.guard && this.guardStart(me, opp, ad, dir, aligned, projectile, stop)) return; // 高尔德：正面要挨打就举盾
    if ((opp.char.guard || opp.wallT > 0) && this.antiGuard(me, opp, ad, dir, stop, go)) return; // 打高尔德：盾 / 盾墙对着自己就绕后或者等
    // 岩心可以用恒定保护强化后的长收招，也可以挡住即将到达的攻击。
    if (me.char.stone && me.en >= 100 && !(me.constT > 0 || me.sealT > 0) && !me.busy() &&
        (projectile || (aligned && ad < 120 && (opp.threatening(150, me) ||
         (me.st === "attack" && me.empHit && me.t >= me.M.a1)))) &&
        Math.random() < .45 + .55 * this.L.iq) {
      me.skill(true); return;
    }
    if (projectile && Math.random() < this.L.dodge * 0.7 && this.dodgeIn(me, ranged ? -dir : dir)) {
      this.counterT = this.L.counter || 0;
      return;
    }
    const move = opp.st === "attack" ? (opp.M || opp.mv(opp.move)) : null;
    const danger = aligned && (move
      ? move.rx > 0 && opp.threatening(move.rx + (move.rush || 0) * 0.8 + 30, me) && opp.t + 0.17 >= move.a0
      : (opp.st === "skill" && ad < 175) || (opp.st === "chase" && opp.threatening(150, me))); // 藤希追云冲过来也要闪
    if (danger && this.lastDefendedAct !== opp.act && me.dodgeCd <= 0) {
      this.lastDefendedAct = opp.act;
      const roomBehind = dir > 0 ? me.x - 20 : me.world.width - 20 - me.x;
      const through = this.L.smart && ad < 85 && (roomBehind < 100 || Math.random() < 0.65);
      if (Math.random() < this.L.dodge && this.dodgeIn(me, through ? dir : -dir)) {
        this.counterT = this.L.counter && (this.L.confirm || Math.random() < 0.55) ? this.L.counter : 0;
        return;
      }
    }
    if (me.subst) { // 忍斗：挨打后反应一下，按难度决定要不要交替身
      if (me.hitT > 0 && me.hitT < 0.45 && !me._subRolled) { me._subRolled = true; if (me.subCd <= 0 && Math.random() < (this.L.sub || 0)) { me.dodge(); return; } }
      if (me.hitT <= 0) me._subRolled = false;
    }
    // 出招命中窗口结束后可接追云，不必等整套连击结束。
    if (me.char.wind && me.st === "attack" && me.t >= me.M.a1 &&
        this.tryChase(me, opp, ad, dir, stop)) return;
    if (me.char.wind && me.st === "attack" && !this.training) { if (this.runDir) go(this.runDir); return; } // 藤希：边跑边砍，不停下
    if (!this.training && (me.busy() || me.st === "attack") && me.st !== "burrow") {
      stop();
      return;
    }
    if (me.char.analyze && me.copyT > 0 && !(me.sealT > 0) && !me.busy() && (me.copyT < 1.2 || this.copyFits(me, opp, ad))) { stop(); me.face = dir; me.skill(true); return; } // 尘洛：复刻到手，挑时机放（快过期就直接放）
    const smart = this.L.confirm || Math.random() < this.L.iq;
    if (!me.char.stone && smart && me.en >= 100 && !(me.sealT > 0) && !me.busy()) { const u = this.wantUlt(me, opp, ad); if (u) { stop(); me.face = dir; me.skill(true); return; } if (u === false) { /* 时机不对：先攒着 */ } }
    else if (!me.char.stone && me.en >= 100 && !(me.sealT > 0) && ad < (me.char.burnSkill ? 170 : 420) && (!me.char.burnSkill || (opp.records || 0) >= 3) && Math.abs(opp.y - me.y) < 80 && Math.random() < this.L.skill) { stop(); me.face = dir; me.skill(true); return; }
    if (me.char.tide && !me.busy() && me.st !== "attack" && !(me.tideUltPool?.until >= me.anim) &&
        this.tideRoute(me, opp, ad, dir, go, stop)) return;
    if (me.belt) { // 平面模式：先对齐前后位置
      const dz = (opp.z || 0) - (me.z || 0);
      me.input.up = dz < -12; me.input.down = dz > 12;
      if (Math.abs(dz) > 22 && ad < 90) { stop(); return; }
    } else {
    if (opp.y < me.y - 60 && ad < 200 && me.ground && Math.random() < 0.6) { go(dir); me.press("jump", true); return; }
    if (me.y < opp.y - 60 && me.ground && Math.random() < 0.5) { me.press("down", true); return; }
    }
    if (opp.klass && !me.busy()) { const out = botHush(me, opp); if (out && Math.random() < 0.35 + 0.6 * (this.L.iq || 0)) { go(out); return; } } /* 在洛因的学堂里：先别动手，往外走 */
    if (me.char.burrow) { // 闲材：残血或者要挨打就遁地，在地下摸过去，到脸上钻出来顶人
      if (me.st === "burrow") { if (me.t > 0.25) { if (ad < 60 || (me.t > 1.1 && me.hp > me.max * 0.6) || me.t > BURROW_MAX - 0.3) { stop(); me.press("attack", true); } else go(dir); } return; }
      if (!(me.burrowCd > 0) && me.ground && !me.busy() && (me.hp < me.max * 0.45 || (opp.threatening(150, me) && me.dodgeCd > 0) || (ad > 260 && Math.random() < 0.25))) { stop(); me.press("heavy", true); return; }
      if (me.en >= 100 && ad < 180 && (opp.records || 0) >= 3) { stop(); me.skill(true); return; }
    }
    if (me.char.stone && me.ground && !me.busy() && me.st !== "attack" && aligned) {
      if (ad <= reach && !(opp.inv > 0 || opp.constT > 0) && !["burrow","dodge"].includes(opp.st)) {
        stop(); me.face = dir;
        if (me.en >= 100 && !(me.constT > 0 || me.sealT > 0)) me.skill(true);
        if (!(me.empT > 0 || me.empCd > 0) && Math.random() < .55 + .45*this.L.iq) {
          me.press("heavy",true); me.press("heavy",false);
        }
        me.press("attack",true); this.left = 0; this.finish = false;
        return;
      }
      if (me.constT > 0) { stop(); return; }
      if (ad > reach && ad < 230 && !(me.empCd > 0 || me.empT > 0) && Math.random()<this.L.iq) {
        me.press("heavy",true); me.press("heavy",false);
      }
    }
    if (me.char.wind && this.windThink(me, opp, ad, dir, go, stop)) return;
    if (me.char.king && this.kingThink(me, opp, ad, dir, aligned, stop, go)) return;
    if (me.char.lean && !me.char.lean.mute && botLean(me, opp, ad, dir, this.L.iq || 0, { stop, go })) return; /* 费尔：提灯、躲到影子后面、翻脸 */
    if (!this.training && this.minionThink(me, opp, ad, reach, stop)) return;
    if (ranged) {
      if (me.char.tide && me.tideUltPool?.until >= me.anim && !me.busy() && me.st !== "attack") { // 开渠后：对手正好在自己和水潭之间，就闪过去用连线打他
        const p = me.tideUltPool.pool;
        if ((opp.x - me.x) * (p.x - opp.x) > 0 && Math.abs(opp.y - me.y) < 60) { stop(); me.press("dodge", true); return; }
      }
      const retreatRoom = dir > 0 ? me.x - 20 : me.world.width - 20 - me.x;
      const minimum = me.char.purse ? 110 : this.L.confirm ? 205 : 235; /* 洛因跑不过人：不老往后退，站着弹 */
      if (me.char.purse && botCall(me, opp, this.L.iq || 0)) { stop(); me.face = dir; me.press("heavy", true); return; } /* 洛因：收账 */
      if (me.char.joy && botJoy(me, opp, ad, dir, this.L.iq || 0)) { stop(); return; } /* 喜灵：留杖、换位 */
      if (!me.char.tide && !me.char.joy && !me.char.purse && ad < 155 && me.ground && !(me.bsCd > 0) && Math.random() < (this.L.confirm ? 0.88 : 0.55)) {
        stop(); me.face = dir; me.press("heavy", true); return;
      }
      const wallSmart = this.L.confirm || me.char.tide; // 潮琳各档都不会一直往墙里退（2026-12-12）
      if (ad < minimum && (!wallSmart || retreatRoom > 100)) { go(-dir); return; }
      if (ad < 105 && wallSmart && retreatRoom <= 100 && this.dodgeIn(me, dir)) return;
      if (ad > reach) { go(dir); return; }
      if (this.L.confirm && (!aligned || opp.inv > 0) && ad > 145) { stop(); return; }
      stop(); me.face = dir; me.press("attack", true); this.left = this.L.combo - 1; return;
    }
    if ((opp.char.style === "ranged" || this.L.smart) && ad > 180 && ad < 450 && aligned &&
        Math.random() < this.L.dodge * 0.45 && this.dodgeIn(me, dir)) return;
    if (me.char.rush && !this.training && aligned && me.ground && !me.busy() && me.st !== "attack" && ad > reach && ad < me.mv("heavy").rx + me.char.rush.dist * 0.75 && !(opp.inv > 0) && !opp.threatening(230, me) && (this.heavyFits(me, opp) || Math.random() < 0.3 * (this.L.iq || 0))) { stop(); me.face = dir; me.press("heavy", true); return; } /* 未结：离得远一点就用突刺摸过去 */
    if (ad > (this.training ? 80 : reach)) { go(dir); return; }
    stop();
    if (!me.busy() && me.st !== "attack") me.face = dir;
    if (this.L.confirm && (!aligned || opp.inv > 0 || opp.st === "burrow")) return;
    if (me.char.lance && !me.busy() && me.st !== "attack" && botSpace(me, opp, ad, this.L.iq || 0)) { go(-dir); this.cd = 0.16; return; } /* 贝克：被贴住了，退开一步，让枪尖够得着 */
    if (me.char.scribe && ad < me.mv("heavy").rx - 6 && !opp.threatening(130, me) && botPen(me, opp, this.heavyFits(me, opp)) && Math.random() < 0.45 + 0.5 * (this.L.iq || 0)) { me.press("heavy", true); return; } /* 梅墨：书页攒够了就落笔 */
    if (me.char.notch && !opp.threatening(130, me) && botFlag(me, opp, ad, this.heavyFits(me, opp)) && Math.random() < 0.4 + 0.6 * (this.L.iq || 0)) { me.press("heavy", true); return; } /* 霍纳：插旗、拔旗横扫 */
    if (me.char.wrath && !opp.threatening(130, me) && Math.random() < botPlay(me, opp) * (0.4 + 0.6 * (this.L.iq || 0))) { me.press("heavy", true); return; } /* 岩谷：护盾好了，或者对面有盾、减伤多，就用戏刃 */
    if (smart) {
      if (this.heavyFits(me, opp) && !(me.char.mend && me.patches > 0)) me.press("heavy", true);          // 破绽够长：重击打满
      else if (!me.char.guard && !me.char.notch && !me.char.lean && !(me.char.mend && me.patches > 0) && !(me.char.scribe && me.pages > 0) && !opp.threatening(150, me) && Math.random() < this.L.heavy) me.press("heavy", true); // 对手没在出招：照常偶尔直接重击
      else { me.press("attack", true); this.left = this.L.combo - 1; this.finish = !(me.char.autoWave && me.hReady > 0) && !opp.threatening(150, me); } // 普攻起手，打中了再用重击收尾
    }
    else if (!me.char.guard && !me.char.notch && !me.char.lean && !(me.char.mend && me.patches > 0) && !(me.char.scribe && me.pages > 0) && Math.random() < this.L.heavy) me.press("heavy", true);
    else { me.press("attack", true); this.left = this.L.combo - 1; }
    if (!this.L.confirm && Math.random() < 0.08) go(-dir);
  }
  // 高尔德：对手在正面出招、箭飞过来 → 举盾（转过去对着他）
  guardStart(me, opp, ad, dir, aligned, projectile, stop) {
    if (me.guardCd > 0 || me.busy() || me.st === "attack" || (!me.ground && !me.belt) || opp.ko) return false;
    const OM = opp.st === "attack" ? (opp.M || opp.mv(opp.move)) : null;
    const melee = aligned && OM && !OM.shoot && OM.rx > 0 && opp.threatening(OM.rx + 40, me) && opp.t <= OM.a1 && Math.sign(me.x - opp.x) === opp.face;
    const big = aligned && ((opp.st === "skill" && ad < 200) || (opp.st === "chase" && opp.threatening(170, me)));
    const shot = (projectile && ad > 140) || (opp.char.tide && (opp.tideShots || []).length > 0 && ad > 140 && aligned);
    const close = aligned && ad < 105 && opp.st !== "block" && !(opp.inv > 0) && Math.sign(me.x - opp.x) === opp.face && Math.random() < (0.12 + 0.22 * (this.L.iq || 0)); /* 贴脸了：有时先举盾等对面出手 */
    if (!(melee || big || shot || close)) return false;
    if (!close && Math.random() > 0.35 + 0.5 * (this.L.iq || 0)) return false;
    stop(); me.face = dir; me.press("heavy", true); this.blockT = 0; this.blockLen = rand(0.9, 1.7);
    return true;
  }
  // 举盾中：对手打完了、绕到背后了、举太久了 → 松手还一矛
  guardHold(dt, me, opp, ad, dir, stop) {
    stop(); this.blockT = (this.blockT || 0) + dt;
    const behind = Math.sign(opp.x - me.x) !== me.face && ad > 12;
    const OM = opp.st === "attack" ? (opp.M || opp.mv(opp.move)) : null;
    const busyOpp = (OM && opp.t <= OM.a1 + 0.02) || opp.st === "skill" || opp.st === "chase";
    const inReach = ad < 112 && me.zOk(opp, 40);
    const done = this.blockT > 0.18 && !busyOpp && (inReach || this.blockT > 0.7);
    if (behind || done || this.blockT > this.blockLen + (me.stored > 20 ? 0.4 : 0)) { if (behind && !me.belt) me.face = dir; me.press("heavy", false); }
  }
  // 打高尔德：举盾 / 盾墙正对着自己时别硬打——聪明的闪到他背后，不然退开等
  antiGuard(me, opp, ad, dir, stop, go) {
    const side = Math.sign(me.x - opp.x) || -dir;
    const wall = opp.wallT > 0 && side === opp.wallDir, block = opp.st === "block" && side === opp.face;
    if (block && !wall && me.char.wrath && (isHot(me) || !opp.threatening(130, me)) && ad < 100) return false; /* 岩谷：真伤砍得穿举盾，不用绕 */
    if (!(wall || block) || me.busy() || me.st === "attack" || me.char.tide) return false;
    if (Math.random() > 0.25 + 0.65 * (this.L.iq || 0)) return false;
    if (ad < 120 && me.dodgeCd <= 0 && me.ground && Math.random() < 0.35 + 0.6 * (this.L.iq || 0) && this.dodgeIn(me, dir)) { this.counterT = this.L.counter || 0.2; return true; } // 闪过去到背后
    const room = dir > 0 ? me.x - 30 : me.world.width - 30 - me.x;
    if (ad < 170 && room > 60) { go(-dir); return true; }
    stop(); return true;
  }
  // 凯里：手下离得远、对手贴上来（或者血少）就号令把手下叫回身边护驾；没手下时照常普攻攒人心
  kingThink(me, opp, ad, dir, aligned, stop, go) {
    const L = kingLoyal(me), n = L.length, away = L.filter((m) => Math.abs(m.x - me.x) > 150 || (me.belt && Math.abs(m.z - (me.z || 0)) > 50)).length;
    const danger = ad < 200 || opp.threatening(240, me) || me.hp < me.max * 0.4 && ad < 320;
    if (me.cmdCd <= 0 && away >= 1 && danger && opp.st !== "burrow" && Math.random() < 0.35 + 0.5 * (this.L.iq || 0)) { stop(); me.face = dir; me.press("heavy", true); return true; }
    if (n >= 2 && Math.random() < 0.4 + 0.5 * (this.L.iq || 0)) { // 手下够多：站在手下后面，让手下去打（被贴脸、对手在出招就往后退）
      const room = dir > 0 ? me.x - 30 : me.world.width - 30 - me.x;
      if (ad < 170 && room > 90 && !me.busy() && me.st !== "attack" && opp.threatening(170, me)) { go(-dir); return true; }
    }
    return false;
  }
  // 对面是凯里：手下挡在前面、离得比本人近，就先砍手下（聪明的更常这么做）
  minionThink(me, opp, ad, reach, stop) {
    const list = (opp.minions || []).concat(opp.shade || []).filter((m) => !m.ko && !m.traitor && !m.safe() && (!me.belt || Math.abs(m.z - (me.z || 0)) < 26) && Math.abs(m.y - me.y) < 80);
    if (!list.length || me.char.style === "ranged" || me.char.tide) return false;
    const m = list.reduce((a, b) => (Math.abs(b.x - me.x) < Math.abs(a.x - me.x) ? b : a)), md = Math.abs(m.x - me.x);
    if (md > reach || (ad <= reach && Math.random() < 0.6) || Math.random() > 0.3 + 0.5 * (this.L.iq || 0)) return false;
    stop(); me.face = Math.sign(m.x - me.x) || me.face; me.press("attack", true); this.left = this.L.combo - 1; this.finish = false; return true;
  }
  tryChase(me, opp, ad, dir, stop) {
    if (me.chaseCd > 0 || me.busy() || (!me.ground && !me.belt) ||
        opp.inv > 0 || opp.constT > 0 || ["dodge","burrow"].includes(opp.st)) return false;
    const W = me.char.wind, ride = me.rideT > 0, w = ride ? 100 : me.wind || 0;
    const reach = W.chaseMin + (W.chaseMax-W.chaseMin)*w/100;
    const gap = Math.hypot(ad, me.belt ? opp.z-me.z : 0);
    if (Math.abs(opp.y-me.y-me.dzY(opp)) >= 70 || gap > reach-8) return false;
    const wall = dir>0 ? me.world.width-20-opp.x : opp.x-20;
    const open = ["stun","hurt","land","aim","skill"].includes(opp.st) ||
      (opp.st==="attack" && opp.t>(opp.M||opp.mv(opp.move)).a1);
    const priority = ride || w>=70 || wall+gap<reach+20 || opp.hp<=W.chaseDamage;
    if (!priority && !open && gap>95 && w<40) return false;
    if (!priority && Math.random()>.4+.55*this.L.iq) return false;
    stop(); me.face=dir; me.press("heavy",true); me.press("heavy",false);
    if (me.st!=="chase") return false;
    this.runDir=dir; this.left=0; return true;
  }
  windThink(me, opp, ad, dir, go, stop) {
    if (this.tryChase(me,opp,ad,dir,stop)) return true;
    const w=me.wind||0;
    if (me.busy()) return false;
    // 来回穿：朝对手跑过去，够得着就边跑边砍，穿过去跑开一段再掉头（一直在跑，风势不掉）
    const room = (d) => d > 0 ? me.world.width - 20 - me.x : me.x - 20;
    if (!this.runDir) this.runDir = dir;
    if (this.runDir !== dir && (ad > 230 + 60 * (1 - w / 100) || room(this.runDir) < 70)) this.runDir = dir; // 跑过头了：掉头
    if (this.runDir === dir && room(dir) < 40 && ad > 200) this.runDir = -dir;
    go(this.runDir);
    if (me.st !== "attack" && this.runDir === dir && ad <= this.meleeReach(me) + 10 && !(this.L.confirm && opp.inv > 0)) { me.press("attack", true); this.left = this.L.combo - 1; this.finish = false; }
    return true;
  }
  // 先在对手身后放出口，再在自己脚边布入口。只通过正常踩潭触发传送。
  tideRoute(me, opp, ad, dir, go, stop) {
    if (!me.ground || me.tideShift>0) return false;
    const pools=me.tidePools.filter(p=>p.life>.35);
    const cast=!(me.tideCastCd>0) && !me.tideShots.some(s=>s.heavy);
    const radius=me.belt?TIDE.beltRadius:TIDE.radius;
    if (pools.length<2) {
      this.portalEntry=null;
      if (!cast || ad>TIDE.poolRange || !me.zOk(opp,60) || Math.abs(opp.y-me.y)>95) return false;
      const first=pools[0];
      const near=first && Math.abs(first.x-me.x)<radius*2;
      let x=!first || near ? opp.x+dir*78 : me.x;
      if (near && Math.abs(x-first.x)<radius*2) x=me.x-dir*230;
      const point=me.tideSurface([x,x===me.x?me.y:opp.y],undefined,me.tideCastBounds());
      if (!point || (first && Math.abs(point.x-first.x)<radius*1.5)) return false;
      stop(); me.fireTide(true,point); return true;
    }
    if (me.tideWarpCd>0) return false;
    const hurt=me.tideHurt.some(h=>me.anim-h.at<=TIDE.rewindWindow && h.dmg>0) && me.hp<me.max;
    const line=(opp.x-pools[0].x)*(opp.x-pools[1].x)<=0 && me.zOk(opp,55) && Math.abs(opp.y-me.y)<85;
    const distance=p=>Math.hypot(me.x-p.x,me.belt?me.z-p.z:0);
    let entry=this.portalEntry;
    if (!pools.includes(entry) || me.anim>=this.portalUntil) {
      entry=pools.filter(p=> {
        const exit=pools.find(q=>q!==p);
        const escape=ad<190 && Math.abs(exit.x-opp.x)>ad+65;
        return (me.belt || Math.abs(p.y-me.y)<=16) && distance(p)<340 &&
          (escape || line || hurt || (ad>350 && Math.abs(exit.x-opp.x)<ad-120));
      }).sort((a,b)=>distance(a)-distance(b))[0];
      this.portalEntry=entry; this.portalUntil=me.anim+1.6;
    }
    if (!entry) {
      // 对方离开两潭之间时，重铺最旧的水潭。
      if (cast && !line && ad<350 && Math.abs(opp.x-pools[1].x)>100 && me.zOk(opp,55)) {
        me.fireTide(true,{x:opp.x+Math.sign(opp.x-pools[1].x)*75,y:opp.y}); return true;
      }
      return false;
    }
    const dx=entry.x-me.x, dz=me.belt?entry.z-me.z:0;
    if (me.belt) { me.input.up=dz<-12; me.input.down=dz>12; }
    if (Math.abs(dx)<=radius && Math.abs(dz)<=TIDE.beltDepth) {
      if (me.tideGate) {
        const away=Math.sign(-dx)||-dir;
        go(entry.x+away*(radius+12)<20 || entry.x+away*(radius+12)>me.world.width-20 ? -away : away);
      } else stop();
    } else if (Math.abs(dx)>radius*.5) go(Math.sign(dx));
    else stop();
    return true;
  }
  heavyFits(me, opp) {
    if (me.char.stone || me.char.burrow || me.char.wind || me.char.king || me.char.guard || me.char.lean || me.char.style === "ranged" || opp.inv > 0 || opp.armorT > 0 || opp.ko || (me.char.analyze && me.grabCd > 0)) return false;
    const H = me.mv("heavy"), d = Math.abs(opp.x - me.x);
    if (d > H.rx + (H.step || 0) * 0.6 + (H.rush || 0) * 0.8 + 10 || Math.abs(opp.y - me.y) > 90 || (me.belt && !me.zOk(opp, 30))) return false;
    if (opp.st === "stun") return true;
    if (opp.st === "hurt") return opp.t + H.a0 < 0.34;
    if (opp.st === "aim") return true;
    if (opp.st === "land" && !opp.swift) return true;
    if (opp.st === "attack") { const OM = opp.M || opp.mv(opp.move); return opp.t > OM.a1 && OM.t - opp.t > H.a0; }
    return false;
  }
  // 人机放大招的时机：true = 现在放，false = 先攒着
  wantUlt(me, opp, ad) {
    if (opp.ko || opp.inv > 0 || opp.st === "burrow") return false;
    const C = me.char, low = me.hp / me.max, dy = Math.abs(opp.y - me.y);
    const OM = opp.st === "attack" ? (opp.M || opp.mv(opp.move)) : null;
    const open = opp.st === "stun" || opp.st === "hurt" || opp.st === "land" || (OM && opp.t > OM.a1) || opp.st === "aim";
    if (C.lean) return botTurn(me, opp, ad, low); /* 费尔·倒戈 */
    if (C.mend) return botRobe(me, opp, ad, low); /* 普利斯·百衲衣 */
    if (C.analyze) return me.copyT > 0 ? this.copyFits(me, opp, ad) : !!me.copyKind(opp.char); // 尘洛·复刻：先复刻下来，再挑时机放
    if (C.sealSkill) { // 乐尼·破魔：对手大招快满了就封掉；贴脸又抓到破绽就顺便震一下
      if (opp.en >= 75) return true;
      return ad < 160 && dy < 120 && open && me.zOk(opp, 60);
    }
    if (C.lifeSkill) { // 未结：第二条命一满就存；之后的强化等贴脸再开
      if (!me.lifeUsed) return !opp.threatening(180, me);
      return ad < 130 && (open || !opp.threatening(150, me));
    }
    if (C.burnSkill) { // 闲材·焚卷：蜡烛够多、人在火圈里才烧
      const n = opp.records || 0; if (ad > 185 || dy > 140 || !me.zOk(opp, 60) || n < 2) return false;
      return n >= 5 || (n >= 3 && (open || low < 0.45 || opp.hp < opp.max * 0.3)) || (n >= 2 && low < 0.25);
    }
    if (!me.swift) { // 塞连斯·霸体：要对砍、对面要出招 / 放大招、或者自己残血时开
      return ad < 150 && (opp.threatening(170, me) || opp.en >= 100 || low < 0.5 || open);
    }
    if (C.tide) return ad <= TIDE.ultRange && dy < 85;
    if (C.notch) return botStand(me, opp, ad, dy, low, open); /* 霍纳·站出来 */
    if (C.lance) return botGuardCity(me, opp, ad, dy, open); /* 贝克·城还在 */
    if (C.scribe) return botRewrite(me, low); /* 梅墨·凭记忆重写 */
    if (C.wrath) return botJudge(me, opp, ad, dy, open); /* 岩谷·止戈 */
    if (C.guard) return ad < 320 && dy < 100 && (opp.threatening(230, me) || opp.st === "skill" || opp.st === "aim" || opp.st === "chase" || low < 0.4 || ((opp.char.style === "ranged" || opp.char.tide) && ad < 600)); // 高尔德·护到最后：要挨打、被远程点、残血时立墙
    if (C.king) return dy < 120 && ((kingLoyal(me).length < 2 && ad < 520) || ad < 250 || low < 0.35); // 凯里·称王：手下少了或者贴脸就开
    if (C.wind) return (me.wind || 0) >= 85 && ad < 450 && dy < 80; // 藤希·乘风：先跑满再开
    if (C.purse) return botClass(me, opp, ad, dy, low); /* 洛因·开课 */
    if (C.joy) return botLaugh(me, opp, ad, dy, low, open); /* 喜灵·哄堂大笑 */
    if (C.style === "ranged") { // 西蒙·放不下的一箭：闪避躲不掉——专打正在闪的人；被贴脸时用来震开逃命；能收人头就收
      const kill = opp.hp + (opp.barrier || 0) <= me.atkV * 2.8;
      return opp.st === "dodge" || (ad < 170 && (opp.threatening(190, me) || low < 0.45)) || (kill && ad < 900) || (open && ad < 600);
    }
    return ad < 420 && dy < 80 && (open || Math.random() < 0.5);
  }
  // 尘洛：复刻来的大招什么时候放
  copyFits(me, opp, ad) {
    if (opp.ko || opp.st === "burrow") return false;
    const k = me.copyKind(me.copyChar), dy = Math.abs(opp.y - me.y);
    if (k === "seal") return opp.en >= 60 || (ad < 160 && dy < 120);
    if (k === "life") return !me.copyLifeUsed || (ad < 140 && dy < 90);
    if (k === "burn") return ad < 185 && dy < 140 && !(opp.inv > 0);
    if (k === "stone") return opp.threatening(170, me) || opp.st === "aim" || (opp.st === "skill" && ad < 300) || me.hp < me.max * 0.3;
    if (k === "rewrite") return botCopyRewrite(me);
    if (k === "stand") return ad < NOTCH_DEF.ultR - 12 && dy < 100 && !(opp.inv > 0);
    if (k === "judge") return ad < WRATH_DEF.reach - 12 && dy < 80 && !(opp.inv > 0);
    if (k === "oath") return ad < 125 && dy < 80 && !(opp.inv > 0);
    if (k === "bow") return dy < 220 && ad < 900;
    if (k === "tide") return ad <= 260 && dy < 60 && !(opp.inv > 0);
    if (k === "wind") return ad < 500;
    if (k === "king") return ad < 450 && dy < 120;
    if (k === "turn") return ad < 480 && dy < 160;
    if (k === "robe") return me.hp < me.max * 0.7 || opp.threatening(200, me);
    if (k === "joy") return ad < 400 && dy < 240 && !(opp.inv > 0);
    if (k === "guard") return opp.threatening(210, me) || opp.st === "aim" || opp.st === "skill" || (opp.char.style === "ranged" && ad > 200);
    return ad < 150 && dy < 100;
  }
  // 人机用六生相：看情况放，放出去了返回 true
  trySpell(me, opp, ad, dir) {
    const S = me.spell, low = me.hp / me.max, near = ad < 180 && Math.abs(opp.y - me.y) < 100 && me.zOk(opp, 40);
    const cast = (face, vec) => { if (face && me.st !== "attack") me.face = face; if (vec) me.spellVec = vec; return me.castSpell(); };
    if (S === "ai") { // 被控了就解；对手大招 / 怒·崩快好了、人又在旁边，就提前开
      if (me.st === "stun" || (me.st === "hurt" && me.t > 0.08) || me.sealT > 2) return cast();
      const danger = ad < 220 && (opp.en >= 100 || (opp.spell === "nu" && opp.spellCd <= 0) || opp.st === "aim");
      return danger && Math.random() < 0.35 && cast();
    }
    if (me.st === "hurt" || me.st === "stun") return false;
    if (S === "xi") {
      if (ad > 330 && me.ground) return cast(dir, [dir, 0]);                                  // 追人
      if (low < 0.3 && opp.threatening(150, me)) return cast(0, [-dir, 0]);                   // 逃命
      return false;
    }
    if (S === "si") {
      const incoming = opp.waves.some((w) => Math.sign(me.x - w.x) === Math.sign(w.dx || w.dir) && Math.abs(me.x - w.x) < 520 && Math.abs(me.x - w.x) > 110);
      return (incoming || opp.st === "aim" || (low < 0.5 && ad > 120 && ad < 260 && Math.random() < 0.4)) && cast(dir); // 挡波，或残血时隔开对手
    }
    if (S === "nu") return near && !(opp.inv > 0) && (opp.hp <= opp.max * 0.1 + me.atkV * 2 || Math.random() < 0.3) && cast(dir);
    if (S === "kong") { if (low >= 0.5) return false; return (ad < 160 ? opp.threatening(160, me) : ad > 260) && cast(dir); }
    if (S === "jing") return low < 0.4 && cast();
    return false;
  }
}
leanTools({ Fighter, Bot, LV: BOT_LEVELS }); /* 费尔的影子就是一个真的角色，由电脑来走位出招 */
