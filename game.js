import { drawFlying } from "./luoyin.js?v=1798876846";
import { settle } from "./tune.js?v=1798876846";
import { NUM, numText, drawNum, healLabel, kindOf, owed, paid, watchHp } from "./nums.js?v=1798876846"; /* 伤害数字 */
import { classicBody, classicArm, classicWeapon, classicBow, classicStrike } from "./classic.js?v=1798876846";
import { hasStrike, strikeOf, strikeFx, ownSlash } from "./strikes.js?v=1798876846";
import { hasHold, holdOf, leftAt } from "./holds.js?v=1798876846";
import { classicShield, classicShieldFront } from "./gaoerde.js?v=1798876846";
import { REGIONS, REGION_NAME, loadCity, drawRegionBG, drawRegionPlat, cityRoad, drawStructs, drawPortal } from "./city.js?v=1798876846";
import { cityTheme, cryptTheme } from "./theme-gen.js?v=1798876846";
import { randomCastle } from "./room-gen.js?v=1798876846";
import { hitProps, drawProps } from "./props.js?v=1798876846";
import { CASTLE_LEVELS, castleLevel, castleDepth, castleTick, spikeUp } from "./castle-maps.js?v=1798876846";
import { LOST } from "./lost-city.js?v=1798876846"; /* 遗落王城：城堡地宫之后的第七关（机关、地下水、密室） */
import { vista, paving, zenith } from "./vistas.js?v=1798876846";
import { districts, road, obstacle, drawRoad, additions, wave, cast, drawNewFoe } from "./night-road.js?v=1798876846";
import { drawArrow, arrowBurst, drawBowFx, drawGrudge } from "./simon-fx.js?v=1798876846";
import { keyAction } from "./keybinds.js?v=1798876846";
import { shakeMul, lungeOn } from "./settings.js?v=1798876846";
// 《不死长夜》横版格斗
// 电脑：A/D 或 ←/→ 移动，W/↑/K 跳，J 轻攻击（三连），L 重击，U 技能，I/Shift 闪避
// 手机：屏幕按钮
import { REWARDS, DAWN, canDodgeAtk } from "./characters.js?v=1798876846";
import { sfx } from "./sfx.js?v=1798876846";
import { addLayer, setBase, tickShield, absorb } from "./shield.js?v=1798876846";
import { PLUNGE_DAMAGE, HEAVY_GAP, BURROW_SPD, BURROW_MAX, HOVER_MAX, BS_KB_CD, BS_CD } from "./fighter.js?v=1798876846";
import { holdAttack } from "./controls.js?v=1798876846";
import { drawRig, ultimatePose, drawOathImpact, OATH_IMPACT_AT, WAVE_M } from "./rig.js?v=1798876846";
import { skinOf, tintOf, isLimited } from "./skins.js?v=1798876846";
import { drawFx } from "./fx.js?v=1798876846";
import { pixBegin, pixAgain, pixEnd, PX_HERO, animNew } from "./pixel.js?v=1798876846";
import { weiyuanBoss } from "./boss-weiyuan.js?v=1798876846";
import { tipStar } from "./beike.js?v=1798876846";
import { snap8, dashPose, drawGhost, multiSplit, TANK_REC, aimStrike, lungeClock, lungeStep, rushMv, rushStep, comboMv, segOf, slamArmor, twinMv, beatOf, beatWait, beatDue } from "./moves.js?v=1798876846";
import { ride, mount, foam } from "./cloud.js?v=1798876846";
import { heroKit } from "./game-heroes.js?v=1798876846"; /* 岩心、潮琳、藤希、尘洛、凯里、高尔德在闯关里的机制 */
import { bareHand, drawBall, joyPop } from "./xiling.js?v=1798876846";
import { hareUnder, hareOver, hareHit, hareMound, lampRow, soilOf } from "./winter-hare-fx.js?v=1798876846"; /* 闲材的「雪兔」 */
import { auroraBack, auroraUnder, auroraOver, auroraHit, auroraWave, sealMark, glowOf } from "./winter-aurora-fx.js?v=1798876846"; /* 乐尼的「极光」 */
import { flashOn, flashOff } from "./flash.js?v=1798876846"; /* 挨打闪白 */
import { sledUnder, sledOver } from "./winter-sled.js?v=1798876846"; /* 喜灵「糖霜」的闪避：雪橇 */
import { candyBack, candyUnder, candyOver, candyLight } from "./winter-candy-fx.js?v=1798876846"; /* 喜灵的「糖霜」 */
import { lambBack, lambUnder, lambOver, lambHit } from "./winter-lamb-fx.js?v=1798876846"; /* 普利斯的「暖绒」 */
import { deerBack, deerUnder, deerOver, deerHit, skis, deerLight } from "./winter-deer-fx.js?v=1798876846"; /* 藤希的「鹿铃」：牵着的驯鹿 */
import { harvestBack, harvestUnder, harvestOver, harvestHit } from "./harvest-yangu-fx.js?v=1798876846"; import { harvestPose } from "./harvest-yangu-moves.js?v=1798876846"; /* 岩谷的「丰年」 */
import { ramBack, ramUnder, ramOver, ramHit } from "./newyear-gaoerde-fx.js?v=1798876846"; /* 高尔德的「守岁」 */
import { fwBack, fwUnder, fwOver, fwHit } from "./newyear-weijie-fx.js?v=1798876846"; /* 未结的「烟花」 */
import { wickBack, wickUnder, wickOver, wickHit, wickLight } from "./lantern-fx.js?v=1798876846"; /* 未结的「灯芯」 */
import { bloomBack, bloomUnder, bloomOver, bloomHit, bloomWave } from "./bloom-selians-fx.js?v=1798876846"; /* 塞连斯的「花开」 */
import { thiefBack, thiefUnder, thiefOver, thiefBed, thiefHit, thiefStep, thiefPose } from "./thief-chenluo-fx.js?v=1798876846"; /* 尘洛的「怪盗」 */
import { koiPools, koiWater, koiBack, koiUnder, koiBed, koiOver, koiHit, koiSink } from "./koi-chaolin-fx.js?v=1798876846"; import { koiPose } from "./koi-chaolin-moves.js?v=1798876846"; /* 潮琳的「锦鲤」 */
import { lavaBack, lavaUnder, lavaOver, lavaShell, lavaHit } from "./lava-yanxin-fx.js?v=1798876846"; import { lavaPose } from "./lava-yanxin-moves.js?v=1798876846"; /* 岩心的「熔岩」 */
import { boxBack, boxUnder, boxOver, boxHit, boxWave, boxSeal } from "./box-lenie-fx.js?v=1798876846"; import { boxPose } from "./box-lenie-moves.js?v=1798876846"; /* 乐尼的「纸箱骑士」 */
import { kiteBack, kiteUnder, kiteOver, kiteHit } from "./kite-beike-fx.js?v=1798876846"; import { kitePose } from "./kite-beike-moves.js?v=1798876846"; /* 贝克的「纸鸢」 */
import { feitieBack, feitieUnder, feitieOver, feitieHit, feitiePose, feitieLight } from "./feitie-fx.js?v=1798876846"; /* 闲材的「飞帖」 */
import { shadowBack, shadowUnder, shadowOver, shadowHit, shPose, shadowLight } from "./shadow-meimo-fx.js?v=1798876846"; /* 梅墨的「皮影戏」 */
import { voyageBack, voyageUnder, voyageOver, voyageHit } from "./voyage-huona-fx.js?v=1798876846"; /* 霍纳的「远航」 */
import { yxBack, yxUnder, yxOver, yxHit, yxPose, yxLight } from "./yuanxiao-feier-fx.js?v=1798876846"; /* 费尔的「元宵」 */
import { pdBack, pdUnder, pdOver, pdHit, pdPose, thrown, warePal } from "./peddler-luoyin-fx.js?v=1798876846"; /* 洛因的「货郎」 */
import { starBack, starUnder, starShots, starOver, starHit, starAim, starCharge } from "./star-ximeng-fx.js?v=1798876846"; import { starPose } from "./star-ximeng-moves.js?v=1798876846"; /* 西蒙的「追星」 */
import { parBack, parUnder, parOver, parHit } from "./newyear-kairi-fx.js?v=1798876846"; /* 凯里的「拜年队」 */
import { GENERIC, COMBOS, FILLERS, descOf } from "./talents.js?v=1798876846"; /* 天赋：有哪些 */
import { boonKit } from "./boons.js?v=1798876846"; /* 天赋：拿到以后真正干活的 */
/* 玩家玩的老街区（2026-12-26）：一夜 20 分钟、大街、新怪 */
import { SPECIES, foeKit, infoOf } from "./foes.js?v=1798876846";
import { makeStreet, ownStreet, streetKit } from "./street.js?v=1798876846";
import { lightKit } from "./lights.js?v=1798876846";
import { debrisKit } from "./debris.js?v=1798876846";
import { nightKit } from "./night.js?v=1798876846";


// hooks.mode: "normal"（十夜通关）| "endless"（无尽）| "hard"（困难，源晶 ×3）| "abyss"（归弃，源晶 ×10）| "weiyuan"（直接打伪源）
export function createGame(canvas, char, hooks = {}) {
  settle(); /* 站长刚改的数值：新的一局才换上 */
  let MODE = hooks.mode || "normal"; /* 通关以后带着天赋继续，会换成别的难度（goOn） */
  const LV = hooks.level || null; /* 剧情模式的一段关卡（story-levels.js）：固定地图、没有夜和怪，过关条件和机关都由关卡自己管 */
  const BIG = !LV && MODE !== "weiyuan"; /* 老街区走新规矩（night.js 管一夜 20 分钟，难度也在那边）；S.big 是这一局真的在走 */
  /* hp / dmg 只给站长的其他地图、单独挑战伪源用；gem 是源晶倍率，哪里都算 */
  const hardOf = (id) => ({ hard: { hp: 1.45, dmg: 1.35, gem: 3 }, abyss: { hp: 2.2, dmg: 1.8, gem: 10 } })[id] || { hp: 1, dmg: 1, gem: 1 };
  let HARD = hardOf(MODE);
  let LAST_NIGHT = MODE === "endless" ? Infinity : 10; // "weiyuan"：直接打伪源（算第 10 夜）
  let ctx = canvas.getContext("2d"); // let：像素风时会临时换成小画布
  let W = 0, H = 0, dpr = 1, GROUND = 0, WORLD = 1600, BASEG = 0, DEPTH = 0; /* BASEG：屏幕上的地面高度；DEPTH：往下挖的关卡多出来的深度（GROUND = BASEG + DEPTH，是最底下那层） */
  const layerH = () => Math.round(Math.max(150, Math.min(190, BASEG * 0.45)));
  const castle = () => S && S.region === "castle" && S.route; /* 城堡地宫：六张固定地图（站长画的六张图，每张一关） */
  const cmap = () => { /* castleIdx < 0：随机地宫（room-gen.js），同一夜同一个尺寸只生成一次 */
    if (S.castleIdx >= 0) return castleLevel(S.castleIdx || 0, layerH());
    const k = S.castleIdx + "|" + S.seed + "|" + S.night + "|" + layerH();
    if (S._rk !== k) { S._rk = k; S._rmap = (S.castleIdx === -2 ? cityTheme : S.castleIdx === -3 ? cryptTheme : randomCastle)(layerH(), S.seed * 31 + S.night * 7919, S.night); } /* -2：主题地图·新分城（theme-gen.js） */
    return S._rmap;
  };
  const deepOf = () => (S && S.deep ? (castle() ? castleDepth(cmap(), BASEG) : layerH() * 2) : 0);
  const routeW = () => (castle() ? Math.max(cmap().W, W) : Math.max(7000, Math.min(W * 7, 9000))); /* 新分城 / 地宫：大约是以前的两倍多，一张图要走几分钟 */
  let raf = 0, last = 0, running = false, paused = false;
  const input = { left: false, right: false, ax: 0, ay: 0, up: false, down: false }; // ax/ay：摇杆方向；up/down：键盘 W/S
  let S = null; // 一局的全部状态

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const C = char.colors, ST = char.stats;

  // ---------------- 招式表 ----------------
  // t: 总时长  a0/a1: 判定开始/结束  rx: 向前距离  ry: 高度  dmg: 伤害倍率  kb/up: 击退
  const MOVES = {
    l1: { t: 0.26, a0: 0.07, a1: 0.15, rx: 74, ry: 70, dmg: 0.8, kb: 90, up: 0, step: 60, energy: 6 },
    l2: { t: 0.26, a0: 0.07, a1: 0.15, rx: 74, ry: 70, dmg: 0.8, kb: 90, up: 0, step: 60, energy: 6 },
    l3: { t: 0.42, a0: 0.12, a1: 0.22, rx: 92, ry: 90, dmg: 1.5, kb: 280, up: 300, step: 120, energy: 10 },
    l4: { t: 0.48, a0: 0.14, a1: 0.26, rx: 120, ry: 100, dmg: 2.2, kb: 380, up: 120, step: 160, energy: 12 },
    air: { t: 0.3, a0: 0.04, a1: 0.2, rx: 70, ry: 90, dmg: 0.9, kb: 120, up: 80, step: 0, energy: 6 },
    dash: { t: 0.28, a0: 0.0, a1: 0.24, rx: 96, ry: 84, dmg: 1.2, kb: 0, up: 0, step: 0, energy: 8 },   // 闪攻：普攻 1.5 倍，整段冲刺都有判定
    heavy: { t: 0.58, a0: 0.3, a1: 0.4, rx: 104, ry: 100, dmg: 2.4, kb: 420, up: 220, step: 40, energy: 12 },
    skill: { t: 0.5 }
  };

  // ---------------- 天赋（每清一夜三选一，一局内叠加）----------------
  /* 名单在 talents.js，效果在 boons.js。hooks.extraBless：这个角色解锁了的职业、角色天赋；hooks.talents：站长开局直接带的 */
  const POOL = [...GENERIC, ...(hooks.extraBless || [])], TAL = {};
  for (const b of [...(hooks.talents || []), ...POOL, ...COMBOS, ...FILLERS]) TAL[b.id] = b;
  const count = (id) => S.picks.filter((x) => x === id).length;
  const CD = (v) => v * S.mods.cd; /* 疾咏：冷却变短 */
  // 角色风格：swift 灵动（出招不锁身），heavy 重剑（有后摇、霸体、伤害高）
  const SWIFT = char.style !== "heavy";
  const DODGE_ATK = canDodgeAtk(char); /* 有没有闪攻：看职业（characters.js） */
  const MM = char.moveMul || {};
  const RANGED = char.style === "ranged";
  function mv(name) { /* 天赋让出手变快：整招的时间一起缩，做个记号（fast）：判定太短、一帧跨过去了也会补上，不漏刀 */
    const M = mv0(name), q = (B ? B.haste(name) : 1) * (K && K.haste ? K.haste() : 1); if (q === 1 || !M) return M;
    return { ...M, t: M.t * q, a0: M.a0 * q, a1: M.a1 * q, fast: true, ...(M.hits ? { hits: M.hits.map((h0) => h0 * q), win: M.win * q } : null) };
  }
  function mv0(name) {
    { const KM = K && K.mv ? K.mv(name) : null; if (KM) return KM; } /* 角色自己的招式（高尔德的矛和盾、尘洛的拆解） */
    if (RANGED) { // 西蒙：三连射（第三箭更重），重击 = 后跳射击
      const A = { l1: { t: 0.36, a0: 0.1, dmg: 0.78, kb: 0, up: 0 }, l2: { t: 0.36, a0: 0.1, dmg: 0.78, kb: 0, up: 0 }, l3: { t: 0.48, a0: 0.15, dmg: 1.56, kb: 160, up: 0 }, // 2026-12-13 普攻 +30%
        air: { t: 0.36, a0: 0.08, dmg: 0.78, kb: 0, up: 0 }, dash: { t: 0.3, a0: 0.04, dmg: 0.78, kb: 0, up: 0 }, heavy: { t: 0.5, a0: 0.12, dmg: 1.1, kb: 260, up: 180, cc: true, backstep: true } }[name] || { t: 0.36, a0: 0.1, dmg: 0.78, kb: 0, up: 0 };
      return { cc: false, ...A, a1: A.a0 + 0.05, rx: 0, ry: 0, step: 0, shoot: true };
    }
    const B = MOVES[name], k = (MM.t || 1) * (S && S.p.decisiveT > 0 ? 0.7 : 1); // 闲材果断：出刀快 30%
    // 塞连斯的重击：连砍三下，每下 = 普攻伤害，没有霸体
    if (!SWIFT && name === "heavy") {
      const L = MOVES.l1; if (char.combo) return comboMv(char, L, MM); /* 塞连斯：越砍越重，第三下砸地 */
      const d = L.dmg * (MM.dmg || 1); // 每下 = 普攻伤害
      return { t: 1.05, hits: [0.18, 0.42, 0.66], win: 0.1, a0: 0.18, a1: 0.76, rx: L.rx * (MM.rx || 1), ry: L.ry * (MM.ry || 1),
        dmg: d, kb: 160, up: 0, step: 70, energy: 8, multi: true };
    }
    const R = { ...B, t: beatOf(char, name, true) || (!SWIFT && TANK_REC[name]) ? beatOf(char, name, true) || B.a1 * k + TANK_REC[name] : B.t * k + (SWIFT ? 0 : 0.24) + (name !== "heavy" ? (char.recover || 0) * (S && S.p.decisiveT > 0 ? 0.7 : 1) : 0), a0: B.a0 * k, a1: B.a1 * k, rx: B.rx * (MM.rx || 1), ry: B.ry * (MM.ry || 1),
      dmg: B.dmg * (MM.dmg || 1) * (SWIFT ? 0.9 : 1), kb: B.kb * (MM.kb || 1), step: SWIFT ? 0 : B.step,
      cc: !(SWIFT && name !== "heavy") }; // 灵动型普攻没有控制（不打僵、不击退）
    if (K && K.tune) return K.tune(name, R); /* 岩谷：三刀差不多重，戏刃抬手久 */
    if (char.rush && name === "heavy") return rushMv(char, R); /* 未结：突刺 */
    if (char.twin) return twinMv(char, R, name, 0.05, 0.06); /* 尘洛：一次打两下。这里以前打中了也不能提前接，所以比竞技场慢一点 */
    if (S && S.mods.w_four && char.multiHit) return multiSplit({ ...R, dmg: R.dmg * (char.multiHit + 1) / char.multiHit }, name, char.multiHit + 1); /* 天赋·第四刺：多一段，每段一样痛 */
    return multiSplit(R, name, char.multiHit);
  }
  const ATK = () => ST.atk * S.mods.atk * (S.p.buffT > 0 ? 1.5 : 1) * (K && K.dmg ? K.dmg() : 1) * B.atk() * (S.big ? SK.atk() : 1), SPD = () => ST.speed * S.mods.speed * (S.p.buffT > 0 ? 1.25 : 1) * (K && K.spd ? K.spd() : 1) * B.spd() * (S.big ? SK.spd() * (S.p.slowT > 0 ? 0.6 : 1) : 1); // 未结强化：伤害 ×1.5、移速 ×1.25
  const GEM = (n) => Math.round(n * S.mods.gem * HARD.gem);
  // 大招能量：和竞技场一样按“打中几次”算（char.energy），塞连斯能存两个
  const EN_MAX = (char.energy && char.energy.max) || 100;
  const enFor = (heavy) => char.energy ? (heavy ? char.energy.heavy : char.energy.hit) : (heavy ? 12 : 6);
  function gainEn(v) { if (K && K.noEn && K.noEn()) return; /* 岩心恒定期间不攒大招 */ const P = p(); if (S.mods.still && P.ground && Math.abs(P.vx || 0) < 30) v *= 2; /* 天赋·涌泉：站着不动充能翻倍 */ let e = Math.min(EN_MAX, P.en + v); if (Math.abs(e - Math.round(e)) < 0.01) e = Math.round(e); P.en = e; }

  // ---------------- 尺寸 ----------------
  /* 手机带不动的时候，把画面画小一点（只在新的不死长夜里）：每两秒看一次平均一帧多久，超过 25 毫秒就降一档；
     降了没变快（比如省电模式锁 30 帧），说明不是画面的事，改回来，这一局不再试。
     灯光是最先试的：先关灯光看快不快，快了这一局就不开灯光，没变快再开回来去降画面（lt：0 没试过，1 正在试，2 试完了） */
  const eco = { q: 1, n: 0, sum: 0, was: 0, back: 1, off: false, lt: 0 };
  function ecoTick(ms) {
    if (eco.off || ms > 250) return; eco.sum += ms; if (++eco.n < 100) return;
    const avg = eco.sum / eco.n; eco.n = eco.sum = 0;
    if (eco.was) { const better = avg < eco.was * 0.9; eco.was = 0; if (eco.lt === 1) { eco.lt = 2; if (!better) LT.slow(false); } else if (!better) { eco.off = true; eco.q = eco.back; resize(); return; } }
    if (avg > 25 && !eco.lt && LT.live) { eco.lt = 1; eco.was = avg; LT.slow(true); return; }
    if (avg > 25 && dpr > 1.05) { eco.was = avg; eco.back = eco.q; eco.q *= 0.78; resize(); }
  }
  function resize() {
    const oldGround=GROUND, oldWidth=WORLD;
    const r = canvas.getBoundingClientRect();
    dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2) * eco.q);
    W = Math.max(320, r.width); H = Math.max(300, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bs = hooks.bottomSpace ? (H < 500 ? 110 : hooks.bottomSpace) : 0; // 横屏时按键区矮一点
    BASEG = H - Math.max(70, H * 0.2, bs); DEPTH = deepOf();
    GROUND = BASEG + DEPTH;
    WORLD = LV ? LV.length : S && S.street ? S.street.W : S && S.route ? routeW() : Math.max(1400, W * 2); /* 新分城 / 地宫：长关卡，找传送门 */
    if(S && LV){S.p.x=clamp(S.p.x,30,WORLD-30);if(S.p.ground)S.p.y=GROUND}
    if (S && S.street) { /* 大街：不用重排，地面高低变了就一起挪 */
      const d = GROUND - oldGround;
      if (d) { for (const e of [S.p, ...S.foes, ...S.orbs, ...S.shots, ...S.arrows, ...S.waves, ...S.parts, ...S.texts]) e.y += d; S.p.zip = null; FO.reset(); }
      snapCam();
    } else if(S && !LV && (oldGround!==GROUND || oldWidth!==WORLD)){
      const ratio=WORLD/oldWidth;
      buildRoad();
      for(const e of [S.p,...S.foes]){
        e.x=clamp(e.x*ratio,24,WORLD-24);
        e.y+=GROUND-oldGround;
        if(e.y<GROUND && !e.fly){e.ground=false;e.y=Math.max(96,e.y)}
      }
      S.cam=clamp(S.p.x-W/2,0,WORLD-W);
    }
  }
  const CEIL = () => (S && S.street ? GROUND - 800 : 96); /* 天花板：大街上能爬很高 */
  const camUp = () => (S.street ? Math.min(0, S.p.y - BASEG * 0.5) : 0); /* 大街：人爬高了镜头往上抬（负数） */
  function snapCam() { S.cam = clamp(S.p.x - W / 2, 0, WORLD - W); S.camY = camUp(); }
  function buildRoad(){
    if (S.street) { S.plats = S.street.plats; return; }
    S.plats=castle()?cmap():(!LV&&!S.boss&&S.region&&S.region!=="old"?cityRoad:road)(WORLD,GROUND,S.seed+S.night*104729,S.boss,S.deep?layerH():0); /* 新分城 / 地宫：死亡细胞式的建筑（房子、塔、城墙） */
    for(const pl of S.plats)if(S.collected.has(pl.pid||pl.prize)){ if(pl.prize==="key")S.hasKey=true; pl.prize=null; }
    if(S.hasKey)for(const pl of S.plats)if(pl.gate)pl.h=-9999; /* 拿过钥匙：锁着的门一直开着 */
    if(S.plats.lost)LOST.restore(S.plats,S); /* 遗落王城：砸开的地板、拉过的拉杆、水位照样还原 */

  }

  // ---------------- 开局 ----------------
  function reset() {
    if (S && S.street) SK.drop(S.street);
    MODE = hooks.mode || "normal"; HARD = hardOf(MODE); LAST_NIGHT = MODE === "endless" ? Infinity : 10; /* 上一局可能换过难度 */
    K = newKit(); B = newBoons(); FO = foeKit(AX); SK = streetKit(AX); NT = nightKit(AX, MODE); LT.reset(); DB.reset();
    S = {
      p: { x: WORLD / 2, y: GROUND, vx: 0, vy: 0, face: 1, ground: true, hp: ST.hp, max: ST.hp, en: 0,
           st: "idle", t: 0, move: null, queued: false, hitSet: null, inv: 0, hurtCd: 0, regen: 0, anim: 0, jumps: 0 },
      foes: [], shots: [], waves: [], arrows: [], parts: [], texts: [], orbs: [],
      night: 0, toSpawn: 0, spawnT: 0, score: 0, crystals: 0, combo: 0, comboT: 0, best: 0,
      shake: 0, stop: 0, slow: 0, banner: 0, time: 0, cam: WORLD / 2 - W / 2, over: false, flash: 0,
      mods: { atk: 1, speed: 1, steal: 0, energy: 1, crit: 0, critD: 0, cd: 1, ember: 0, shield: 0, gem: 1, blessN: 3 }, picks: [], plats: [],
      tl: { ult: 0, dodge: 0, prop: 0, win: 0, hard: 0, abyss: 0, base: 0 }, /* 任务要数的，见 tally() */
      big: false, street: null, nt: null, banked: 0, dawn: 0, won: false /* dawn 这一局一共拿了几个曙光；big 老街区的新规矩；street 这一夜的大街（首领夜没有）；nt 这一夜的进度；banked 已经存过的源晶 */
    };
    watchHp(S.p); /* 血量记账：漏跳的数字在 update 里补 */
    if (!LV && hooks.talents) for (const b of hooks.talents) take(b.id); /* 站长开局直接带的天赋 */
    S.tl.base = S.picks.length;
    if (LV) { /* 剧情关卡：地图、起点由关卡给，不出夜、不出怪 */
      S.p.x = LV.startX; S.plats = LV.plats.map((pl) => ({ ...pl })); S.cam = clamp(S.p.x - W / 2, 0, WORLD - W);
      LV.init && LV.init(env());
      return;
    }
    S.seed=Math.floor(Math.random()*2147483647);
    { const rg=hooks.region==="random"?REGIONS[Math.floor(Math.random()*REGIONS.length)]:hooks.region||"old", m=/^castle([1-7]|T|C)$/.exec(rg); S.region=m?"castle":rg; S.castleFix=m?(m[1]==="T"?-2:m[1]==="C"?-3:+m[1]-1):null; } /* castle1~castle7：只玩城堡地宫的某一关（第 7 关是遗落王城） */ loadCity(); /* 每局随机一个区域：原来的街区 / 新分城 / 大神殿地宫 */
    S.big = BIG && S.region === "old";
    applyPaidStart();
    nextNight();
  }
  function applyPaidStart() { /* 开局花源晶买的护盾 / 额外生命，剧情关卡不用 */
    if (LV || !S) return;
    S.paidHelp = !!(hooks.startShield || hooks.extraLife); S.paidRevives = 0; S.awaitRevive = false;
    const P = S.p;
    if (hooks.startShield) { setBase(P, Math.round(P.max * 0.4), 99999); text(P.x, P.y - 130, "开局护盾", "#e9f2ff", true); }
    if (hooks.extraLife) { P.paidLife = true; text(P.x, P.y - 108, "额外生命", "#9fd1ff", true); }
  }

  function win() {
    if (S.over) return;
    S.over = true; S.won = true; S.crystals += GEM(50); S.slow = 1;
    const light = S.big ? DAWN.win[MODE] || 0 : 0; S.dawn += light; if (S.big) { S.tl.win++; if (MODE === "hard" || MODE === "abyss") S.tl[MODE]++; } /* 打完整整十夜给曙光；单挑伪源、站长的其他地图不给 */
    if (light) text(S.p.x, S.p.y - 172, `${DAWN.icon} ${DAWN.name} +${light}`, "#ffcf8a", true);
    hooks.onWin && hooks.onWin(); /* 马上记一笔：结算还要等 1.5 秒，这时候网页没了也不会白打 */
    text(S.p.x, S.p.y - 140, "长夜已尽", "#ffe08a", true); const run = S; /* 结算晚一点才来：这中间点了重新开始，就不报旧的那局了 */
    setTimeout(() => S === run && hooks.onGameOver && hooks.onGameOver({ score: finalScore(S.score + 1000 * (S.big ? S.night : 1)), night: S.night, crystals: S.crystals - S.banked, total: S.crystals, dawn: light, dawnAll: S.dawn, best: S.best, won: true, kills: NT.kills, streak: NT.streakBest, big: S.big, mode: MODE, paidHelp: !!S.paidHelp }), 1500);
  }
  /* 通关以后带着现在的天赋换个难度接着打：血回满，夜数接着数，怪从现在的强度往上涨 */
  function goOn(id) {
    if (!S || !S.won || !S.big) return false;
    S.banked = S.crystals; S.over = S.won = false; MODE = id; if (id !== "endless") HARD = hardOf(id); /* 无尽：源晶倍率照现在的难度 */ LAST_NIGHT = id === "endless" ? Infinity : S.night + 10; NT.go(id);
    const P = S.p; P.hp = P.max; P.st = "idle"; P.vx = 0; S.slow = 0; nextNight(); return true;
  }

  /* 抽选项：一个通用、一个职业或角色，剩下的随机。手里已经有一半、再拿就能合成组合技的，更容易出 */
  function rollOpts(n) {
    const left = POOL.filter((b) => count(b.id) < (b.max || 1)), out = [], gen = (b) => b.kind === "通用", own = (b) => b.kind !== "通用";
    const w = (b) => (!count(b.id) && COMBOS.some((x) => x.need.includes(b.id) && x.need.some((y) => y !== b.id && count(y))) ? 4 : 1);
    const draw = (ok) => { const L = left.filter((b) => ok(b) && !out.includes(b)); let r = Math.random() * L.reduce((v, b) => v + w(b), 0); const b = L.find((q) => (r -= w(q)) < 0) || L.at(-1); if (b) out.push(b); return !!b; };
    draw(gen); draw(own);
    while (out.length < n && (draw(Math.random() < 0.6 ? gen : own) || draw(() => true)));
    if (S.big) for (const b of FILLERS) if (out.length < n) out.push(b); /* 天赋快拿光了：拿小补给垫上 */
    return out.slice(0, n).sort((a, b) => ["通用", "职业", "角色"].indexOf(a.kind) - ["通用", "职业", "角色"].indexOf(b.kind));
  }
  /* 卡片上写什么：图标、分组、说明、已经拿了几个、能合成什么 */
  function cardOf(b) {
    const n = count(b.id), mate = (x) => x.need.find((y) => y !== b.id), L = n ? [] : COMBOS.filter((x) => !count(x.id) && x.need.includes(b.id)), ready = L.find((x) => count(mate(x))), x = ready || L[0];
    return { id: b.id, ch: b.ch, name: b.name, desc: descOf(b, char), kind: b.kind, tag: b.tag || b.kind, sub: b.sub || b.part || "", n, max: b.max || 1, ready: !!ready,
      hint: ready ? `拿了就合成「${x.name}」：${x.desc}` : x ? `再拿「${TAL[mate(x)].name}」能合成「${x.name}」` : "" };
  }
  /* 拿到一个：生效、记下来；两样凑齐了当场合成组合技。word 不写 = 开局带的，不飘字 */
  function take(id, word) {
    const b = TAL[id]; if (!b || count(id) >= (b.max || 1)) return;
    b.apply(S.mods, S.p); S.picks.push(id); B.picked(id);
    if (word) { sfx.bless(); text(S.p.x, S.p.y - 150, word + " · " + b.name, "#ffe08a", true); }
    for (const x of COMBOS) if (!count(x.id) && x.need.every((y) => count(y))) { x.apply(S.mods, S.p); S.picks.push(x.id); if (word) text(S.p.x, S.p.y - 184, "合成 · " + x.name, "#ffb36b", true); }
  }
  function offerBlessing(title) { /* title：打到一半挑的（天赋进度满了），挑完接着打 */
    S.choosing = true;
    const opts = rollOpts(S.mods.blessN || 3);
    const pickIt = (id) => {
      take(id, "天赋");
      S.choosing = false;
      if (S.altarPick) { S.altarPick = false; if (S.big) S.p.inv = Math.max(S.p.inv, 1.2); return; } /* 祭坛的天赋：选完接着走，不去下一夜；打到一半挑的，挑完 1.2 秒打不到 */
      if (S.mods.greed && !S.greedTwice) { S.greedTwice = true; offerBlessing(); return; } /* 天赋·贪夜：多选一次 */
      S.greedTwice = false; nextNight();
    };
    if (hooks.onChoice && opts.length) hooks.onChoice(opts.map(cardOf), pickIt, title ? { title, mid: true } : S.big ? { title: `第 ${S.night} 夜过去了 · 挑一个天赋` } : undefined);
    else pickIt(opts[0] && opts[0].id);
  }

  function nextNight() {
    if (S.night > 0 && !S.big) { const g = GEM(REWARDS.perNight * S.night); S.crystals += g; text(S.p.x, S.p.y - 120, `第 ${S.night} 夜 清除 +${g}◆`, "#9fe7ff"); }
    S.p.shield = S.big ? Math.max(S.p.shield || 0, S.mods.shield) : S.mods.shield;
    S.night++; if (!LV) sfx.night();
    B.night(S.night);
    if (MODE === "weiyuan") S.night = 10; // Boss 战：直接是第 10 夜的伪源
    const n = S.night;
    S.boss = n % 5 === 0;
    S.bossKind = S.boss && (MODE === "weiyuan" || n % 10 === 0) ? "weiyuan" : "shadow"; // 第 5 夜长夜之影，第 10 夜伪源
    S.district=S.boss?1:(S.seed+n)%3;
    S.collected=new Set(); S.hasKey=false; S.lc=null; /* 遗落王城的机关每一夜重来 */
    S.castleIdx=S.castleFix!=null?S.castleFix:-1; /* 城堡地宫：默认每一夜随机拼一张房间图；站长指定第几关才玩固定的 */ /* 城堡地宫：每一夜换下一关，六关轮着来 */
    S.route=!LV&&!S.boss&&S.region&&S.region!=="old"; /* 死亡细胞式：长关卡、上中下三层路、找传送门去下一夜 */
    S.deep=!!S.route; /* 新分城 / 地宫：往下还有地宫上层、墓穴、最深处 */
    if (S.big) { /* 大街每一夜重新拼一条；首领夜用原来的小场地 */
      if (S.street) SK.drop(S.street);
      const own = S.boss ? null : hooks.map || (hooks.mapFor ? hooks.mapFor(n, S.seed + n * 104729) : null); /* 站长自己摆的图（own-map.js）：这一夜轮到就用它 */
      S.street = S.boss ? null : own ? ownStreet(own) : makeStreet(S.seed + n * 104729, S.district); if (own) S.district = own.d; S.foes = []; S.arrows = []; S.waves = []; S.parts = []; FO.reset(); SK.begin(); DB.reset();
    }
    if(!LV){ WORLD=S.street?S.street.W:S.route?routeW():Math.max(1400,W*2); const og=GROUND; DEPTH=deepOf(); GROUND=BASEG+DEPTH; if(!S.route&&og!==GROUND){S.p.y+=GROUND-og;} if(S.route){ S.p.x=60; S.p.vx=0; S.p.vy=0; S.cam=0; } }
    buildRoad(); if (K && K.newMap) K.newMap();
    if(S.route){ const sx=S.plats.startX||60; S.p.x=sx; const st=S.plats.filter((pl)=>pl.kind==="street"&&pl.x<=sx&&pl.x+pl.w>sx)[0]; S.p.y=st?GROUND-st.h:S.plats.startH!=null?GROUND-S.plats.startH:GROUND; S.p.ground=!!st; S.camY=Math.max(0,Math.min(DEPTH,S.p.y-BASEG*0.75)); }
    if (S.big) { const P = S.p; P.x = S.street ? S.street.home : WORLD / 2; P.y = GROUND; P.vx = P.vy = 0; P.ground = true; P.dropT = 0; if (P.hp > 0 && P.st !== "idle") { P.st = "idle"; P.move = null; } S.aiming = 0; P.inv = Math.max(P.inv, 1.5); snapCam(); }
    S.queue=S.big?[]:wave(n,MODE==="weiyuan");
    if(S.mods.greed&&!S.boss)S.queue=S.queue.concat(S.queue.slice(0,Math.ceil(S.queue.length*0.3))); /* 天赋·贪夜：怪多三成 */
    S.toSpawn=S.queue.length;
    S.guardWave=S.bossKind==="weiyuan" && S.toSpawn>0;
    S.fog=new Set(); S.fogT=0; S.bigMap=false; S.lit=null; S.seenT=null; if(S.p)S.p.climb=null; /* 小地图：走过的地方才显示 */
    if(S.plats.rooms&&!S.boss) placeRoomFoes(); /* 随机地宫：怪一开始就摆在各个房间里，打完就没了 */
    S.shots=[];
    S.orbs=[];
    S.spawnT = 1.4; S.banner = 2.2;
    S.bossPending = S.boss && !S.big; /* 老街区：首领什么时候来归 night.js 管 */
    if (S.big) NT.begin();
  }

  // ---------------- 敌人 ----------------
  const FOES = {
    ...additions, ...SPECIES,
    walker: { w: 34, h: 70, hp: 34, sp: 55, dmg: 9, range: 56, wind: 0.6, atk: 0.25, rec: 0.6, col: "#5f7d6b", armor: 0 },
    runner: { w: 28, h: 60, hp: 20, sp: 130, dmg: 7, range: 160, wind: 0.45, atk: 0.35, rec: 0.7, col: "#8aa08d", armor: 0 },
    brute:  { w: 54, h: 96, hp: 110, sp: 38, dmg: 18, range: 130, wind: 0.95, atk: 0.2, rec: 1.0, col: "#3f574b", armor: 30 },
    crow:   { w: 30, h: 22, hp: 14, sp: 120, dmg: 6, range: 220, wind: 0.5, atk: 0.6, rec: 0.8, col: "#2a2638", armor: 0, fly: true },
    boss:   { w: 70, h: 130, hp: 520, sp: 70, dmg: 16, range: 0, wind: 0.8, atk: 0.3, rec: 1.0, col: "#241d38", armor: 999 },
    feast:  { w: 46, h: 50, hp: 70, sp: 0, dmg: 0, range: 0, wind: 9, atk: 0, rec: 0, col: "#e9dcb8", armor: 0 } // 伪源的宴肉：不动，连着伪源给它回血
  };

  function placeRoomFoes() { /* 像死亡细胞：怪固定在房间里睡着，人走近才醒，不会再刷 */
    const rooms = S.plats.rooms.filter((q) => !q.secret && !q.entry && !q.rest), tot = rooms.reduce((a, q) => a + (q.x1 - q.x0), 0);
    /* 每个区域至少一只，宽的区域按宽度多放（大约每 320 像素一只），夜越深越多 */
    const list = []; for (const q of rooms) { const k = Math.max(1, Math.round((q.x1 - q.x0) / 320 * (1 + S.night * 0.1))); for (let j = 0; j < k; j++) list.push(q); }
    const n = list.length; void tot;
    for (let i = 0; i < n; i++) {
      const q = list[i];
      const type = S.queue[i % S.queue.length], f = spawn(type, q.x0 + 60 + Math.random() * Math.max(10, q.x1 - q.x0 - 120));
      f.y = GROUND - q.base - (f.fly ? rand(80, 140) : 0); f.vy = 0; f.ground = !f.fly; f.sleep = true;
    }
    for (const q of S.plats.rooms) if (q.elite) { const f = spawn("brute", (q.x0 + q.x1) / 2 - 80); f.y = GROUND - q.base; f.vy = 0; f.ground = true; f.sleep = true; f.hp = f.maxHp = Math.round(f.hp * 1.6); f.elite = true; } /* 出口那间：一只精英 */
    S.toSpawn = 0; S.queue = [];
  }
  function spawn(type, at) {
    const n = S.night, B = FOES[type];
    const side = Math.random() < 0.5 ? -1 : 1;
    let x = at ?? clamp(S.p.x + side * (W * 0.6 + rand(0, 160)), 40, WORLD - 40);
    if(at==null && Math.abs(x-S.p.x)<185)x=clamp(S.p.x-side*Math.max(250,W*.6),40,WORLD-40);
    const f = {
      type, x, y: B.fly ? (S.street ? Math.max(CEIL() + 20, S.p.y - rand(140, 220)) : (DEPTH ? S.p.y : GROUND) - rand(140, 220)) : GROUND, vx: 0, vy: 0, face: -side,
      st: "walk", t: 0,
      hitT: 0, stun: 0, poise: B.armor, ground: !B.fly, wob: rand(0, 6), phase: 0, plan: null, ...B
    };
    if (S.route && !B.fly && type !== "boss") { const ps = S.plats.filter((pl) => pl.kind !== "wall" && pl.kind !== "step" && pl.kind !== "rung" && pl.kind !== "stair" && pl.kind !== "crumble" && pl.kind !== "swing" && pl.kind !== "lift" && pl.kind !== "mover" && !pl.nos && !pl.brk && pl.h > -1000 && pl.w >= 60 && x > pl.x + 10 && x < pl.x + pl.w - 10); const near = DEPTH ? ps.filter((pl) => Math.abs(GROUND - pl.h - S.p.y) < layerH() * 1.2) : ps; const pool = near.length ? near : ps; const pl = pool[Math.floor(Math.random() * (pool.length + (DEPTH && S.p.y < GROUND - layerH() * 1.2 ? 0 : 1)))]; if (pl) f.y = GROUND - pl.h; } /* 往下挖的关卡：怪出在人所在的那几层 */ /* 长关卡：怪也会出现在街面、楼上 */
    if (S.big) f.hp = Math.round(B.hp * (type === "boss" ? NT.bossK("boss") : NT.hpK())); /* 老街区：血跟着夜数和难度涨。剧情关卡、站长的地图一直是底数（关卡就是照底数调的），不动 */
    f.maxHp = f.hp;
    f.dmg = Math.round(B.dmg * (S.big ? NT.dmgK() * (type === "boss" ? 0.8 : 1) : (1 + (n - 1) * 0.05) * HARD.dmg));
    if (type === "boss") { f.y = GROUND; text(x, GROUND - 170, "长夜之影 降临", "#c8b4ff"); S.shake = 10; }
    S.foes.push(f);
    return f;
  }
  // 伪源（boss-weiyuan.js）：要用的东西从这里递过去
  const WY = weiyuanBoss({
    S: () => S, p: () => S.p, text, burst, num, foeHeal: (f, v) => foeHeal(f, v), hurtPlayer: (d, x) => hurtPlayer(d, x), rand, clamp, kill: (f) => killFoe(f),
    spawnFoe: (type, x) => spawn(type, x), ground: () => GROUND, world: () => WORLD, width: () => W,
    hpScale: () => (S.big ? NT.bossK("weiyuan") : HARD.hp), dmgScale: () => (S.big ? NT.dmgK() : HARD.dmg), feastScale: () => (S.big ? NT.feastK() : HARD.hp), regenK: () => (S.big ? 0.45 : 1)
  });
  function spawnBoss() {
    if (S.bossKind !== "weiyuan") return spawn("boss");
    const side = S.p.x < WORLD / 2 ? 1 : -1;
    WY.spawn(clamp(S.p.x + side * Math.min(560, W * 0.55), 120, WORLD - 120));
  }

  // ---------------- 特效 ----------------
  function burst(x, y, col, n = 10, sp = 220, g = 300) {
    if (n > 15 && S.big) LT.flash(x, y, 110 + n * 5, col, 0.3, 0.75); /* 大一点的火花：周围跟着亮一下 */
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(sp * 0.3, sp);
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g, life: rand(0.3, 0.7), col, r: rand(2, 4) });
    }
  }
  function slash(x, y, face, col) { // 刀光残影
    S.parts.push({ x, y, face, slash: true, life: 0.16, col });
  }
  /* 伤害数字（nums.js）：num 跳一个；foeHeal 怪回的血，攒够 0.8 秒跳一次 */
  function num(x, y, n, kind, q) { if (n > 0) numText(S.texts, x, y, n, kind, q); }
  function foeHeal(f, v) { if (!(v > 0)) return; f.healN = (f.healN || 0) + v; if (S.time - (f.healAt || 0) < 0.8 || f.healN < 1) return; f.healAt = S.time; num(f.x + rand(-8, 8), f.y - f.h - 10, f.healN, "heal", { small: true }); f.healN = 0; }
  function text(x, y, t, col = "#ffe08a", big) { if (healLabel(t, col)) { col = NUM.heal; S.p.gain = 0; S.p.gainNow = false; } S.texts.push({ x, y, t, col, life: 1, big }); }
  /* 遗落王城（lost-city.js）：要用的东西从这里递过去 */
  const lost = () => !LV && S.plats && S.plats.lost;
  let lcEnv = null;
  function LCX() {
    const e = lcEnv || (lcEnv = { text, burst, gainEn, gem: GEM, hurt: (d, x) => hurtPlayer(d, x), shake: (v) => { S.shake = Math.max(S.shake, v); }, spawn: (t, x) => spawn(t, x), bless: () => altarBless() });
    e.S = S; e.P = S.p; e.GROUND = GROUND; e.W = W; e.H = H; e.input = input; e.jumpV = ST.jump; return e;
  }
  function altarBless() { /* 遗落王城的祭坛：天赋三选一，选完接着走（不进下一夜） */
    S.choosing = true;
    const opts = rollOpts(3), pickIt = (id) => { take(id, "祭坛"); S.choosing = false; };
    if (hooks.onChoice && opts.length) hooks.onChoice(opts.map(cardOf), pickIt, { title: "祭坛 · 选一个天赋" });
    else pickIt(opts[0] && opts[0].id);
  }

  // ---------------- 剧情关卡（hooks.level）的接口 ----------------
  /* 关卡模块拿到的工具：状态、尺寸、伤害、飘字、过关 / 失败。每次调用都是同一个对象，取值都是当下的 */
  const ENV = {
    get S() { return S; }, get P() { return S.p; }, get W() { return W; }, get H() { return H; }, get GROUND() { return GROUND; }, get WORLD() { return WORLD; },
    get cam() { return S.cam; }, get input() { return input; },
    hurt: (dmg, fromX) => hurtPlayer(dmg, fromX), text: (...a) => text(...a), burst: (...a) => burst(...a), rand, clamp,
    shake: (v) => { S.shake = Math.max(S.shake, v); }, win: () => lvEnd(true), fail: (why) => lvEnd(false, why),
    foe: (o) => { const f = lvFoe(o); S.foes.push(f); return f; }, sfx
  };
  /* 剧情关卡自己的敌人（人、靶子、星星都行）：act(f, dt) 管它怎么动，paint(ctx, x, y, f) 管长什么样，onDie(f) 倒下时，block(f, dir, dmg) 返回 true = 这一下挡住了。
     箭会自动瞄它、能射中它；free = 不往下掉；solidHit = 被打中不会僵住；quiet = 不冒伤害数字、不画血条；
     pull = 自动瞄准更想瞄它（正数），或者干脆不瞄它（很大的负数，手动瞄准还是能射中） */
  function lvFoe(o) {
    return { type: "story", x: 0, y: GROUND, vx: 0, vy: 0, face: -1, st: "walk", t: 0, hitT: 0, stun: 0, poise: 0, armor: 0, ground: true, wob: rand(0, 6), phase: 0, plan: null, w: 30, h: 70, hp: 30, maxHp: o.hp || 30, dmg: 8, sp: 90, rig: {}, ...o, story: true };
  }
  function lvFoeTurn(f, dt) {
    f.t += dt; f.hitT -= dt; f.wob += dt; f.flinch = (f.flinch || 0) - dt;
    if (f.st !== "dead" && f.st === "hurt") { f.stun -= dt; f.vx *= 0.9; if (f.stun <= 0 && (f.free || f.ground)) { f.st = "walk"; f.vx = 0; } }
    if (f.st !== "dead" && f.st !== "hurt" && f.act && !S.over) f.act(f, dt);
    f.x = clamp(f.x + f.vx * dt, 10, WORLD - 10);
    if (f.free) { f.y += f.vy * dt; return; }
    const fy0 = f.y; if (!f.ground || f.st === "dead") f.vy += 1500 * dt; f.y += f.vy * dt;
    if (f.vy >= 0 && f.y < GROUND) { const pl = landOn(f, fy0); if (pl) { f.y = pl; f.vy = 0; f.ground = true; } }
    if (f.y >= GROUND) { f.y = GROUND; f.vy = 0; f.ground = true; } else if (f.ground && !platUnder(f, f.y)) f.ground = false;
  }
  function env() { return ENV; }
  function lvEnd(won, why) {
    if (S.lvDone) return;
    S.lvDone = true; S.over = true;
    if (won) sfx.win(); else sfx.lose();
    if (won) { S.p.vx = 0; if (S.p.st === "run") S.p.st = "idle"; }
    setTimeout(() => hooks.onLevelEnd && hooks.onLevelEnd({ won, why }), won ? 700 : 1000);
  }
  function drawLvHUD() {
    const P = p(), sa = LV.safe ? LV.safe() : { l: 0, t: 0 }, pad = 12 + sa.l, top = 12 + sa.t, bw = Math.min(180, W * 0.38); /* safe：躲开刘海 */
    if (!LV.noHp) {
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(pad, top, bw, 10);
      ctx.fillStyle = P.hp / P.max < 0.3 ? "#ff5c6c" : "#ff8a9a"; ctx.fillRect(pad, top, bw * Math.max(0, P.hp) / P.max, 10);
      ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#cfc9e6"; ctx.fillText(char.name, pad, top + 26);
    }
    LV.hud && LV.hud(ctx, ENV);
  }

  // ---------------- 玩家操作 ----------------
  const p = () => S.p;
  /* 后加的六个角色：机制在 game-heroes.js，这里把要用的东西递过去（其他角色 K 是 null） */
  const newKit = () => heroKit(char, {
    B: () => B, m: () => S.mods, cd: (v) => CD(v), /* 天赋：B 是 boons.js 那一套，m 是拿了哪些 */
    S: () => S, P: () => S.p, GROUND: () => GROUND, WORLD: () => WORLD, input, ATK, mv: (n) => mv(n),
    hitFoe: (...a) => hitFoe(...a), hurt: (d, x) => hurtPlayer(d, x), gainEn: (v) => gainEn(v), nearFoe: (r, only) => nearFoe(r, only),
    text: (...a) => text(...a), burst: (...a) => burst(...a), slash: (...a) => slash(...a), addLayer: (...a) => addLayer(...a), setBase: (...a) => setBase(...a),
    knock: (...a) => knock(...a), /* 贝克的枪尖：把怪推开 */
    canAct: () => canAct(), startMove: (n) => startMove(n), attack: () => doAttack(),
    cleared: () => S.won || NT.cleared(), /* 打光了：等着去下一夜、打倒首领、通关。皮肤的打光动作看它 */ lord: () => S.foes.find((f) => f.st !== "dead" && (f.type === "boss" || f.kind === "weiyuan")) || null, /* 场上活着的首领 */ near: () => S.foes.reduce((m, f) => (f.st === "dead" || f.under ? m : Math.min(m, Math.abs(f.x - p().x))), 9999), /* 最近的怪多远 */
    hop: (dx, dy, dist, thru) => hop(dx, dy, dist, thru), aimed: () => manualAim(), /* 喜灵的瞬移；拖着攻击键瞄的方向 */
    /* 费尔的靠山：真的怪，不在 S.foes 里，由 leanKit 自己走、自己画。step：S.p 换成假人 T 走一步，这一步里打出去的弹记上是谁的 */
    step: (f, dt, T) => { const me = S.p, n = S.shots.length; S.p = T; try { updateFoe(f, dt); } finally { S.p = me; } for (let i = n; i < S.shots.length; i++) S.shots[i].pal = f; }, paintFoe: (f) => drawFoe(f), slay: (f) => killFoe(f),
    num: (...a) => num(...a), gem: (n) => { S.crystals += GEM(n); if (S.big) NT.gemPop(); },
    flush: () => { const P = S.p, M = P.st === "attack" ? P.M : null; if (M && M.shoot && !P.shot) { P.shot = true; fireArrow(M); } }, /* 手里那一颗还没丢出去就要瞬移：先丢了再走 */
    props: (x0, x1, y0, y1, seen) => { if (S.street) return SK.hit(x0, x1, y0, y1, seen); if (!S.plats || !S.plats.props) return 0; const b = hitProps(S.plats.props, GROUND, x0, x1, y0, y1, seen); propsBroke(b); return b.hits; } /* 角色自己的飞行道具（潮琳的水弹）也能打碎水晶、箱子、隐藏门 */
  });
  /* 瞬移能到哪（喜灵）：从脚下往 (dx,dy) 走 dist，一小步一小步试，碰到墙、实心的地板和顶就贴着它停住。
     thru：大招在大街上能越过断墙，落点不在墙里就行。返回 { x, y, ground } */
  function hop(dx, dy, dist, thru) {
    const P = p(), n = Math.max(1, Math.ceil(dist / 8)), sx = dx * dist / n, sy = dy * dist / n, over = thru && S.street, hard = lost() || S.plats.solidCeil, e = { x: P.x, y: P.y, ground: false };
    for (let i = 1; i <= n; i++) {
      const ox = e.x, oy = e.y; e.x = clamp(ox + sx, 24, WORLD - 24); e.y = clamp(oy + sy, CEIL(), GROUND);
      if (!LV && (!over || i === n)) obstacle(e, over ? P.x : ox, S.plats, GROUND, false);
      if (hard) for (const pl of S.plats) if (pl.solid && pl.h > -1000 && e.x > pl.x && e.x < pl.x + pl.w) {
        const top = GROUND - pl.h, bot = pl.rock ? GROUND - pl.base : top + 20;
        if (sy > 0 && oy <= top + 1 && e.y > top) e.y = top; else if (sy < 0 && oy - 62 >= bot - 1 && e.y - 62 < bot) e.y = bot + 62;
      }
    }
    if (e.y >= GROUND - 1) { e.y = GROUND; e.ground = true; return e; }
    for (const pl of S.plats) if (pl.kind !== "rung" && e.x > pl.x - 6 && e.x < pl.x + pl.w + 6 && Math.abs(GROUND - pl.h - e.y) <= 10) { e.y = GROUND - pl.h; e.ground = true; break; }
    return e;
  }
  const newBoons = () => { const b = boonKit(char, {
    S: () => S, ATK: () => ATK(), GROUND: () => GROUND, WORLD: () => WORLD, enMax: EN_MAX, kit: () => K, kill: (f) => killFoe(f),
    text: (...a) => text(...a), burst: (...a) => burst(...a), shake: (v) => { S.shake = Math.max(S.shake, v); },
    pts: (v) => addPts(v), soft: (f, v) => (S.big ? FO.guard(f, v, 0, false, true) : v) /* 新怪：石头身子、护罩、地底下 */
    , num: (...a) => num(...a)
  }), { ult } = b; b.ult = () => { S.tl.ult++; LT.flash(S.p.x, S.p.y - 56, 760, (S.p.C && S.p.C.glow) || C.glow, 0.9, 1.5, 1); ult(); }; return b; }; /* 每个角色放大招都从这里过：顺手数上 */
  let B = newBoons();
  /* 老街区的三套东西（foes.js 新怪、street.js 大街、night.js 一夜怎么过）用的工具，三份共用 */
  const AX = {
    id: char.id, S: () => S, GROUND: () => GROUND, BASEG: () => BASEG, WORLD: () => WORLD, W: () => W, CEIL: () => CEIL(), ATK: () => ATK(),
    text: (...a) => text(...a), burst: (...a) => burst(...a), slash: (...a) => slash(...a), shake: (v) => { S.shake = Math.max(S.shake, v); }, flash: (v) => { S.flash = Math.max(S.flash, v); },
    num: (...a) => num(...a), foeHeal: (f, v) => foeHeal(f, v),
    boom: (x, y, r, col) => { DB.blast(x, y, r); S.parts.push({ blast: true, x, y, r, vx: 0, vy: 0, g: 0, life: 0.34, col }); }, /* 炸开的一圈（只是画面） */
    hurt: (d, x, src) => hurtPlayer(d, x, src), scorch: (d, x) => scorch(d, x), zap: (f, d, o) => B.zap(f, d, o), stun: (f, sec) => B.stun(f, sec),
    spawn: (type, x) => spawn(type, x), rise: (f) => FO.rise(f), lose: (f) => NT.lose(f), foes: () => FO,
    GEM: (n) => GEM(n), gem: (n) => { S.crystals = Math.max(S.banked, S.crystals + n); if (n > 0) NT.gemPop(); }, points: (v) => NT.points(v), gainEn: (v) => gainEn(v), dmg: (n) => Math.round(n * NT.dmgK()),
    used: () => { S.tl.prop++; }, snap: () => snapCam(), clock: () => NT.clock(), ui: (o) => { hooks.onNight && hooks.onNight(o); },
    pick: (title) => { S.altarPick = true; offerBlessing(title); }, boss: () => spawnBoss(),
    last: () => S.night >= LAST_NIGHT, end: () => { if (S.night >= LAST_NIGHT) win(); else offerBlessing(); }
  };
  let FO = foeKit(AX), SK = streetKit(AX), NT = nightKit(AX, MODE);
  /* 灯光（lights.js）：只管画面，只在老街区 */
  const LT = lightKit(AX, { col: () => (S.p.C && S.p.C.glow) || C.glow, haz: () => FO.haz, floor: (x, y) => (S.street ? FO.floorAt(x, y) : GROUND), items: (add, t, wob) => SK.lights(add, t, wob), lamps: (g) => SK.lamps(g, S.cam, W), walls: (g) => SK.walls(g, S.cam, W), mine: () => (S.p._yx ? yxLight(S.p) : S.p._wick ? wickLight(S.p) : S.p._shadow ? shadowLight(S.p) : S.p._sled ? candyLight(S.p) : S.p._deer ? deerLight(S.p) : S.p._ft ? feitieLight(S.p) : []) }); /* mine：皮肤自己带的灯（「元宵」的羊灯、「灯芯」的火） */
  /* 碎片（debris.js）：只管画面，打不到人 */
  const DB = debrisKit(AX, (x, y) => FO.floorAt(x, y)); AX.bits = DB;
  let K = newKit(); /* 每开一局换一份新的（reset 里），不然上一局的水潭、冷却、用掉的归潮会带到下一局 */
  function canAct() { const P = p(); return !S.over && !(K && K.busy && K.busy()) && P.st !== "hover" && P.st !== "hurt" && P.st !== "dodge" && P.st !== "skill" && P.st !== "burrow" && P.st !== "emerge" && (P.st !== "land" || SWIFT); } // 灵动型落地可以直接取消

  // 乐尼空中蓄力：方向 = 摇杆 > 方向键 > 面朝方向（吸到 8 个方向）
  function hoverDir() {
    const P = p(); let v = input.hAim ? input.hAim : Math.hypot(input.ax || 0, input.ay || 0) >= 0.3 ? [input.ax, input.ay] : [(input.right ? 1 : 0) - (input.left ? 1 : 0), (input.down ? 1 : 0) - (input.up ? 1 : 0)];
    if (!v[0] && !v[1]) v = [P.face, 0];
    const l = Math.hypot(v[0], v[1]); return snap8(v[0] / l, v[1] / l);
  }
  function hoverFire() {
    const P = p(); if (!P || P.st !== "hover") return; const [dx, dy] = hoverDir();
    const big = S.mods.l_hover ? Math.min(1, P.t / HOVER_MAX) : 0; /* 天赋·悬月 */
    crescent({ x: P.x + dx * 30, y: P.y - 50 + dy * 30, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), ctl: true, pw: 1 + 1.5 * big, big: 1 + 0.7 * big }); B.heavy();
    S.shake = Math.max(S.shake, 7); burst(P.x + dx * 40, P.y - 50 + dy * 40, glowOf(P, C.glow), 14, 260); sfx.shoot(char.id, "wave");
    P.waveVisual={at:P.anim,dx,dy};
    P.st = "jump"; P.t = 0; P.vx = -dx * 120; P.vy = -dy * 120;
  }
  function crescent(w) { /* 乐尼的新月斩。天赋·回旋：飞出去还会转回来；双月斩：后面跟着第二道，一半伤害 */
    if (S.mods.l_back) w.back = true; S.waves.push(w);
    if (S.mods.l_dual && !w.ring) S.waves.push({ ...w, x: w.x - w.dx * 85, y: w.y - w.dy * 85, hit: new Set(), ctl: false, noCC: true, noEn: true, pw: (w.pw || 1) * 0.5, big: (w.big || 1) * 0.8 });
  }
  // 出刀方向：拖了攻击键 = 朝拖的方向（手动）；没拖 = 自动朝最近的敌人，够不着就往前冲一小步（自动）
  function aimMelee(P, name) {
    P.lg = null;
    if (RANGED || !/^(l[1-3]|l4|air|heavy)$/.test(name)) return;
    P.faceLock = false; const m = input.meleeAim; input.meleeAim = null;
    if (m && Math.abs(m[0]) > 0.25) { P.face = Math.sign(m[0]); P.faceLock = true; return; } // 手动：这一刀锁定朝拖的方向
    if (!lungeOn()) return; // 设置里关了自动索敌突进：朝面对的方向原地打
    const air = name === "air";
    aimStrike(P, S.foes, mv(name), { up: air ? 10 : 0, down: air ? 20 : 0, ground: GROUND, hold: !air, skip: (f) => f.st === "dead" || f.under, half: (f) => (f.w || 40) / 2, tall: (f) => f.h || 70,
      walls: S.plats.filter((w) => w.kind === "wall" && P.y > GROUND - w.h + 1 && !(w.base && P.y > GROUND - w.base + 1)).map((w) => [w.x - 6, w.x + w.w + 6]) });
  }
  const chains = (P) => !SWIFT && P.queued && P.ground && P.st === "attack" && /^l[12]$/.test(P.move); // 坦克：已经按了下一下，剑不收回去（strikes.js 的 chain）
  function startMove(name) {
    const P = p();
    aimMelee(P, name);
    P.act = (P.act || 0) + 1; P.c3Done = false; // 新动作（闲材每个动作对每个敌人点一根蜡烛）
    // 乐尼：出两下普攻（打没打中都算）就存一记重击，5 秒内下一下普攻必定是这记重击（没有控制）
    if (char.autoWave && /^(l[1-3]|air)$/.test(name) && P.hReady > 0) { // 乐尼：前两刀打中，第三刀放出新月斩（没有控制）
      P.hReady = 0; P.lc = 0; P.st = "skill"; P.t = 0; P.skillFired = false; P.aimDir = [P.face, 0]; P.quickWave = true; P.queued = false;
      text(P.x, P.y - 120, "破魔斩", C.glow); return;
    }
    const auto = SWIFT && !char.noAutoHeavy && !char.autoWave && /^(l[1-3]|air)$/.test(name) && P.hReady > 0; // 地上空中都能放
    if (auto) { name = "heavy"; P.hReady = 0; P.lc = 0; }
    else if (SWIFT && !char.noAutoHeavy && !char.autoWave && /^(l[1-3]|air|dash)$/.test(name)) { /* 地上、空中、冲刺斩都算 */ P.lc = (P.lc || 0) + 1; if (P.lc >= 2) { P.lc = 0; P.hReady = 5; text(P.x, P.y - 120, "重击就绪", "#ffe08a"); } }
    let M = mv(name); if (auto) M = { ...M, cc: false };
    if (K && K.start) M = K.start(name, M) || M; /* 岩心强化普攻、尘洛拆解冷却 */
    if (beatOf(char, name, true)) P.beatNext = P.anim + Math.min(M.t, beatOf(char, name, true)); /* 塞连斯、岩心：这边 0.6 秒一下（beatRun），竞技场 0.8。强化那一下的 2 秒后摇不算进来 */
    P.st = "attack"; P.move = name; P.M = M; P.t = 0; P.queued = false; P.autoH = auto; P.hitSet = new Set(); P.slashed = false; P.dashAtk = false; P.lsDone = false; P.enDone = false; P.lcDone = false; P.segHits = new Set();
    if (M.step && P.ground) P.vx = P.face * M.step * 2.2;
    P.shot = false; P.recDone = false; P.heavyWaved = false; if (M.fast) P.hitIdx = -1;
    if (name === "heavy" && S.mods.w_pierce) P.M = M = { ...M, dmg: M.dmg * 1.5, rx: M.rx + 16, rush: M.rush + 70, through: true }; /* 天赋·穿心：冲得更远，一路穿过去 */
    if (M.shoot) { const T = nearFoe(); if (T) P.face = Math.sign(T.x - P.x) || P.face; }
    if (M.backstep) { // 西蒙跳步射击：5 秒一次；位移 = 按的方向 / 手动瞄的反方向 / 地上往后、空中往上
      const D = Math.hypot(input.ax || 0, input.ay || 0) >= 0.4 ? [input.ax, input.ay] : [(input.right ? 1 : 0) - (input.left ? 1 : 0), (input.down ? 1 : 0) - (input.up ? 1 : 0)], J = ST.jump;
      const hd = Math.abs(D[0]) >= 0.4 ? Math.sign(D[0]) : 0, vu = D[1] <= -0.4 ? Math.min(1, -D[1]) : 0, has = hd || vu, m = manualAim();
      const up = has ? vu : m ? Math.max(0, m[1]) : (P.ground ? 0 : 1); // 往上推 = 往上跳；拖着瞄 = 往瞄的反方向；都没有：地上往后、空中往上
      P.bsCd = CD(S.mods.x_jump ? 3 : BS_CD); P.vx = has ? hd * 560 : m ? -m[0] * 560 : (P.ground ? -P.face * 560 : 0);
      if (P.ground) P.vy = -(300 + up * (J - 300));
      else if (!P.airLeap) { P.airLeap = true; P.jumps = Math.min(P.jumps, 1); P.vy = Math.min(P.vy, -(300 + up * (J * 0.85 - 300))); } // 空中第一次跳步：往上弹、还回一次空中跳
      else if (P.vy > 0) P.vy = 0; // 同一次空中再跳步：不往上弹、停一下下落；正在往上跳不打断
      P.ground = false;
    }

  }
  // 最近的敌人（遁地、死掉的不算）
  function seeable(x, h) { const t = S.plats && S.plats.tiles; if (!t || !S.lit) return true; const c = Math.floor(x / t.T), rr = t.rows - 1 - Math.floor(h / t.T); return S.lit.has(rr * t.cols + c); } /* 主题地宫：看得见才算 */
  function nearFoe(range = 900, foesOnly = false) { /* 自动瞄准：最近的醒着的怪（睡着的只算近处、看得见的）；附近没有怪时，瞄看得见的水晶和箱子（射手、法师也能打） */
    const P = p(); let best = null, bd = range;
    for (const f of S.foes) { if (f.st === "dead" || f.under) continue; const d = (S.street ? Math.hypot(f.x - P.x, (f.y - P.y) * 0.8) : Math.abs(f.x - P.x)) - (f.pull || 0); if (f.sleep && (d > 420 || !seeable(f.x, GROUND - f.y + 10))) continue; if (d < bd) { bd = d; best = f; } }
    if (S.street && !best && !foesOnly) return SK.aim(Math.min(range, 520)); /* 大街上附近没怪：瞄钟、火盆、箱子 */
    if (foesOnly || !S.plats || !S.plats.props) return best;
    let q0 = null; const fd = best ? bd : 1e9; bd = Math.min(range, best ? Math.min(400, fd * 0.6) : 560); /* 水晶、箱子比最近的怪近很多（不到它的六成、400 以内）才先打它 */
    for (const q of S.plats.props) if ((q.kind === "crystal" || q.kind === "crate") && q.hp > 0) { const d = Math.abs(q.x - P.x); if (d < bd && Math.abs(GROUND - q.h - P.y) < 180 && seeable(q.x, q.h + 10)) { bd = d; q0 = q; } }
    return q0 ? { x: q0.x, y: GROUND - q0.h, h: 44, w: 30, st: "idle", prop: true } : best;
  }
  // 西蒙射箭：拖了攻击键就朝那边（会往下掉），不然自动瞄最近的敌人（追踪）
  function manualAim() { const v = input.atkAim || (Array.isArray(S.atkHold) ? S.atkHold : null); if (!v) return null; const l = Math.hypot(v[0], v[1]); return l > 0.3 ? [v[0] / l, v[1] / l] : null; } // 西蒙手动瞄的方向
  function fireArrow(M) {
    const P = p(); let v = input.atkAim || (Array.isArray(S.atkHold) ? S.atkHold : null); input.atkAim = null; let home = null;
    if (v && Math.hypot(v[0], v[1]) > 0.3) { const l = Math.hypot(v[0], v[1]); v = [v[0] / l, v[1] / l]; }
    else { home = nearFoe(); if (home) { const vx = home.x - P.x, vy = (home.y - home.h / 2) - (P.y - 52), l = Math.hypot(vx, vy) || 1; v = [vx / l, vy / l]; } else v = [P.face, 0]; }
    if (v[0]) P.face = Math.sign(v[0]); P.shotA = Math.atan2(v[1], v[0] * P.face);
    let g = P.grudgeT > 0 ? (S.mods.x_grudge ? 1.5 : 1.2) : 1; // 记仇：挨打后 4 秒伤害 +20%（天赋·记仇到底：+50%）
    if (S.mods.retreat) { if (M.backstep) P.dblShot = true; else if (P.dblShot) { P.dblShot = false; g *= 2; text(P.x, P.y - 110, "后撤 ×2", "#ffe08a"); } } /* 天赋·后撤：跳射后下一箭翻倍 */
    const Q = K && K.arrow ? K.arrow(M) : null, X = Q ? { ...B.arrow(M.backstep), ...Q.x } : B.arrow(M.backstep), one = (v, home, k, X) => S.arrows.push({ x: P.x + v[0] * 24, y: P.y - 52 + v[1] * 24, dx: v[0], dy: v[1], spd: 950, dist: 0, range: 800, r: 16, home,
      dmg: ATK() * M.dmg * 2 * g * k, kb: M.kb, up: M.up, cc: M.cc !== false, bsKb: !!M.backstep, heavy: P.move === "heavy" || P.move === "l3", hv: P.move === "heavy", hit: new Set(), ...X });
    if (S.mods.multi && !M.backstep) { const T = B.near(P.x, P.y - 52, 800, new Set([home])) || home, w = T && T !== home ? toward(T) : [v[0], v[1] - 0.12]; one(w, T, 0.5, { ...X, ice: false }); } /* 天赋·双箭：第二支找另一个敌人 */
    if (S.mods.x_fan && M.backstep) { const seen = new Set([home]); for (const a of [-0.24, 0.24]) { const T = B.near(P.x, P.y - 52, 800, seen); if (T) seen.add(T); one([v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)], T && Math.sign(T.x - P.x) === P.face ? T : null, 0.6, { ...X, ice: false }); } } /* 天赋·散射 */
    if (Q && Q.n > 1) { /* 喜灵换位以后：一次丢两颗，第二颗找另一个敌人；自己瞄的就并排飞 */
      const seen = new Set([home]); for (let i = 1; i < Q.n; i++) { const T = home ? B.near(P.x, P.y - 52, 800, seen) || home : null, w = T ? toward(T) : v, o = i % 2 ? 15 : -15; if (T) seen.add(T); one(w, T, 1, { ...X, ice: false, x: P.x + w[0] * 24 - w[1] * o, y: P.y - 52 + w[1] * 24 + w[0] * o }); }
    }
    one(v, home, X && X.strong ? 1.8 : 1, X); if (M.backstep) B.heavy(); else B.swing();
    if (skinOf(char)==="king") arrowBurst(P,S.arrows.at(-1),P.x+v[0]*24,P.y-52+v[1]*24,true); else if (P.grudgeT > 0) for (const a of S.arrows) if (!a.dist) a.grudge = true; /* 记仇时射出去的：「追星」画成红的 */
    sfx.shoot(char.id, Q ? (Q.x.coin ? "coin" : "orb") : "arrow", Q ? Q.x.kind : 0);
  }
  /* 箭射中以后（天赋）：冰箭冻住、第三箭炸开、王的箭钉住。返回 true = 接着飞（穿透，或者弹到旁边的敌人身上） */
  function flyOn(a, f) {
    if (a.ice) B.freeze(f, 1);
    if (a.boom) B.boom(f.x, f.y - f.h / 2, 100, ATK() * 1.1, { col: "#ffb36b", kb: 160, up: 140 });
    if (a.pin) B.freeze(f, 2, "pin");
    if (a.pierce) return true;
    if (a.pn > 0) { a.pn--; const seen = new Set(a.hit); let T = null; for (;;) { T = B.near(a.x, a.y, 520, seen); if (!T || (T.x - a.x) * a.dx > 0) break; seen.add(T); } a.home = T; a.flat = true; return true; } /* 穿过去，接着找前面的下一个 */
    if (a.bounce || a.hop > 0) { const own = a.hop > 0; if (own) { a.hop--; a.noEn = true; } else a.bounce = false; /* 喜灵的光球自己就会弹，弹到的那个不攒大招（一次出招只算一次）；拿了弹射再多弹一个 */ const T = B.near(f.x, f.y - f.h / 2, a.hopR || 280, a.hit); if (!T) return false; const x = T.x - a.x, y = T.y - T.h / 2 - a.y, l = Math.hypot(x, y) || 1; a.dx = x / l; a.dy = y / l; a.home = T; a.flat = true; a.dmg *= own ? a.hopK : 0.6; a.kb = 0; a.up = 0; a.boom = a.ice = false; a.dist = 0; a.range = 420; return true; } /* 弹射 */
    return false;
  }
  const toward = (T) => { const P = p(), x = T.x - P.x, y = T.y - T.h / 2 - (P.y - 52), l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  // 闲材：从地下钻出来
  function emerge() {
    const P = p(); if (P.st !== "burrow") return;
    P.act = (P.act || 0) + 1; P.st = "emerge"; P.t = 0; P.burrowCd = CD(S.mods.c_dive ? 1.5 : 3); P.emHit = new Set(); /* 天赋·深潜：冷却减半 */
    const sh = Math.round(P.max * 0.1); setBase(P, sh, 5); text(P.x, P.y - 125, "护盾 +" + sh, "#e9f2ff");
    burst(P.x, P.y, soilOf(P), 22, 260); S.shake = Math.max(S.shake, 6); sfx.emerge(skinOf(char) === "feitie" ? "feitie" : P._hare); B.heavy();
  }

  function doAttack() {
    const P = p();
    if (S.over || (LV && LV.unarmed)) return; /* 剧情：小时候的西蒙还没有弓 */
    if (char.purse && canAct() && K && K.dry()) { doHeavy(); return; } /* 洛因 */
    if (lost()) LOST.press(LCX()); /* 遗落王城：攻击键也用来开宝箱、拉拉杆、敲水晶（照样出招） */
    if (P.st === "dodge" && !DODGE_ATK) { P.buf = "attack"; return; } /* 没有闪攻的人：先记着，闪完马上出普攻 */
    if (K && K.attack && K.attack()) return; /* 潮琳：点攻 = 水弹 */
    if (P.st === "burrow") { emerge(); return; }
    if (SWIFT && P.st === "plunge") { P.buf = "attack"; return; } // 下砸途中按的键先记着，落地马上出
    if (P.st === "attack") { P.queued = true; return; }
    if (P.st === "dodge") { /* 闪攻：闪避途中出刀（这一刀不回血） */ emberBurst(); const vx = P.vx || P.face * 400, vy = P.vy; startMove("dash"); P.vx = vx; P.vy = vy * 0.5; P.dashAtk = true; P.dashSkip = new Set(P.dodgeHit); if (P.dodgeHit) P.hitSet = P.dodgeHit; sfx.swing(false, char.id); return; }
    if (!canAct() || (char.beat && beatWait(P))) return;
    if (!P.ground) return startMove("air");
    startMove("l1");
  }
  /* 天赋·余烬：闪避结束（或者闪到一半出刀）在原地炸开 */
  function emberBurst() {
    if (!S.mods.ember) return; const P = p();
    burst(P.x, P.y - 30, "#ff9a4d", 22, 260, 0); S.shake = Math.max(S.shake, 4);
    B.boom(P.x, P.y - 36, 92, ATK() * 1.2 * S.mods.ember, { col: "#ff9a4d", kb: 200, up: 160 });
  }
  // 乐尼：打中敌人回 5 点血（冲刺中出的那一刀不回）
  const LIFESTEAL = char.lifesteal || 0;
  function healOnHit() {
    const P = p();
    if (!LIFESTEAL || P.dashAtk || (P.hp >= P.max && !S.mods.w_over) || S.over) return;
    if (P.st === "attack") { if (P.lsDone) return; P.lsDone = true; } // 一刀只回一次（多段也是）
    if (S.mods.w_over) { const v = Math.min(P.hp + LIFESTEAL - P.max, P.max * 0.3 - (P.barrier || 0)); if (v > 0) setBase(P, v, 8, true); if (P.hp >= P.max) return; } /* 天赋·满溢：多出来的变成护盾 */
    P.hp = Math.min(P.max, P.hp + LIFESTEAL); sfx.heal();
  }
  function doHeavy() {
    const P = p();
    if (LV && LV.unarmed) return;
    if (K && K.heavy && K.heavy(true)) return; /* 岩心强化、潮琳水潭、藤希追云、尘洛拆解冷却、凯里号令、高尔德举盾 */
    if (RANGED && P.bsCd > 0) { doAttack(); return; } // 跳步射击 5 秒冷却，冷却中就当普通射箭
    if (char.burrow) { // 闲材：重击 = 遁地
      if (P.st === "burrow") { emerge(); return; }
      if (P.burrowCd > 0) { text(P.x, P.y - 120, `遁地 ${P.burrowCd.toFixed(1)}`, "#d8d2e6"); return; }
      if ((canAct() || P.st === "attack") && P.ground) { P.act = (P.act || 0) + 1; P.sinkHit = new Set(); P.st = "burrow"; P.t = 0; P.move = null; P.vx = 0; sfx.burrow(skinOf(char) === "feitie" ? "feitie" : P._hare); burst(P.x, P.y, soilOf(P), 16, 200); S.shake = Math.max(S.shake, 3); }
      return;
    }
    if (char.autoWave && !P.ground && (canAct() || P.st === "attack") && P.st !== "hover") { // 乐尼：空中按住重击 = 悬停蓄力（最多 3 秒），摇杆瞄方向，松手放带控制的新月斩
      P.act = (P.act || 0) + 1; P.st = "hover"; P.t = 0; P.move = null; P.vx = 0; P.vy = 0; burst(P.x, P.y - 50, glowOf(P, C.glow), 8, 120); return;
    }
    // 按住攻击会先出一下普攻，再接重击：允许重击打断普攻
    if (!canAct() || (!P.ground && !RANGED) || (P.st === "attack" && P.move === "heavy")) return; // 西蒙：空中也能跳步射击
    startMove("heavy");
  }
  // 大招：按下 → 角色停住（空中也停），世界几乎静止，拖动瞄准；松手放出。最多瞄 3 秒
  function doSkill() {
    const P = p();
    if (LV && LV.unarmed) return;
    if (K && K.skill && K.skill()) return; /* 恒定、乘风、复刻、称王、护到最后（潮琳的开渠走下面的瞄准） */
    if (S.over || P.en < 100 || P.oathPending || P.st === "hurt" || P.st === "skill" || P.st === "aim" || P.st === "burrow" || P.st === "emerge") return;
    if (char.burnSkill) { // 闲材：焚卷——烧光敌人身上的蜡烛，蜡烛换护盾，重置遁地，果断 3 秒
      P.en -= 100; P.ultAt = P.anim; S.flash = 0.3; S.shake = 10; sfx.skill(char.id, P._hare ? "hare" : skinOf(char) === "feitie" ? "feitie" : null);
      text(P.x, P.y - 130, char.skill.name, C.glow, true);
      if (!P._hare && !P._ft) S.parts.push({ ring: true, x: P.x, y: P.y - 40, vx: 0, vy: 0, g: 0, life: 0.35, col: "#ff9a5c" });
      if (!P._hare && !P._ft) for (let i = 0; i < 26; i++) burst(P.x + rand(-170, 170), P.y - rand(0, 40), i % 2 ? "#ff9a5c" : "#ffd27a", 1, 220);
      let candles = 0, burnt = 0;
      for (const f of S.foes) {
        if (f.st === "dead" || f.under || Math.abs(f.x - P.x) > 210 || Math.abs(f.y - P.y) > 160) continue;
        const n = f.records || 0; candles = Math.max(candles, Math.min(5, n)); burnt += n;
        const e = P.enDone; P.enDone = true; hitFoe(f, ATK() * (1.2 + 0.9 * n), 220, 220, Math.sign(f.x - P.x) || P.face, true, false, true); P.enDone = e;
        f.burnT = 4; f.burnDps = ATK() * (0.25 + 0.07 * n); f.burnTick = 0.5; // 焚卷：之后 4 秒烈火
        if (n >= 5 && f.type !== "boss" && f.st !== "dead") { f.st = "hurt"; f.stun = 1; f.plan = null; text(f.x, f.y - f.h - 40, "眩晕", "#ffd27a"); }
        f.records = 0;
      }
      if (candles > 0) { const sh = Math.round(P.max * 0.1 * candles), take = S.mods.c_ash ? 0 : Math.min(sh, Math.max(0, Math.floor(P.hp) - 1)); P.hp -= take; setBase(P, sh, 5, true); text(P.x, P.y - 112, S.mods.c_ash ? `护盾 +${sh}` : `血转盾 ${sh}`, "#e9f2ff", true); }
      if (S.mods.c_ash) P.en = Math.min(EN_MAX, P.en + Math.min(60, burnt * 8)); /* 天赋·灰烬重燃 */
      P.burrowCd = 0; P.decisiveT = 3; P.armorT = Math.max(P.armorT || 0, 3); B.ult();
      return;
    }
    if (char.sealSkill) { // 乐尼：破魔——清掉场上的弹，附近的敌人被震住，长夜之影 6 秒内放不了招
      P.en -= 100; S.flash = 0.3; S.shake = 10; sfx.skill(char.id); P.ultAt = P.anim; /* 逐帧动画：放破魔的画面（只管画） */
      text(P.x, P.y - 130, char.skill.name, C.glow, true); burst(P.x, P.y - 40, glowOf(P, C.glow), P._aur || P._box ? 12 : 30, 300, 0);
      if (!P._aur && !P._box) S.parts.push({ ring: true, x: P.x, y: P.y - 40, vx: 0, vy: 0, g: 0, life: 0.35, col: C.glow });
      S.shots = [];
      for (const f of S.foes) {
        if (f.st === "dead" || f.under) continue;
        f.sealT = 6;
        if (Math.abs(f.x - P.x) < 260 && Math.abs(f.y - P.y) < 200) {
          const e = P.enDone; P.enDone = true; hitFoe(f, ATK(), 220, 200, Math.sign(f.x - P.x) || P.face, false); P.enDone = e; // 破魔本身不攒能量
          if (f.type !== "boss" && f.st !== "dead") { f.st = "hurt"; f.stun = 0.8; f.plan = null; }
        }
      }
      if (S.mods.l_ring) { const one = new Set(), ring = {}; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, dx = Math.cos(a), dy = Math.sin(a); crescent({ x: P.x + dx * 30, y: P.y - 50 + dy * 30, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: one, ring, noCC: true, noEn: true, pw: 0.75 }); } sfx.shoot(char.id, "wave"); } /* 天赋·破魔环：八道一起算，一个敌人只挨一次 */
      B.ult();
      return;
    }
    if (char.lifeSkill) { // 未结：第一次存第二条命，之后强化 3 秒
      P.en -= 100; P.ultAt = P.anim; S.flash = 0.2; S.shake = 6; sfx.skill(char.id);
      if (!P.lifeUsed) { P.lifeUsed = true; P.spareLife = true; text(P.x, P.y - 130, "第二条命", C.glow, true); }
      else { P.buffT = S.mods.w_long ? 6 : 3; text(P.x, P.y - 130, "强化", "#ffe08a", true); }
      if (!P._wick) burst(P.x, P.y - 40, C.glow, 24, 260, 0); B.ult(); return;
    }
    if (!SWIFT) { // 塞连斯的大招：2.5 秒霸体
      P.en -= 100; P.armorT = S.mods.s_calm ? 4 : 2.5; P.ultAt = P.anim; P.oathPending = char.id === "selians"; S.flash = 0.2; S.shake = 6; sfx.skill(char.id);
      text(P.x, P.y - 130, (char.pveSkillName || char.skill.name), C.glow, true); burst(P.x, P.y - 40, C.glow, 24, 260, 0); B.ult();
      return;
    }
    P.st = "aim"; P.t = 0; P.vx = 0; P.vy = 0; P.inv = Math.max(P.inv, 0.3);
    S.aiming = performance.now(); S.aimVec = null; S.aimVecUsed = false;
  }
  function aimVec() {
    const P = p();
    let v = S.aimVec;
    if ((!v || Math.hypot(v[0], v[1]) < 0.3) && char.bowSkill) { const T = nearFoe(1400, true); if (T) { const vx = T.x - P.x, vy = (T.y - T.h / 2) - (P.y - 52), l = Math.hypot(vx, vy) || 1; return [vx / l, vy / l]; } } // 西蒙大招：没拖就自动瞄最近的怪（只瞄怪，不瞄箱子、钟）
    if (!v || Math.hypot(v[0], v[1]) < 0.3) v = Math.hypot(input.ax, input.ay) >= 0.3 ? [input.ax, input.ay] : null;
    if (!v) { const kx = (input.right ? 1 : 0) - (input.left ? 1 : 0), ky = (input.down ? 1 : 0) - (input.up ? 1 : 0); if (kx || ky) v = [kx, ky]; }
    if (!v) v = [P.face, 0];
    const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l];
  }
  function releaseSkill() {
    const P = p();
    if (P.st !== "aim") return;
    const [dx, dy] = aimVec();
    if (dx) P.face = Math.sign(dx);
    if (K && K.release) { S.aiming = 0; K.release(dx, dy); return; } /* 潮琳·开渠 */
    P.bowCharge = clamp((performance.now() - S.aiming) / 1000, 0, 1); // 西蒙：蓄了多久
    S.aiming = 0; P.en -= 100; P.quickWave = false; P.st = "skill"; P.t = 0; P.inv = Math.max(P.inv, 0.4); P.aimDir = [dx, dy];
    S.flash = 0.25; S.slow = 0.15; sfx.skill(char.id); B.ult();
    text(P.x, P.y - 130, (char.pveSkillName || char.skill.name), C.glow, true);
  }
  // 空中往下拉：快速下砸，落地造成统一下砸伤害
  function doPlunge() {
    const P = p();
    if (S.over || P.ground || P.st === "hurt" || P.st === "skill" || P.st === "aim" || P.st === "plunge" || P.st === "land") return;
    // 门槛：二段跳之后，或者离脚下的地面 / 平台够高（约 130）才能下砸
    const floor = S.plats.filter((pl) => P.x > pl.x - 6 && P.x < pl.x + pl.w + 6 && GROUND - pl.h > P.y).reduce((m, pl) => Math.min(m, GROUND - pl.h), GROUND);
    if (P.jumps < 2 && floor - P.y < 130) { if (P.st !== "dodge" && P.st !== "attack") P.vy = Math.max(P.vy, 1300); return; } // 不够格下砸：只快速落下，没有伤害
    P.act = (P.act || 0) + 1; P.st = "plunge"; P.t = 0; P.vx = 0; P.vy = 1500; P.inv = Math.max(P.inv, 0.15); P.buf = null; P.enDone = false;
  }
  function plungeLand() {
    const P = p();
    P.st = "land"; P.t = 0; P.vx = 0; S.shake = 10; sfx.land(true); S.stop = SWIFT ? 0 : 0.06; // 落地顿帧：灵动型不顿，免得手感发黏
    burst(P.x, P.y, P._pd ? "#ffd27a" : P._yx ? "#ffc24a" : P._voyage ? "#9fe4ff" : P._shadow ? "#ffc860" : P._aur ? "#d9f3ff" : P._wick ? "#ffb347" : P._bloom ? "#ff9fae" : P._lava ? "#ff9a2e" : P._kite ? "#ffd58a" : P._box ? "#ff9a3c" : P._thief ? "#e2b2ff" : P._koi ? "#a9f6e6" : P._star ? "#d3ecff" : "#ffe08a", 26, 320); burst(P.x, P.y, "#8c85a8", 14, 200);
    S.parts.push({ ring: true, x: P.x, y: P.y, vx: 0, vy: 0, g: 0, life: 0.35, col: P._pd ? "#ffd27a" : P._yx ? "#ffc24a" : P._voyage ? "#9fe4ff" : P._shadow ? "#ffc860" : P._aur ? "#7fdcff" : P._wick ? "#ffb347" : P._bloom ? "#ff9fae" : P._lava ? "#ff9a2e" : P._kite ? "#ffd58a" : P._box ? "#ff9a3c" : P._thief ? "#e2b2ff" : P._koi ? "#a9f6e6" : P._star ? "#d3ecff" : "#ffe08a" });
    const radius=S.mods.echo?180:120;
    let hit=false;
    if (S.street) SK.hit(P.x - radius, P.x + radius, P.y - 60, P.y + 12, new Set());
    for (const f of S.foes) if (f.st !== "dead" && !f.under && Math.abs(f.x - P.x) < radius && Math.abs(f.y - P.y) < 90){
      const hp=f.hp;
      hitFoe(f, Math.round(PLUNGE_DAMAGE * S.mods.atk * B.atk()), 320, 300, Math.sign(f.x - P.x) || 1, true, false, false, true);
      if(f.hp<hp)hit=true;
      healOnHit();
    }
    if(S.mods.echo && hit)gainEn(15);
    if (lost()) LOST.plunge(LCX()); /* 遗落王城：砸开有裂缝的地板 */
  }
  function ladderAt(P) { /* 人正对着的梯子 */
    for (const L of (S.plats && S.plats.structs) || []) if (L.kind === "ladder" && Math.abs(P.x - (L.x + L.w / 2)) < 24 && P.y >= GROUND - L.top - 6 && P.y <= GROUND - L.base + 2) return L;
    return null;
  }
  function grabLadder(L) { const P = p(); P.climb = L; P.vx = 0; P.vy = 0; P.ground = false; P.jumps = 0; P.st = "idle"; }
  function doJump() {
    const P = p();
    if (K && K.locked && K.locked()) return; /* 岩心恒定：不能跳 */
    if (lost() && LOST.jump(LCX())) return; /* 遗落王城：在深水里按跳 = 往上划 / 跳出水面 */
    if (P.st === "burrow") { emerge(); return; }
    if (SWIFT && P.st === "plunge") { P.buf = "jump"; return; }
    if (P.climb) { if (!(input.left || input.right || Math.abs(input.ax) > 0.3)) return; P.climb = null; P.jumps = 0; P.ground = true; } /* 在梯子上：按跳（摇杆上推）是接着往上爬；带着左右方向按跳才跳下来 */
    else if (castle() && canAct() && (P.st === "idle" || P.st === "run" || P.st === "jump")) { const L = ladderAt(P); if (L && P.y > GROUND - L.top + 6) { grabLadder(L); return; } } /* 站在梯子前按跳（摇杆上推）：抓住梯子 */
    if (!canAct() || (P.st === "attack" && !SWIFT)) return; // 灵动型出招时也能跳
    if (P.ground || P.jumps < 2) {
      if (P.st === "attack") { const M = P.M || (P.move && mv(P.move)); if (M && M.shoot && !P.shot) { P.shot = true; fireArrow(M); } P.move = null; P.M = null; } // 西蒙：箭还没射就跳，先射再跳（不吞箭）；只有真的跳了才取消出招（不然会卡在“出招但没有招式”的状态）
      sfx.jump(char.id, !P.ground); P.vy = -ST.jump * (P.ground ? 1 : 0.85); P.ground = false; P.jumps++;
      P.st = "jump"; if (!isLimited(char)) burst(P.x, P.y, "#cfc6e6", 6, 100); /* 「限定」的跳跃是自己的一套：脚下不冒灰，落地也不 */
    }
  }
  function doDodge() {
    const P = p();
    if (SWIFT && P.st === "plunge") { P.buf = "dodge"; return; } // 下砸途中按的键先记着，落地马上出
    if (K && K.locked && K.locked()) return; /* 岩心恒定：不能闪 */
    if (K && K.dodge && K.dodge()) return; /* 潮琳：开渠后 1.5 秒内按闪避，穿到水潭 */
    if (S.over || P.st === "hurt" || P.st === "dodge" || P.st === "skill" || P.st === "burrow" || P.st === "emerge" || (P.st === "land" && !SWIFT) || P.dodgeCd > 0) return;
    if (!SWIFT && P.st === "attack" && P.M && P.t < P.M.a1) return; // 重剑：出手那一下不能用闪避取消
    if (!P.ground) { if ((P.airDash | 0) >= (S.mods.step ? 2 : 1)) return; P.airDash = (P.airDash | 0) + 1; } // 空中只能冲一次（天赋·踏月：两次）
    // 朝摇杆（或方向键）指的方向冲：上、下、斜都行；没推就往面朝的方向冲
    let dx = input.ax, dy = input.ay;
    if (input.dodgeDir && performance.now() - input.dodgeT < 150) { dx = input.dodgeDir[0]; dy = input.dodgeDir[1]; input.dodgeDir = null; }
    // 摇杆刚好回到中间（比如二段跳时手指松开）：用 0.4 秒内推过的方向
    if (Math.hypot(dx, dy) < 0.3 && input.lt && performance.now() - input.lt < 400) { dx = input.lx; dy = input.ly; }
    if (Math.hypot(dx, dy) < 0.3) { dx = (input.right ? 1 : 0) - (input.left ? 1 : 0); dy = (input.down ? 1 : 0) - (input.up ? 1 : 0); }
    if (!dx && !dy) dx = P.face;
    if (P.ground && dy > 0) dy = 0;                 // 站在地上不能往地里冲
    if (!dx && !dy) dx = P.face;
    const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    [dx, dy] = snap8(dx, dy); // 吸附到 8 个方向
    P.dodgeBack = !!dx && Math.sign(dx) !== P.face;
    P.dodgeVertical = Math.sign(dy);
    if (dx) P.face = Math.sign(dx);
    P.act = (P.act || 0) + 1; P.st = "dodge"; P.t = 0; P.inv = 0.3; P.dodgeCd = CD(S.mods.step ? 0.2 : 0.4) * (S.big && SK.quick() ? 0.5 : 1); B.dodge(); P.dodgeHit2 = new Set(); if (S.mods.counter) P.counterT = 1.3; /* 天赋·闪反 */ P.perfectWin = 0.16; P.dodgeHit = new Set(); P.buf = null; P.enDone = false; sfx.dodge(char.id);
    P.vx = dx * 620; P.vy = dy * 600; P.dashUp = dy < -0.2; P.dashPose = dashPose(dx, dy, P.face); P.ghostT = 0;
    if (dy < 0) P.ground = false;
  }

  function hurtPlayer(dmg, fromX, src) { /* src：打过来的怪 / 弹（不一定有） */
    const P = p(); if (P.stand) { P.stand(dmg, fromX, src); return; } /* 打在拐杖上、打在费尔的靠山身上 */
    if (S.over) return;
    if (char.resist) dmg = Math.max(1, Math.round(dmg * (1 - char.resist))); // 伤害抗性
    if (P.inv > 0) {
      if (P.st === "dodge" && P.perfectWin > 0 && !P.perfected) { // 完美闪避
        P.perfected = true; S.slow = 0.7; S.tl.dodge++; gainEn(30); sfx.perfect(); B.perfect();
        text(P.x, P.y - 110, "完美闪避", "#9fe7ff", true); burst(P.x, P.y - 40, "#9fe7ff", 16, 180, 0);
      }
      return;
    }
    if (K && K.hurt) { dmg = K.hurt(dmg, fromX, src); if (dmg == null) return; } /* 岩心恒定 / 减伤、尘洛看透、高尔德举盾 / 盾墙 / 硬化、潮琳记下伤害、藤希掉风势 */
    dmg = B.hurt(dmg, fromX, src); if (dmg == null) return; /* 天赋：残影、拼刀、月钟躲开这一下，各种减伤，荆棘、反震还手 */
    if (S.mods.guard && !(P.guardCd > 0) && dmg > 0) { P.guardCd = 5; setBase(P, Math.round(P.max * 0.15), 4); text(P.x, P.y - 120, "后手", "#9fe7ff"); } /* 天赋·后手：5 秒一次，挨打前先出一层盾 */
    if (char.grudge) P.grudgeT = P.grudgeMax = char.grudge.t * (S.mods.x_grudge ? 2 : 1); // 西蒙：记仇
    if (P.barrier > 0 && dmg > 0) { // 护盾：有盾时这一下减 10%，先扣盾，打破了剩下的扣血
      const want = dmg * 0.9; let a; if (want <= P.barrier) { a = Math.max(1, Math.round(want)); dmg = 0; } else { a = P.barrier; dmg = Math.max(0, Math.round(want - P.barrier)); }
      absorb(P, a); num(P.x - 18, P.y - 100, a, "shield");
      if (dmg <= 0) { P.inv = 0.3; burst(P.x, P.y - 40, "#e9f2ff", 10, 180, 0); return; }
    }
    if (S.big && NT.D.most) dmg = Math.min(dmg, Math.round(P.max * NT.D.most)); /* 归弃：再狠的一下也最多掉四成血，不会满血被秒 */
    if (P.shield > 0) { P.shield--; P.inv = 0.6; text(P.x, P.y - 100, "月之盾", "#f3e9cc", true); burst(P.x, P.y - 40, "#f3e9cc", 16, 200, 0); return; }
    if (P.armorT > 0 || (K && K.armored && K.armored()) || (!SWIFT && P.st === "attack" && (P.move !== "heavy" || S.mods.s_armor || slamArmor(P, P.M)))) { // 霸体：挨打照样掉血，但不会被打断
      P.hp -= dmg; P.inv = 0.3; P.regen = 0; S.shake = 5; B.lost(dmg);
      burst(P.x, P.y - 40, "#ff6b7a", 8, 200); paid(P, dmg); num(P.x, P.y - 90, dmg, "hit", { pre: "-" });
      if (P.hp <= 0) fallen();
      return;
    }
    P.hp -= dmg; P.inv = 0.7; P.regen = 0; S.combo = 0; sfx.hurt(); B.lost(dmg);
    P.st = "hurt"; P.t = 0; P.move = null;
    const dir = Math.sign(P.x - fromX) || 1;
    P.vx = dir * 260; P.vy = -220; P.ground = false;
    S.shake = 9; S.stop = 0.06;
    burst(P.x, P.y - 40, "#ff6b7a", 14, 240);
    paid(P, dmg); num(P.x, P.y - 90, dmg, "hit", { pre: "-" });
    if (P.hp <= 0) fallen();
  }
  function scorch(dmg, x) { /* 踩在火里：一点一点掉血，不会被打断，也没有无敌时间 */
    const P = p(); if (S.over || P.stand || P.inv > 0 || P.hp <= 0 || P.st === "burrow") return;
    if (char.resist) dmg *= 1 - char.resist; dmg = Math.max(1, Math.round(dmg));
    if (P.barrier > 0) { const a = Math.min(P.barrier, dmg); absorb(P, a); dmg -= a; num(P.x - 18, P.y - 96, a, "shield", { small: true }); if (dmg <= 0) return; }
    P.hp -= dmg; P.regen = 0; paid(P, dmg); num(P.x + rand(-12, 12), P.y - 84, dmg, "hit", { pre: "-", small: true }); burst(P.x, P.y - 6, "#ff9a5c", 4, 120);
    if (P.hp <= 0) fallen(); void x;
  }
  function fallen() { /* 血没了：第二条命 → 归潮 → 回光 → 源晶额外生命，都没有才问要不要复活 */
    const P = p();
    if (P.spareLife) { revive(); return; }
    if (K && K.fatal && K.fatal()) return; /* 潮琳·归潮 */
    if (S.mods.life && !P.lifeSpent) { P.lifeSpent = true; revive("回光"); return; } /* 天赋·回光 */
    if (P.paidLife) { P.paidLife = false; revive("额外生命"); P.hp = Math.max(1, Math.round(P.max * 0.55)); P.inv = 2.2; return; }
    P.hp = 0; P.st = "dead"; S.over = true; S.slow = 0.8; sfx.ko(char.id);
    if (LV) { lvEnd(false, LV.deathText || "倒下了"); return; }
    const maxR = 2, used = S.paidRevives || 0;
    if (!LV && hooks.onOfferRevive && used < maxR) {
      S.awaitRevive = true; const run = S;
      hooks.onOfferRevive({
        used, left: maxR - used, endless: MODE === "endless",
        revive: () => S === run && paidRevive(),
        giveUp: () => S === run && finishFall()
      });
      return;
    }
    finishFall();
  }
  function finishFall() {
    if (!S || S.won) return;
    S.awaitRevive = false; S.over = true; const run = S;
    setTimeout(() => S === run && hooks.onGameOver && hooks.onGameOver({ score: finalScore(S.score), night: S.night, crystals: S.crystals - S.banked, total: S.crystals, best: S.best, kills: NT.kills, streak: NT.streakBest, big: S.big, mode: MODE, paidHelp: !!S.paidHelp }), 400);
  }
  function paidRevive() { /* 花源晶站起来：满血、两秒无敌、身边的怪被震开 */
    if (!S || !S.awaitRevive) return false;
    const P = p(); S.awaitRevive = false; S.over = false; S.slow = 0; S.paidHelp = true; S.paidRevives = (S.paidRevives || 0) + 1;
    P.hp = P.max; P.st = "idle"; P.t = 0; P.move = null; P.inv = 2.2; P.vx = 0; P.vy = 0; P.regen = 0;
    for (const f of S.foes) {
      if (f.st === "dead") continue;
      const dx = f.x - P.x; if (Math.abs(dx) > 260) continue;
      f.vx = (Math.sign(dx) || 1) * 480; f.hit = 0.2;
    }
    S.flash = 0.35; sfx.revive();
    text(P.x, P.y - 130, "源晶复活", "#9fe7ff", true); burst(P.x, P.y - 40, "#9fe7ff", 28, 280, 0);
    return true;
  }

  // 未结的第二条命：血归零时原地满血站起来
  function revive(name) {
    const P = p();
    if (!name) P.spareLife = false; P.hp = P.max; P.inv = 1.5; P.regen = 0;
    S.flash = 0.3; S.slow = 0.4; sfx.revive();
    text(P.x, P.y - 130, name || "未结", name ? "#ffe9b0" : C.glow, true); if (!P._wick) burst(P.x, P.y - 40, C.glow, 28, 280, 0);
    if (!name && S.mods.w_again) { P.buffT = 6; if (!P.lifeTwice) { P.lifeTwice = true; P.lifeUsed = false; } B.boom(P.x, P.y - 46, 210, ATK() * 6, { col: C.glow, kb: 420, up: 260 }); } /* 天赋·再来一次：炸开一圈、直接强化，还能再存一次 */
  }
  function propsBroke(list) { /* 打碎道具：木箱随机掉生命 / 能量 / 源晶，水晶掉源晶，易碎墙露出暗室 */
    const P = p();
    for (const q of list) {
      if (q.kind === "crate") { if (S.big) DB.smash("crate", q.x, GROUND - q.h, P.face); burst(q.x, GROUND - q.h - 15, "#a07850", 14, 160); const r = Math.random();
        if (r < 0.3) { P.hp = Math.min(P.max, P.hp + 10); text(q.x, GROUND - q.h - 50, "生命 +10", "#90ffc1"); }
        else if (r < 0.55) { gainEn(15); text(q.x, GROUND - q.h - 50, "能量 +15", "#ffe38f"); }
        else if (r < 0.85) { const g = GEM(3 + Math.floor(Math.random() * 5)); S.crystals += g; text(q.x, GROUND - q.h - 50, `+${g}◆`, "#9fe7ff"); } }
      else if (q.kind === "crystal") { const g = GEM(6 + Math.floor(Math.random() * 6)); S.crystals += g; burst(q.x, GROUND - q.h - 18, "#b39dff", 18, 200); text(q.x, GROUND - q.h - 55, `水晶 · +${g}◆`, "#c4b5fd"); }
      else if (q.kind === "bwall") { burst(q.x, GROUND - q.h - 40, "#9a8f86", 24, 220); S.shake = Math.max(S.shake, 6); text(q.x, GROUND - q.h - 100, "墙后面有暗室", "#ffe08a", true); }
    }
  }
  /* fixed：伤害写死，不浮动；kit：game-heroes.js 里打出来的（潮琳的水弹、凯里的手下……），也是写死的，但天赋照样算 */
  const addPts = (d) => { S.score += S.big ? d * NT.ptsK() : d; };
  const finalScore = (v) => Math.min(9999999, Math.round(v)); /* 排行榜的规则最多收到七位数 */
  /* heavy 写 2：重击键打出来的，数字是黄的；写 true：只是打得重（第三刀、下砸、大招） */
  function hitFoe(f, dmg, kb, up, dir, heavy, noCC, noRec, fixed = false, kit = false, pure = false) { /* pure：真伤（岩谷），不吃护罩、石头身子、举着的盾 */
    f.sleep = false;
    if (f.st === "dead") return;
    if (f.kind === "weiyuan" && WY.blockHit(f)) return; // 伪源不朽的时候砍不动（拿着分裂花的那一刀除外）
    if (f.story && f.block && f.block(f, dir, dmg)) { f.hitT = 0.12; return; } /* 剧情关卡：举着盾的正面打不动 */
    const P = p();
    if (char.recorder && dmg > 0 && !noRec && f._recAct !== P.act) { f._recAct = P.act; f.records = Math.min(char.recorder, (f.records || 0) + 1); } // 闲材：打出伤害就点蜡烛（大招不算），同一个动作对同一个敌人只点一根
    const main = !fixed || kit, more = main ? S.mods.crit + B.crit(f) : 0; /* 天赋只认 main：普攻、重击、大招、手下；下砸这种固定伤害不算 */
    const cnt = main && S.mods.counter && P.st !== "dodge" && (P.counterT > 0 || (P.cntAct === P.act && P.st === "attack" && P.M && P.M.multi && !P.M.twin)); if (cnt) { P.counterT = 0; P.cntAct = P.act; } /* 天赋·闪反：闪完第一刀必暴击（一刀分三段的，三段都暴击） */
    const rate = fixed ? (more > 0 || (main && S.mods.critD) ? 0.12 + more : 0) : 0.12 + more; /* 伤害写死的（潮琳的水弹……）本来不暴击，拿了暴击类的天赋才开始算 */
    const k = main ? B.boost(f) * (K && K.boost ? K.boost(f) : 1) : 1, crit = cnt || (rate > 0 && Math.random() < rate), cm = crit ? 1.6 + S.mods.critD : 1;
    if (!fixed) dmg = Math.round(dmg * k * cm * rand(0.9, 1.1)); else if (k * cm !== 1) dmg = Math.max(1, Math.round(dmg * k * cm));
    if (S.big) { /* 盾牌挡住、护罩吃掉、石头身子减伤、地底下打不到（foes.js） */
      if (pure && f.under) return; if (pure && f.guard && dir === -f.face) noCC = true; /* 正面举着盾：血照掉，人打不僵 */
      const v = pure ? dmg : FO.guard(f, dmg, dir, heavy, false); if (v === 0) return;
      if (f.blocked) { f.blocked = false; noCC = true; }
      dmg = v < 0.5 ? 0 : Math.max(1, Math.round(v));
    }
    f.hp -= dmg; if (K && K.dealt) K.dealt(f, dmg); f.hitT = 0.12;
    f.flinch = 0.12; f.flinchDir = dir; sfx.hit(heavy); if (P._pd && dmg > 0) pdHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._yx && dmg > 0) yxHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._aur && main && dmg > 0) auroraHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._deer && main && dmg > 0) deerHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._lamb && main && dmg > 0) lambHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._par && dmg > 0) parHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, kit || !main); if (P._thief && main && dmg > 0) thiefHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._koi && main && dmg > 0) koiHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._star && main && dmg > 0) starHit(P, f, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._voyage && main && dmg > 0) voyageHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._shadow && main && dmg > 0) shadowHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._box && main && dmg > 0) boxHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._kite && main && dmg > 0) kiteHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._lava && main && dmg > 0) lavaHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._bloom && main && dmg > 0) bloomHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._wick && main && dmg > 0) wickHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._fw && main && dmg > 0) fwHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1); if (P._ram && main && dmg > 0) ramHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir); if (P._har && main && dmg > 0) harvestHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1, dir, !!pure);
    if (char.recorder && dmg > 0 && !noRec) { f.burnT = Math.max(f.burnT || 0, 2.5); f.burnDps = Math.max(f.burnT > 2.5 ? f.burnDps || 0 : 0, ATK() * 0.3); f.burnTick = f.burnTick || 0.5; if (P._hare) hareHit(P, f.x, f.y - f.h * 0.55, heavy ? 1.3 : 1); if (P._ft) feitieHit(P, f.x, f.y - f.h * 0.55); } // 闲材：灼烧
    addPts(dmg); S.combo++; S.comboT = 2.4; S.best = Math.max(S.best, S.combo);
    if (!p().enDone) { p().enDone = true; gainEn(enFor(p().move === "heavy" || p().st === "land") * S.mods.energy); } // 一次出招只算一次
    if (S.mods.steal) p().hp = Math.min(p().max, p().hp + S.mods.steal);
    if (!f.quiet) { if (dmg) num(f.x + rand(-10, 10), f.y - f.h - 10, dmg, kindOf(pure, heavy === 2), { post: crit ? "!" : "" }); else text(f.x + rand(-10, 10), f.y - f.h - 10, "护罩", "#e9f2ff"); } /* 暴击不另占一种颜色，数字后面带个叹号 */
    burst(f.x, f.y - f.h * 0.55, crit ? "#ffcf70" : "#d8ecff", crit ? 12 : 7, 220);
    S.stop = Math.max(S.stop, heavy ? 0.09 : 0.045);
    S.heat = (S.heat || 0) + 1; S.shake = Math.max(S.shake, (heavy ? 7 : 3) * clamp(1.2 - S.heat * 0.25, 0.15, 1)); /* 打中得越密晃得越轻：怪少的时候和原来一样，一大群的时候画面不会一直抖 */
    if (f.onHit) f.onHit(f, dmg, dir);
    if (!noCC && !f.solidHit) knock(f, kb, up, dir, heavy);
    if (main) B.hit(f, dmg, { crit, dir }); /* 天赋：打中之后的（冰、火、毒、穿到身后……） */
    if (f.hp <= 0) killFoe(f);
  }

  /* 打僵、推开（不掉血）。重甲敌人有霸体：要先打掉韧性。首领推不动 */
  function knock(f, kb, up, dir, heavy) {
    f.poise -= heavy ? 40 : 12;
    if (!(f.poise <= 0 || f.armor === 0)) return;
    if (f.type !== "boss") {
      f.st = "hurt"; f.stun = heavy ? 0.6 : 0.32; f.plan = null;
      f.vx = dir * kb * (f.type === "brute" ? 0.5 : 1);
      if (up && !f.fly) { f.vy = -up; f.ground = false; }
      if (f.fly) { f.vy = up ? -120 : 60; }
    }
    if (f.armor && f.poise <= 0) { f.poise = f.armor; if (f.type !== "boss") text(f.x, f.y - f.h - 30, "破防", "#ffd36b"); }
  }

  function killFoe(f) {
    if (S.p.stand) { const T = S.p; S.p = T.me; try { killFoe(f); } finally { S.p = T; } return; } /* 正朝拐杖走的怪死了：奖励还是给喜灵 */
    if (f.st === "dead") return;
    if (f.story) { f.st = "dead"; f.t = 0; f.vx = 0; if (!f.quiet) { sfx.foeDie(false); burst(f.x, f.y - f.h / 2, f.blood || "#c9b48c", 12, 220); } if (f.onDie) f.onDie(f); return; } /* 剧情关卡的敌人：不掉源晶、不掉血球 */
    f.st = "dead"; f.t = 0; sfx.foeDie(f.type === "boss" || f.kind === "weiyuan"); sfx.coin();
    if (f.kind === "weiyuan") WY.onDeath(f);
    if (f.type === "feast") text(f.x, f.y - 70, "连接断了", "#f6e6ff");
    const I = S.big ? infoOf(f.type) : null; /* free：叫出来的、裂出来的，不给（小肉团给一点） */
    const gem = I ? GEM(f.free ? (f.small ? 1 : 0) : I.gem * (f.elite ? 4 : 1)) : GEM(REWARDS[f.type] || (additions[f.type] ? (f.h>90?6:2) : 1));
    S.crystals += gem; S.score += f.type === "boss" ? 500 : f.ax2 ? 150 : 30;
    if (gem) { text(f.x, f.y - f.h - 34, "+" + gem + "◆", "#9fe7ff"); if (I) NT.gemPop(); }
    burst(f.x, f.y - f.h / 2, f.type === "boss" ? "#b59cff" : "#9fbfa8", f.type === "boss" ? 50 : 18, 300);
    if (f.type === "boss") { S.shake = 16; S.slow = 1; p().hp = Math.min(p().max, p().hp + 30); text(p().x, p().y - 140, "+30 生命", "#9ff0b0"); }
    else if (Math.random() < (S.mods.food ? 0.22 : 0.08) * (S.big ? NT.D.drop : 1)) S.orbs = (S.orbs || []).concat({ x: f.x, y: (S.street ? FO.floorAt(f.x, f.y) : GROUND) - 20, life: 9 }); /* 天赋·干粮：更容易掉。困难、归弃掉得少（night.js 的 drop） */
    B.kill(f); if (K && K.kill) K.kill(f); /* 霍纳：打倒一个也算 */
    if (S.big) { NT.kill(f); FO.onDeath(f); if (DB.fall(f)) f.apart = true; } /* 天赋进度、连杀；会炸的、会裂的 */
  }

  // ---------------- 平台 ----------------
  function platUnder(e, y) {
    return S.plats.some((pl) => Math.abs(GROUND - pl.h - y) < 2 && e.x > pl.x - 6 && e.x < pl.x + pl.w + 6);
  }
  function landOn(e, prevY) {
    for (const pl of S.plats) {
      const top = GROUND - pl.h;
      if (pl.kind === "rung" && (e.vy > 320 || (e === S.p && input.down))) continue;
      if (e === S.p && e.dropT > 0 && Math.abs(pl.h - e.dropH) < 2) continue; /* 城堡地宫：往下跳只穿过脚下这一块，下面的地板照样接住 */ /* 梯子：往下掉得快、按着下就穿过横档 */
      if (prevY <= top + 1 && e.y >= top && e.x > pl.x - 6 && e.x < pl.x + pl.w + 6) return top;
    }
    return 0;
  }

  // ---------------- 更新 ----------------
  function update(dt) {
    S.time += dt;
    const P = p();
    // 计时器
    P.counterT = (P.counterT || 0) - dt; P.guardCd = (P.guardCd || 0) - dt; /* 天赋计时 */
    P.inv -= dt; P.hReady = (P.hReady || 0) - dt; if (P.hReady <= 0) P.hReady = 0; P.dodgeCd = (P.dodgeCd || 0) - dt; P.perfectWin = (P.perfectWin || 0) - dt; P.armorT = (P.armorT || 0) - dt; P.buffT = (P.buffT || 0) - dt;
    P.bsCd = Math.max(0, (P.bsCd || 0) - dt); P.kbCd = Math.max(0, (P.kbCd || 0) - dt); P.burrowCd = Math.max(0, (P.burrowCd || 0) - dt); P.decisiveT = Math.max(0, (P.decisiveT || 0) - dt); P.grudgeT = Math.max(0, (P.grudgeT || 0) - dt);
    P.t += lungeClock(P, P.M, dt); P.anim += dt;
    if (P.oathPending && P.anim - P.ultAt >= OATH_IMPACT_AT) {
      P.oathPending = false;
      if (!S.over && ultimatePose(char, P.st, OATH_IMPACT_AT, P.ground)) {
        S.shake = Math.max(S.shake, 7);
        const enDone = P.enDone;
        P.enDone = true;
        for (const f of S.foes) {
          const front = (f.x - P.x) * P.face;
          if (f.st === "dead" || f.under || front < -5 || front > 130 || f.y < P.y - 90 || f.y - f.h > P.y + 8) continue;
          hitFoe(f, ATK() * 2, 0, 0, P.face, true, true, true);
        }
        P.enDone = enDone;
      } else P.ultAt = null;
      if (S.mods.s_wave && !S.over) { S.waves.push({ x: P.x + P.face * 40, y: P.y - 62, dx: P.face, dy: 0, dir: P.face, dist: 0, hit: new Set(), noCC: true, noEn: true, big: 1.5 }); S.shake = Math.max(S.shake, 10); sfx.shoot(char.id, "wave"); } /* 天赋·誓约之剑：接着出手把那一剑盖掉了，剑气也照样飞出去 */
    }
    // 被动：不死先生的赐福
    P.regen += dt; tickShield(P, dt); // 护盾：底盾 5 秒整块消失；塞连斯的叠层每层各自 5 秒
    if (!char.noRegen && P.regen > 4 && P.hp < P.max && !S.over) { P.hp = Math.min(P.max, P.hp + dt * 3); }

    if (S.big) SK.pre(dt); /* 大街：升降台、风车、会塌的楼板、滑索 */
    // 移动
    const held = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    input.stepT = (input.stepT || 0) - dt;
    const moving = K && K.locked && K.locked() ? 0 : held || (input.stepT > 0 ? input.stepDir : 0); /* 岩心恒定：不能动 */
    const spd = SPD() * (held ? (input.walk ?? 1) : 1);
    if (K && K.tick) K.tick(dt, moving);
    B.tick(dt, moving); /* 天赋：法术、道具、身上的状态 */
    if (RANGED && input.heavyHeld && canAct() && (P.st === "idle" || P.st === "run" || P.st === "jump")) { if (char.purse) { if (K && K.low()) doHeavy(); else doAttack(); } else if (char.joy) { if (!(P.joy && P.joy.hold > 0)) doAttack(); } else if (P.bsCd > 0) doAttack(); else startMove("heavy"); } /* 喜灵：按住只连着丢球，瞬移要重新按；瞬移完等一小会儿才开始丢，点一下不会把换位后的两颗白丢了 */ // 西蒙按住重击：跳步射击 5 秒一次，冷却中一直普通射箭
    if (P.beatTap && beatDue(P)) doAttack(); /* 塞连斯、岩心：点早了的那一下，到点就出 */
    if (P.heavyGap > 0) { // 塞连斯三连砍之间的空档
      P.heavyGap -= dt;
      if (P.heavyGap <= 0) { P.heavyGap = 0; if (input.heavyHeld && P.ground && (P.st === "idle" || P.st === "run")) startMove("heavy"); }
      else if (!(P.st === "idle" || P.st === "run")) P.heavyGap = 0;
    }
    if (K && K.state && K.state(dt, moving, spd)) { /* 角色自己的状态：藤希追云、高尔德举盾 */ }
    else if (P.st === "idle" || P.st === "run" || P.st === "jump") {
      if (moving) { P.vx = moving * spd; P.face = moving; if (P.ground) P.st = "run"; }
      else { P.vx *= P.ground ? 0.0 : 0.9; if (P.ground) P.st = "idle"; }
    } else if (P.st === "attack") {
      let M = P.M || mv(P.move);
      if (M.rush && rushStep(P, M, dt, S.foes.filter((f) => f.st !== "dead" && !f.under && f.y > P.y - 90 && f.y - f.h < P.y), (f) => (f.w || 40) / 2)) { /* 未结突刺：正在往前冲 */ }
      else if (P.move === "dash") { P.vx *= Math.pow(0.08, dt); } // 闪攻：带着冲刺的速度滑出去
      else if (M.backstep) { P.vx *= Math.pow(0.12, dt); } // 后跳：顺着惯性往后滑
      else if (SWIFT) { // 灵动型：边砍边走、随时转身
        if (moving) { P.vx = moving * spd * (M.shoot ? 0.55 : 0.85); if (!P.faceLock) P.face = moving; } else P.vx *= Math.pow(0.002, dt);
      } else {
        P.vx *= Math.pow(0.0005, dt);
        if (moving && P.t > M.t * 0.75 && !P.faceLock) P.face = moving; // 重剑：后摇快结束才能转身
      }
      // 判定（三连重击：每一下重新算一次命中）
      let active = P.t >= M.a0 && (P.t <= M.a1 || (M.fast && !P.slashed));
      if (M.multi) {
        let i = M.hits.findIndex((h0) => P.t >= h0 && P.t <= h0 + M.win);
        if (M.fast && P.hitIdx + 1 < M.hits.length && P.t >= M.hits[P.hitIdx + 1]) i = P.hitIdx + 1; /* 一帧跨过了一整段：一帧补一段 */
        active = i >= 0;
        if (i >= 0 && i !== P.hitIdx) { P.hitIdx = i; P.hitSet = new Set(P.move === "dash" ? P.dashSkip : null); /* 闪过去已经自动挨过一刀的人，分段的闪攻（未结）不再打 */ if (!M.noLunge) P.slashed = false; if (P.ground && !M.noLunge && !M.twin) P.vx = P.face * 120;
          if (M.twin) P.enDone = false; /* 尘洛：两下各攒各的能量 */
          if (i === M.slam) { S.shake = Math.max(S.shake, 10); sfx.land(true); } }
      }
      if (M.shoot && !P.shot && P.t >= M.a0) { P.shot = true; fireArrow(M); } // 西蒙：到点放箭
      if (active && M.dmgs) M = segOf(M, P.hitIdx); /* 塞连斯：这一下多疼、砸多远 */
      if (active && !M.shoot) {
        const back = M.both ? M.bx || M.rx : SWIFT ? 10 : 40; /* both：前后一起打（霍纳） */ // 身后的判定：塞连斯的剑能扫到自己身后一小段
        const x0 = P.face > 0 ? P.x - back : P.x - M.rx, x1 = P.face > 0 ? P.x + M.rx : P.x + back;
        const y1 = P.y + (P.move === "air" ? 20 : 0), y0 = P.y - M.ry - (P.move === "air" ? 10 : 0);
        if (S.plats.props) propsBroke(hitProps(S.plats.props, GROUND, x0, x1, y0, y1, P.hitSet)); /* 木箱、水晶、易碎墙 */
        if (!P.slashed && K && K.swing) K.swing(M); /* 霍纳：旗插进地里、扫出去、站出来 */
        if (S.street) SK.hit(x0, x1, y0, y1, P.hitSet); /* 大钟、弩炮、火盆、火药桶、木箱、墓碑 */
        const pure = !!(K && K.pure && K.pure(M)); /* 岩谷：这一刀是真伤 */
        if (!M.call) for (const f of S.foes) {
          if (f.st === "dead" || f.under || P.hitSet.has(f)) continue;
          if (f.x + f.w / 2 > x0 && f.x - f.w / 2 < x1 && f.y > y0 && f.y - f.h < y1) {
            P.hitSet.add(f); if (P.segHits) P.segHits.add(M.multi ? P.hitIdx : 0);
            if (M.pull) { f.sleep = false; f.flinch = 0.12; f.flinchDir = Math.sign(f.x - P.x) || P.face; sfx.hit(true); burst(f.x, f.y - f.h * 0.55, "#efe5cd", 8, 220); if (!f.solidHit) knock(f, M.kb, M.up, f.flinchDir, true); continue; } /* 霍纳拔旗：只把人推开，不掉血 */
            hitFoe(f, M.fix != null ? Math.round(M.fix) : ATK() * M.dmg * 2, M.kb, M.up, M.both ? Math.sign(f.x - P.x) || P.face : P.face, P.move === "heavy" || P.move === "counter" || (K && K.pow && K.pow()) ? 2 : P.move === "l3" || P.move === "l4" || !!M.fix || !!M.big, M.cc === false, false, M.fix != null, true, pure); /* fix：固定伤害（高尔德还一矛），天赋照样算 */
            healOnHit();
            if (K && K.melee) K.melee(f, M); /* 打中之后：岩心刷新大招、藤希穿背、尘洛偷力、凯里攒人心 */
            if (S.mods.s_stun && P.move === "l3") B.stun(f, 1); /* 天赋·重锤 */
            if (S.mods.l_quick && P.move === "heavy" && !P.lcDone) { P.lcDone = true; P.lc = 0; P.hReady = 5; text(P.x, P.y - 120, "破魔斩就绪", "#ffe08a"); } /* 天赋·学剑的孩子：重击打中直接存好 */
            if (char.autoWave && !P.lcDone && /^(l[1-3]|air|dash)$/.test(P.move)) { // 乐尼：普攻打中才算，打中两下存一发新月斩
              P.lcDone = true; P.lc = (P.lc || 0) + 1;
              if (P.lc >= 2) { P.lc = 0; P.hReady = 5; text(P.x, P.y - 120, "破魔斩就绪", "#ffe08a"); }
            }
          }
        }
        // 刀能砍掉弹
        S.shots = S.shots.filter((s) => {
          if (!s.pal && s.x > x0 - 10 && s.x < x1 + 10 && s.y > y0 && s.y < y1 + 10) { burst(s.x, s.y, "#b59cff", 8, 160, 0); S.score += 5; return false; }
          return true;
        });
        if (P.move === "heavy" && char.autoWave && !P.heavyWaved) { P.heavyWaved = true; crescent({ x: P.x + P.face * 30, y: P.y - 50, dx: P.face, dy: 0, dir: P.face, dist: 0, hit: P.hitSet, ctl: true }); S.shake = Math.max(S.shake, 6); } // 乐尼：重击同时放出带控制的新月斩
        if (!P.slashed) {
          P.slashed = true; sfx.swing(P.move === "heavy", char.id); ownSlash(char, skinOf(char)) || slash(P.x, P.y - M.ry * 0.55, P.face, P.move === "heavy" ? "#ffe08a" : C.glow); /* 刀光画在人身上（strikes.js），没登记的人才用那道半圆 */
          const pow = K && K.pow && K.pow(), hv = P.move === "heavy" || P.move === "counter"; if (hv || pow) B.heavy(); if (!hv && !M.judge && !M.pull) B.swing(); /* 天赋：挥出去的那一下（岩心强化的一刀既是重击也是普攻） */
        }
      }
      if (P.t >= M.t && !(M.fast && M.multi && P.hitIdx < M.hits.length - 1)) {
        if (P.move === "heavy" && M.multi && char.heavyShield && P.segHits && P.segHits.size >= M.hits.length) { // 塞连斯：重击三下全中 → 护盾 5 秒
          const v = Math.round(P.max * (S.mods.s_shield ? 0.2 : char.heavyShield)); addLayer(P, v, 5); text(P.x, P.y - 125, "护盾 +" + v, "#e9f2ff", true); /* 天赋·守誓：两成 */
        }
        if (P.move === "heavy" && M.multi && input.heavyHeld) P.heavyGap = S.mods.s_flow ? 0.01 : HEAVY_GAP; // 还按着：停一小下再砍下一轮（天赋·不停手：不停）
        P.hitIdx = -1;
        const four = S.mods.fourth && !RANGED ? "l4" : null; /* 天赋·第四斩：有第三下的人接着砍第四下；没有第三下的（乐尼、未结……）、射箭的，在 boons.js 里 */
        let next = { l1: "l2", l2: "l3", l3: four }[P.move];
        if (SWIFT && !M.shoot) next = { l1: "l2", l2: "l1" }[P.move]; // 乐尼：第三下会被存着的重击换掉
        if (char.chain3) next = { l1: "l2", l2: "l3", l3: four }[P.move]; /* 藤希、高尔德：普攻三连 */
        if (P.queued && next && P.ground) startMove(next);
        else { P.st = P.ground ? "idle" : "jump"; P.move = null; }
      }
    } else if (P.st === "dodge") {
      if ((S.mods.ram || S.mods.shadow) && P.dodgeHit2) for (const f of S.foes) { /* 天赋·冲撞（只撞飞，不掉血：闪避打出伤害是剑士、刺客才有的）/ 影步（穿过就伤） */
        if (f.st === "dead" || f.under || P.dodgeHit2.has(f)) continue;
        if (Math.abs(f.x - P.x) < f.w / 2 + 40 && f.y > P.y - 110 && f.y - f.h < P.y + 20) {
          P.dodgeHit2.add(f);
          if (S.mods.ram && !(f.guard && f.face === -P.face)) { f.sleep = false; knock(f, 420, 240, P.face, true); burst(f.x, f.y - f.h * 0.5, "#e8d8a8", 8, 220); sfx.hit(true); } /* 举着盾正对着的撞不动 */
          if (S.mods.shadow) { hitFoe(f, ATK() * 1.2, 0, 0, P.face, false, true, true); slash(P.x, P.y - 50, P.face, C.glow); }
        }
      }
      if (DODGE_ATK && !char.noDodgeHit && P.dodgeHit) { /* 剑士、刺客：闪本身就是攻击，不用按，穿过的敌人必定吃 1.5 倍普攻伤害（不回血、不控） */
        for (const f of S.foes) {
          if (f.st === "dead" || f.under || P.dodgeHit.has(f)) continue;
          if (Math.abs(f.x - P.x) < f.w / 2 + 46 && f.y > P.y - 110 && f.y - f.h < P.y + 20) {
            P.dodgeHit.add(f); const [v, pure] = K && K.dash ? K.dash(f) : [ATK() * MOVES.l1.dmg * 1.5 * 2, false]; hitFoe(f, v, 0, 0, P.face, false, true, false, false, false, pure); /* 岩谷：算一刀普攻，怒气满着就是真伤 */
            slash(P.x, P.y - 50, P.face, C.glow);
          }
        }
      }
      P.vx *= Math.pow(0.02, dt); P.vy *= Math.pow(0.02, dt);
      if (P.t > 0.32) {
        P.vy *= 0.35;
        P.st = P.ground ? "idle" : "jump"; P.perfected = false; emberBurst();
        if (P.buf === "attack") { P.buf = null; doAttack(); } /* 闪的时候按了攻：现在出 */
      }
    } else if (P.st === "skill" && char.bowSkill && !P.quickWave) { // 西蒙：放不下的一箭（蓄力重箭 + 震开身边 + 后坐力）
      if (P.t > 0.1 && !P.skillFired) {
        P.skillFired = true; const [dx, dy] = P.aimDir || [P.face, 0], c = P.bowCharge || 0, dir = dx >= 0 ? 1 : -1; P.shotA = Math.atan2(dy, dx * P.face);
        const usedDrag = S.aimVecUsed;
        S.arrows.push({ big: true, pierce: true, x: P.x + dx * 30, y: P.y - 52 + dy * 30, dx, dy, spd: 1000 + 900 * c, dist: 0, range: W * 1.4, r: 40, home: usedDrag ? null : nearFoe(1400, true),
          dmg: ATK() * (2.5 + 2 * c) * (S.mods.x_pin ? 2 : 1), kb: 680, up: 300, cc: true, heavy: true, hit: new Set(), noEn: true, pin: !!S.mods.x_pin });
        if (S.mods.x_swarm) for (let i = 0; i < 6; i++) B.shoot({ k: "arrow", x: P.x + dx * 20, y: P.y - 52 + dy * 20, dx: dx + rand(-0.35, 0.35), dy: dy + rand(-0.55, 0.35), v: 820, turn: 9, dmg: ATK() * 0.8, r: 14, life: 1.5, wait: 0.12 + i * 0.07, col: C.glow }); /* 天赋·放不下：后面追出 6 支小箭 */
        if (skinOf(char)==="king") arrowBurst(P,S.arrows.at(-1),P.x,P.y-52,true); else if (P.grudgeT > 0) for (const a of S.arrows) if (!a.dist) a.grudge = true;
        for (const f of S.foes) if (f.st !== "dead" && !f.under && Math.abs(f.x - P.x) < 140 && Math.abs(f.y - P.y) < 110) { const e = P.enDone; P.enDone = true; hitFoe(f, ATK(), 620, 260, Math.sign(f.x - P.x) || dir, true); P.enDone = e; }
        if (!P._star) S.parts.push({ ring: true, x: P.x, y: P.y - 40, vx: 0, vy: 0, g: 0, life: 0.35, col: C.glow }); /* 「追星」自己画一圈星 */
        P.vx = -dir * (620 + 320 * c); if (P.ground) { P.vy = -240; P.ground = false; } S.shake = 6 + 6 * c; sfx.hit(true);
      }
      P.vx *= Math.pow(0.15, dt);
      if (P.t > 0.55) { P.st = P.ground ? "idle" : "jump"; P.skillFired = false; }
    } else if (P.st === "hover") { // 乐尼空中蓄力：停在空中，最多 3 秒
      P.vx = 0; P.vy = 0; const [hx] = hoverDir(); if (hx) P.face = Math.sign(hx);
      if (P.t >= HOVER_MAX) hoverFire();
    } else if (P.st === "burrow") { // 闲材遁地：无敌、能走、回血，最多 3 秒
      P.inv = Math.max(P.inv, 0.1);
      if (P.sinkHit && P.t > 0.02 && P.t < 0.18) for (const f of S.foes) { // 钻下去那一下也刮一刀（点一根蜡烛）
        if (f.st === "dead" || f.under || P.sinkHit.has(f)) continue;
        if (Math.abs(f.x - P.x) < f.w / 2 + 56 && f.y > P.y - 110 && f.y - f.h < P.y + 4) { P.sinkHit.add(f); P.enDone = false; hitFoe(f, ATK() * MOVES.l1.dmg * 2, 60, 0, Math.sign(f.x - P.x) || P.face, false, true); }
      }
      if (P.t > 0.18) { P.vx = moving * spd * BURROW_SPD * (S.mods.c_dive ? 1.3 : 1); if (moving) P.face = moving; P.hp = Math.min(P.max, P.hp + P.max * 0.1 * dt);
        if (Math.random() < 0.3) S.parts.push({ x: P.x + rand(-16, 16), y: P.y - 2, vx: rand(-40, 40), vy: -rand(40, 120), g: 300, life: 0.35, col: soilOf(P), r: 3 }); }
      else P.vx = 0;
      if (P.t > BURROW_MAX) emerge();
    } else if (P.st === "emerge") { // 钻出来：顶飞身边的敌人
      P.vx *= Math.pow(0.05, dt);
      if (P.t > 0.06 && P.t < 0.2) for (const f of S.foes) {
        if (f.st === "dead" || f.under || P.emHit.has(f)) continue;
        if (Math.abs(f.x - P.x) < f.w / 2 + (S.mods.c_burst ? 110 : 70) && f.y > P.y - 140 && f.y - f.h < P.y + 4) {
          P.emHit.add(f); P.enDone = false; hitFoe(f, ATK() * 1.6 * 2 * (S.mods.c_burst ? 1.6 : 1), 120, 420, Math.sign(f.x - P.x) || P.face, 2);
          if (S.mods.c_burst) f.records = Math.min(char.recorder, (f.records || 0) + 1); /* 天赋·破土：多点一根蜡烛 */
        }
      }
      if (P.t > 0.32) P.st = "idle";
    } else if (P.st === "skill") {
      const q = P.quickWave; // 普攻第三刀放的新月斩：出得快、收得快
      if (P.t >= (q ? WAVE_M.a0 : 0.18) && !P.skillFired) { /* 剑挥到身前的同一刻放出去（2026-12-25：以前 0.06 秒就放，伤害先出来，剑后到） */
        P.skillFired = true;
        const [dx, dy] = P.aimDir || [P.face, 0];
        crescent({ x: P.x + dx * 30, y: P.y - 50 + dy * 30, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), noCC: q }); if (q) B.swing();
        S.shake = q ? 5 : 10;
      }
      if (P.t > (q ? WAVE_M.t : MOVES.skill.t)) { P.st = P.ground ? "idle" : "jump"; P.skillFired = false; P.quickWave = false; }
    } else if (P.st === "hurt") {
      if (P.t > 0.35 && P.ground) P.st = "idle";
    } else if (P.st === "aim") {
      P.vx = 0; P.vy = 0;
      const [dx] = aimVec(); if (dx) P.face = Math.sign(dx);
      if (performance.now() - S.aiming > (char.bowSkill ? 1000 : 3000)) releaseSkill(); // 西蒙蓄满 1 秒自动射
    } else if (P.st === "land") {
      P.vx = 0;
      if (SWIFT && P.buf) { const b = P.buf; P.buf = null; P.st = "idle"; ({ attack: doAttack, jump: doJump, dodge: doDodge })[b](); } // 执行下砸途中按的键
      else if (P.t > (SWIFT ? 0.1 : 0.4)) P.st = "idle"; // 落地后摇：灵动型 0.1 秒，重剑 0.4 秒
    } else if (P.st === "plunge") {
      P.vy = Math.max(P.vy, 1500);
      if (Math.random() < 0.9) S.parts.push({ x: P.x + rand(-8, 8), y: P.y - rand(20, 80), vx: 0, vy: -200, g: 0, life: 0.2, col: glowOf(P, "#ffe08a"), r: 3 });
    }

    if (castle()) { /* 城堡地宫的机关：铁链吊板、会塌的木板、尖刺 */
      castleTick(S.plats, dt, S.time, GROUND, [P, ...S.foes.filter((f) => f.st !== "dead" && !f.fly)]);
      for (const pl of S.plats) if (pl.fell) { pl.fell = false; burst(pl.x + pl.w / 2, GROUND - pl.h0, "#8a6a44", 16, 180); S.shake = Math.max(S.shake, 3); }
      P.spikeCd = (P.spikeCd || 0) - dt;
      if (P.spikeCd <= 0 && P.vy >= 0) for (const z of S.plats.hazards || []) if (spikeUp(z, performance.now() / 1000) && P.x > z.x - 2 && P.x < z.x + z.w + 2 && P.y > GROUND - z.base - 12 && P.y <= GROUND - z.base + 1) {
        P.spikeCd = 0.8; hurtPlayer(10, P.x - P.face * 10); if (S.over) break; P.vy = -560; P.ground = false; P.dropT = 0; burst(P.x, P.y, "#d8dcea", 8, 160); break; }
    }
    if (lost()) LOST.pre(LCX(), dt); /* 遗落王城：压力板、门、升降台、刀阵、尖刺、水 */
    if (P.climb) { /* 爬梯子：上推 / 跳键往上，下拉往下，不动就挂着；往左右推就松手 */
      const L = P.climb, up = input.up || input.ay < -0.45, dn = input.down || input.ay > 0.45, side = input.left || input.right || Math.abs(input.ax) > 0.75;
      if (P.st !== "idle" || (side && !up && !dn)) P.climb = null;
      else { P.vx = 0; P.vy = 0; P.ground = false; P.jumps = 0; P.x += (L.x + L.w / 2 - P.x) * Math.min(1, dt * 14); P.y += (up ? -1 : dn ? 1 : 0) * 320 * dt;
        if (P.y <= GROUND - L.top) { /* 爬到顶：站到洞口旁边的地板上 */
          P.y = GROUND - L.top; P.climb = null; P.ground = true; let best = null;
          for (const pl of S.plats) if (Math.abs(pl.h - L.top) < 3 && pl.kind !== "rung" && (pl.kind !== "wall" || pl.rock)) { const ex = P.x < pl.x ? pl.x + 14 : P.x > pl.x + pl.w ? pl.x + pl.w - 14 : P.x; if (Math.abs(ex - P.x) < 90 && (!best || Math.abs(ex - P.x) < Math.abs(best - P.x))) best = ex; }
          if (best != null) P.x = best; else P.ground = false;
        } else if (P.y >= GROUND - L.base) { P.y = GROUND - L.base; P.climb = null; P.ground = true; } }
    }
    // 重力
    P.dropT = (P.dropT || 0) - dt;
    if (P.ground && P.y < GROUND - 1 && (!platUnder(P, P.y) || P.dropT > 0)) P.ground = false; // 走出平台边缘 / 往下跳
    if (!P.ground && !P.climb && P.st !== "dodge" && P.st !== "aim" && P.st !== "plunge" && P.st !== "hover" && !P.swim) { P.vy += 1500 * dt; } // 冲刺、瞄准时不往下掉
    if (P.st === "dodge") { // 残影 + 沿冲刺方向的光点
      P.ghostT -= dt; if (P.ghostT <= 0) { P.ghostT = 0.035; if (!["anim", "illustrated", "hare", "aurora", "winter", "deer", "lamb", "harvest", "ram", "firework", "parade", "wick", "bloom", "thief", "koi", "star", "lava", "shadow", "voyage", "yuanxiao", "peddler", "kite", "feitie", "box"].includes(skinOf(char))) /* 逐帧皮肤不留代码小人残影；冬天的皮肤各有各的 */ S.parts.push({ ghost: true, x: P.x, y: P.y, vx: 0, vy: 0, g: 0, face: P.face, pose: P.dashPose, life: 0.2, col: C.glow }); }
      if (Math.random() < 0.8 && !P._sled) S.parts.push({ x: P.x + rand(-8, 8), y: P.y - rand(10, 70), vx: -P.vx * 0.2, vy: -P.vy * 0.2, g: 0, life: 0.22, col: glowOf(P, C.glow), r: 3 });
    }
    const oldX=P.x;
    lungeStep(P, dt); // 自动出刀的小冲步
    P.x = clamp(P.x + P.vx * dt, 24, WORLD - 24);
    if(!LV)obstacle(P,oldX,S.plats,GROUND,false);
    const prevY = P.y;
    P.y += P.vy * dt;
    if (P.y < CEIL()) { P.y = CEIL(); if (P.vy < 0) P.vy = 0; } // 天花板：不让人飞出画面
    if (P.vy < 0 && (lost() || S.plats.solidCeil)) for (const pl of S.plats) if (pl.solid && pl.h > -1000 && P.x > pl.x && P.x < pl.x + pl.w) { const bot = pl.rock ? GROUND - pl.base : GROUND - pl.h + 20; /* 厚岩石：头撞到它的底 */ if (prevY - 62 >= bot - 1 && P.y - 62 < bot) { P.y = bot + 62; P.vy = 0; } } /* 遗落王城：实心的地板从下面跳不上去（头会撞到） */
    if (!P.climb && P.vy >= 0 && (P.dropT <= 0 || castle())) { const pl = landOn(P, prevY); if (pl) { P.y = pl; P.vy = 0; if (!P.ground) { P.jumps = 0; P.airLeap = false; P.airDash = false; if (P.st === "jump") P.st = "idle"; if (P.st === "plunge") plungeLand(); } P.ground = true; } }
    if (P.y >= GROUND) { if (!P.ground && P.vy > 300 && !isLimited(char)) burst(P.x, GROUND, "#8c85a8", 5, 80); const wasAir = !P.ground; P.y = GROUND; P.vy = 0; P.ground = true; P.jumps = 0; P.airLeap = false; P.airDash = false;
      if (P.st === "jump") P.st = "idle"; if (P.st === "plunge" && wasAir) plungeLand(); }
    if (lost()) LOST.post(LCX(), dt); /* 遗落王城：推箱子、发现密室、战斗房间、捡源晶 */
    if (S.big) { SK.post(dt); FO.tick(dt); DB.tick(dt); } /* 大街：钟、泉、祠、井、滑索……；地上的火、冰锥 */

    // 技能波
    for (const w of S.waves) {
      w.x += w.dx * 900 * dt; w.y += w.dy * 900 * dt; w.dist += 900 * dt;
      const big = w.big || 1, pw = w.pw || 1, turn = Math.min(W * 0.6, 460); /* 天赋：big 大小、pw 伤害倍率、noEn 不给能量 */
      if (w.back && w.dist >= turn) { w.back = false; w.dx = -w.dx; w.dy = -w.dy; w.dir = -w.dir; w.hit = w.ring ? w.ring.back || (w.ring.back = new Set()) : new Set(); w.pw = pw * 0.6; w.noEn = true; w.dist = W * 1.1 - turn - 120; } /* 回旋：转回来再打一遍，六成伤害 */
      if (S.plats.props) propsBroke(hitProps(S.plats.props, GROUND, w.x - 75, w.x + 75, w.y - 75, w.y + 75, w.hit)); /* 剑气也能打碎道具 */
      if (S.street) SK.hit(w.x - 60, w.x + 60, w.y - 60, w.y + 60, w.hit);
      for (const f of S.foes) {
        if (f.st === "dead" || f.under || w.hit.has(f)) continue;
        if (Math.hypot(f.x - w.x, f.y - f.h / 2 - w.y) < 75 * big + f.w / 2) { w.hit.add(f); const e = p().enDone; p().enDone = !!w.noEn || !(w.noCC || w.ctl); // 普攻第三刀 / 重击放的新月斩打中攒能量，大招的不攒
          if (w.ctl) hitFoe(f, ATK() * (char.waveMul || 4) * pw, 380, 280, w.dir, 2); else if (w.noCC) hitFoe(f, ATK() * (char.waveMul || 4) * pw, 0, 0, w.dir, true, true); else hitFoe(f, ATK() * 5 * pw, 360, 260, w.dir, 2); p().enDone = e; healOnHit(); }
      }
      S.shots = S.shots.filter((s) => Math.hypot(s.x - w.x, s.y - w.y) > 90 * big);
      if (Math.random() < 0.6) S.parts.push({ x: w.x - w.dy * rand(-60, 60), y: w.y + w.dx * rand(-60, 60), vx: -w.dx * 60, vy: -w.dy * 60, g: 0, life: 0.3, col: glowOf(p(), C.glow), r: 3 });
    }
    S.waves = S.waves.filter((w) => w.dist < W * 1.1 && w.y > (S.street ? CEIL() - 200 : -200) && w.y < H + 200);
    // 西蒙的箭：自动瞄的会追踪，自己拖的会往下掉；普通箭打中一个就没了，大招重箭贯穿
    for (const a of S.arrows) {
      if (a.home && a.home.prop && Math.hypot(a.home.x - a.x, a.home.y - a.home.h / 2 - a.y) < Math.max(24, a.spd * dt)) { a.home = null; a.flat = true; } /* 瞄的是箱子、钟这些：到了就接着直着飞。它们碎了也不会变成「死了」，以前箭会绕着原地转圈 */
      if (a.home && a.home.st !== "dead") { const tx = a.home.x - a.x, ty = (a.home.y - a.home.h / 2) - a.y, l = Math.hypot(tx, ty) || 1, k = Math.min(1, dt * 14); a.dx += (tx / l - a.dx) * k; a.dy += (ty / l - a.dy) * k; const m = Math.hypot(a.dx, a.dy) || 1; a.dx /= m; a.dy /= m; }
      else if (!a.big && !a.flat) a.dy += (620 / a.spd) * dt;
      a.x += a.dx * a.spd * dt; a.y += a.dy * a.spd * dt; a.dist += a.spd * dt;
      if (a.y >= GROUND - 2 && !a.big) { a.dist = 1e9; burst(a.x, GROUND, "#d9c9a3", 4, 80); continue; }
      if (S.plats.props) propsBroke(hitProps(S.plats.props, GROUND, a.x - 8, a.x + 8, a.y - 8, a.y + 8, a.hit));
      if (S.street) SK.hit(a.x - 14, a.x + 14, a.y - 14, a.y + 14, a.hit);
      for (const f of S.foes) {
        if (f.st === "dead" || f.under || a.hit.has(f)) continue;
        if (Math.abs(f.x - a.x) < f.w / 2 + a.r && a.y > f.y - f.h - a.r && a.y < f.y + a.r) {
          if (skinOf(char)==="king") arrowBurst(P,a,f.x,f.y-f.h/2);
          if (a.orb && skinOf(char) === "winter") joyPop(P, f.x, clamp(a.y, f.y - f.h, f.y - 10), a.strong ? 1.4 : 1);
          a.hit.add(f); const e = P.enDone; P.enDone = !!a.noEn; const kbOk = !a.bsKb || !(P.kbCd > 0); if (a.bsKb && kbOk) P.kbCd = BS_KB_CD; /* 跳步射击击退 5 秒一次 */ hitFoe(f, a.dmg, kbOk ? a.kb : 0, kbOk ? a.up : 0, a.dx >= 0 ? 1 : -1, a.heavy && kbOk ? (a.hv ? 2 : true) : false, !a.cc || !kbOk); P.enDone = e; if (a.orb && K && K.orbHit) K.orbHit(a, f); /* 喜灵·笑会传染 */
          if (!flyOn(a, f)) { a.dist = 1e9; break; }
        }
      }
      if (a.big) S.shots = S.shots.filter((sh) => Math.hypot(sh.x - a.x, sh.y - a.y) > 60); // 重箭能把弹打掉
    }
    if (K && K.land) for (const a of S.arrows) if (a.coin && a.dist >= a.range) K.land(a); /* 洛因：飞完的铜钱掉到地上 */
    S.arrows = S.arrows.filter((a) => a.dist < a.range);

    if (S.lockMsg > 0) S.lockMsg -= dt;
    if (S.plats.props) for (const q of S.plats.props) { if (q.shake > 0) q.shake -= dt;
      if (!P.ground || Math.abs(P.x - q.x) > 28 || Math.abs(P.y - (GROUND - q.h)) > 4 || S.choosing) continue;
      if (q.kind === "key" && !q.taken) { q.taken = true; S.hasKey = true; text(P.x, P.y - 110, "拿到钥匙 · 传送门开了", "#ffd27a", true); burst(q.x, P.y - 30, "#ffd27a", 16, 180); S.shake = Math.max(S.shake, 4); }
      else if (q.kind === "chest" && !q.open) { q.open = true; /* 小宝箱：源晶 + 一点血；暗室的大宝箱：一大笔源晶、回满能量，一定有一个天赋 */
        const big = !q.small, g = GEM(big ? 30 + S.night * 4 : 10 + S.night * 2); S.crystals += g; P.hp = Math.min(P.max, P.hp + (big ? 25 : 10)); if (big) gainEn(40);
        burst(q.x, P.y - 20, "#ffe08a", big ? 28 : 14, 240); for (let i = 0; i < (big ? 16 : 7); i++) S.parts.push({ x: q.x + rand(-10, 10), y: P.y - 30, vx: rand(-160, 160), vy: rand(-420, -220), g: 900, life: 0.9, col: i % 2 ? "#9fe7ff" : "#c4b5fd", r: 3 });
        text(P.x, P.y - 110, big ? `大宝箱 · +${g}◆  生命、能量恢复` : `宝箱 · +${g}◆`, "#ffe08a", true); if (big) { text(P.x, P.y - 140, "里面还有一个天赋", "#ffe08a", true); S.altarPick = true; offerBlessing(); } }
      else if (q.kind === "altar" && !q.used) { q.used = true; burst(q.x, P.y - 50, "#b39dff", 20, 200); text(P.x, P.y - 110, "祭坛 · 选一个天赋", "#c4b5fd", true); S.altarPick = true; offerBlessing(); }
    }
    if(!LV && P.ground)for(const pl of S.plats){
      if(!pl.prize || Math.abs(P.x-pl.x-pl.w/2)>27 || Math.abs(P.y-GROUND+pl.h)>2)continue;
      if(pl.prize==="key"){ S.collected.add(pl.pid); pl.prize=null; S.hasKey=true; for(const g of S.plats)if(g.gate){ burst(g.x+g.w/2,GROUND-g.h,"#ffd27a",14,160); g.h=-9999; } text(P.x,P.y-110,"拿到钥匙 · 锁着的门开了","#ffd27a",true); S.shake=Math.max(S.shake,4); continue; } /* 城堡地宫第六关 */
      const heal=pl.prize==="heal";
      if(heal?P.hp>=P.max:P.en>=EN_MAX)continue;
      if(heal)P.hp=Math.min(P.max,P.hp+20);else gainEn(30);
      text(P.x,P.y-100,heal?"生命恢复":"能量恢复",heal?"#90ffc1":"#ffe38f");
      burst(P.x,P.y-18,heal?"#90ffc1":"#ffe38f",12,120);
      if(S.mods.harvest && !(S.big && P.shield >= 4)){P.shield++; /* 大街上补给多，月之盾最多攒 4 层 */text(P.x,P.y-123,"拾光 · 护盾 +1","#ffe38f")}
      S.collected.add(pl.pid||pl.prize); /* 城堡地宫的补给每个单独算（pid） */
      for(const other of S.plats)if(S.collected.has(other.pid||other.prize))other.prize=null;
    }

    if (S.route && S.fog) { S.fogT -= dt; if (S.fogT <= 0) { S.fogT = 0.15; revealFog(); } }
    // 出怪
    if (LV) { LV.update(dt, env()); } /* 剧情关卡：机关、士兵、过关判定 */
    else if (S.big) { if (!hooks.calm || !hooks.calm()) NT.tick(dt); } /* 老街区：night.js 管出怪、时间、什么时候去下一夜。calm：站长试自己摆的地图，先不出怪 */
    else if (S.toSpawn > 0) {
      S.spawnT -= dt;
      const alive = S.foes.filter((f) => f.st !== "dead" && !(castle() && !f.fly && (Math.abs(f.y - S.p.y) > layerH() * 1.3 || Math.abs(f.x - S.p.x) > W * 1.5))).length; /* 城堡地宫：留在别的层、走不过来的怪不占名额，不然后面的怪出不来、传送门一直不开 */
      if (S.spawnT <= 0 && alive < Math.min(10,5 + Math.floor(S.night / 2))) { spawn(S.queue[S.queue.length-S.toSpawn]); S.toSpawn--; S.spawnT = Math.max(0.5, 1.6 - S.night * 0.08); }
    } else if (S.route && !S.over && !S.choosing && S.banner <= 0 && (S.plats.portal || S.plats.portals)) { /* 找到传送门才去下一夜（怪没打完也能走） */
      const P = S.p; let pt = (S.plats.portals || [S.plats.portal]).find((q) => q && Math.abs(P.x - q.x) < 34 && Math.abs(P.y - (GROUND - q.h)) < 40);
      if (pt && S.plats.needKey && !S.hasKey) { if (!(S.lockMsg > 0)) { text(P.x, P.y - 110, "传送门锁着 · 先去找钥匙", "#ffd27a", true); S.lockMsg = 2.5; } pt = null; } /* 有钥匙的图：没拿钥匙进不去 */ /* 城堡地宫有两个门：最深处、塔顶 */
      if (pt) { S.foes = []; S.toSpawn = 0; S.shots = []; burst(pt.x, GROUND - pt.h - 50, "#c8b4ff", 30, 300); if (S.night >= LAST_NIGHT) win(); else offerBlessing(); }
    } else if (!S.route && !S.foes.some((f) => f.st !== "dead") && !S.over && S.banner <= 0 && !S.bossPending && !S.choosing) {
      if (S.night >= LAST_NIGHT) win(); else offerBlessing();
    }
    if(S.guardWave && !S.toSpawn && !S.foes.some(f=>f.st!=="dead")){
      S.guardWave=false; S.banner=2.3;
    }
    if (S.bossPending && !S.guardWave && S.banner < 1) { S.bossPending = false; spawnBoss(); }

    // 敌人 AI
    for (const f of S.foes) { const k = B.pace(f); if (k > 0) foeTurn(f, dt * k); else { f.hitT -= dt; f.flinch = (f.flinch || 0) - dt; } } /* 天赋：冻住 / 时停的不动，灯光、寒气里的变慢 */
    S.foes = S.foes.filter((f) => !(f.st === "dead" && f.t > 0.8));

    // 弹
    if (!B.halted()) for (const s of S.shots) { /* 天赋·沙漏：时停的时候弹也停在半空 */
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += (s.g || 0) * dt; s.life -= dt;
      if(s.magic && S.plats.some(pl=>pl.kind==="wall" && s.x>=pl.x && s.x<=pl.x+pl.w && s.y>GROUND-pl.h && !(pl.base && s.y>GROUND-pl.base))){
        s.life=0;burst(s.x,s.y,"#b8a4ff",5,70);continue;
      }
      if (s.pal) { const o = K && K.palShot ? S.foes.find((q) => q.st !== "dead" && !q.under && !(K.palSkip && K.palSkip(s, q)) && Math.abs(q.x - s.x) < q.w / 2 + 10 && s.y > q.y - q.h - 8 && s.y < q.y + 10) : null; if (o) { s.life = 0; K.palShot(s, o); if (s.look) FO.landed(s); } } /* 费尔的靠山射出来的：打别的怪 */
      else if (Math.abs(s.x - P.x) < 18 && s.y > P.y - 75 && s.y < P.y + 5) { s.life = 0; hurtPlayer(s.dmg, s.x, s); if (s.look) FO.landed(s); }
      if (s.y > GROUND && s.life > 0) { s.life = 0; burst(s.x, GROUND, s.flesh ? "#d6c194" : "#8a6cff", 5, 100); if (s.look) FO.landed(s); }
      if (s.land && s.vy > 0 && s.life > 0) for (const pl of S.plats) { const top = GROUND - pl.h; if (s.x > pl.x && s.x < pl.x + pl.w && s.y >= top && s.y - s.vy * dt <= top + 2) { s.life = 0; s.y = top; FO.landed(s); break; } } /* 火瓶：砸在屋顶上也会烧起来 */
      if (s.flesh && s.vy > 0) for (const pl of S.plats) if (s.x > pl.x && s.x < pl.x + pl.w && Math.abs(s.y - (GROUND - pl.h)) < 10) { s.life = 0; burst(s.x, s.y, "#d6c194", 6, 100); } // 肉块砸在平台上
    }
    S.shots = S.shots.filter((s) => s.life > 0);

    // 回复球
    S.orbs = (S.orbs || []).filter((o) => {
      o.life -= dt;
      if (Math.abs(o.x - P.x) < 30 && P.y > o.y - 60) { const v = S.mods.food ? 30 : 20; P.hp = Math.min(P.max, P.hp + v); text(o.x, o.y - 40, "+" + v, "#9ff0b0"); return false; }
      return o.life > 0;
    });

    // 连击
    S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;

    // 特效
    for (const q of S.parts) { if (!q.slash) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; q.vx *= 0.96; } q.life -= dt; }
    S.parts = S.parts.filter((q) => q.life > 0);
    if (!S.p.stand) owed(S.p, dt, (n, k, q) => num(S.p.x + rand(-10, 10), S.p.y - (k === "heal" ? 104 : 90), n, k, { ...q, pre: k === "heal" ? "+" : "-" })); /* 掉了、回了血但没跳过数字的，补上 */
    for (const t of S.texts) { t.y -= 40 * dt; t.life -= dt; }
    S.texts = S.texts.filter((t) => t.life > 0);
    S.banner -= dt;

    // 镜头
    let target = clamp(P.x - W / 2 + P.face * W * 0.08, 0, WORLD - W), quick = 5;
    const look = K && K.cam ? K.cam(W, target) : null; if (look) { target = clamp(look[0], 0, WORLD - W); quick = S.aiming ? look[1] / 0.08 : look[1]; } /* 喜灵：瞄大招时镜头挪过去看落点（瞄的时候 dt 只有 0.08，要除回来），瞬移完跟得快一点 */
    S.cam += (target - S.cam) * Math.min(1, dt * quick);
    { const ty = DEPTH ? Math.max(0, Math.min(DEPTH, S.p.y - BASEG * 0.75)) : camUp(); S.camY = (S.camY || 0) + (ty - (S.camY || 0)) * Math.min(1, dt * 6); } /* 镜头上下跟着人（只有往下挖的关卡） */
  }

  /* 喜灵·看不透：近处的怪把拐杖当成人去打。它走这一步的时候，S.p 换成拐杖那个「假人」（stand），走完马上换回来 */
  function foeTurn(f, dt) {
    if (f.story) { lvFoeTurn(f, dt); return; } /* 剧情关卡的敌人 */
    const T = K && K.lure ? K.lure(f) : null; if (!T) { updateFoe(f, dt); return; }
    const me = S.p, n = S.shots.length; S.p = T; try { updateFoe(f, dt); } finally { S.p = me; if (T.pal) for (const s of S.shots.slice(n)) s.pal = f; } /* 费尔·倒戈：它们互相射，伤不到他 */
  }
  function updateFoe(f, dt) {
    const P = p();
    if (f.burnT > 0 && f.st !== "dead") { // 灼烧：每 0.5 秒烧一次
      f.burnT -= dt; f.burnTick -= dt;
      if (Math.random() < 0.35) burst(f.x + rand(-10, 10), f.y - f.h * rand(0.3, 0.9), Math.random() < 0.5 ? "#ff9a5c" : "#ffd27a", 1, 80);
      if (f.burnTick <= 0 && !(f.immortal && !(f.mortalT > 0))) { f.burnTick += 0.5; const v = S.big ? FO.guard(f, f.burnDps * 0.5, 0, false, true) : f.burnDps * 0.5, d = v < 0.01 ? 0 : Math.max(1, Math.round(v)); /* 老街区：地底下烧不到，护罩先吃掉 */ if (d) { f.hp -= d; addPts(d); num(f.x + rand(-10, 10), f.y - f.h - 6, d, "hit", { small: true }); if (f.hp <= 0) { killFoe(f); } } }
    }
    f.t += dt; f.hitT -= dt; f.wob += dt; f.flinch = (f.flinch || 0) - dt; f.sealT = Math.max(0, (f.sealT || 0) - dt);
    if (f.st === "dead") { f.vy += 1500 * dt; f.y = Math.min(S.street && !f.fly ? Math.max(f.y, FO.floorAt(f.x, f.y - 6)) : GROUND, f.y + f.vy * dt); return; }
    if (f.sleep) { if (Math.abs(P.x - f.x) < W * 0.5 && Math.abs(P.y - f.y) < layerH() * 0.8) f.sleep = false; else return; } /* 房间里睡着的怪：人走近才醒 */
    const dx = P.x - f.x, adx = Math.abs(dx);

    if (f.type === "feast") { f.vx = 0; f.y = GROUND; if (f.st === "hurt") { f.stun -= dt; if (f.stun <= 0) f.st = "walk"; } return; } // 宴肉不动
    if (f.kind === "weiyuan") {
      WY.ai(f, dt, dx, adx);
    } else if (S.big && FO.think(f, dt, dx, adx)) { /* 新怪自己的打法；从地里爬出来的 */
    } else if (f.st === "hurt") {
      f.stun -= dt; f.vx *= Math.pow(0.05, dt);
      if (f.stun <= 0 && (f.ground || f.fly)) { f.st = "walk"; f.t = 0; }
    } else if (f.type === "boss") {
      bossAI(f, dt, dx, adx);
    } else if (f.st === "walk") {
      f.face = Math.sign(dx) || f.face;
      if (f.fly) {
        const ty = (S.street ? Math.max(CEIL() + 20, Math.min(GROUND - 170, P.y - 130)) : Math.max(60,GROUND - 170)) + Math.sin(f.wob * 2) * 20;
        f.vx = f.face * f.sp * (adx > 120 ? (S.big && adx > W * 0.55 ? 2.4 : 1) * (f.hasteK || 1) : -0.3); f.vy = (ty - f.y) * 2;
        if (adx < f.range && f.t > 1.2) { f.st = "wind"; f.t = 0; }
      } else {
        if (S.street) FO.roam(f, dt, adx); /* 大街：会找路上楼、下楼 */
        else { f.vx = adx > f.range * 0.8 ? f.face * f.sp * (f.hasteK || 1) : 0;
        if (f.ground && P.y < f.y - 60 && adx < 170 && f.type !== "brute" && f.type !== "tidecaller" && Math.random() < dt * 1.2) { f.vy = -660; f.ground = false; f.vx = f.face * f.sp * 1.5; }
        if (f.ground && f.y<P.y-89 && adx<f.range){
          const ledge=S.plats.find(pl=>Math.abs(f.y-GROUND+pl.h)<2 && f.x>=pl.x-6 && f.x<=pl.x+pl.w+6);
          if(ledge)f.vx=(f.x<ledge.x+ledge.w/2?-1:1)*f.sp;
        } }
        if (adx < f.range && (f.type==="tidecaller" || Math.abs(P.y - f.y) < 90) && f.t > 0.4) { f.st = "wind"; f.t = 0; f.vx = 0; }
      }
    } else if (f.st === "wind") {
      f.vx *= 0.8; if (f.fly) f.vy = -30;
      if (f.t > f.wind) {
        f.st = "atk"; f.t = 0;
        if(f.type==="wisp"||f.type==="tidecaller")cast(f,P,S.shots);
        if(f.type==="spider"){f.vy=-315;f.vx=f.face*Math.min(370,adx*2.45);f.ground=false}
        if(f.type==="sentinel"){S.shake=6;burst(f.x,f.y,"#fbb769",18,210)}
        if (f.type === "runner") f.vx = f.face * 520;
        if (f.type === "crow") { const a = Math.atan2(P.y - 40 - f.y, P.x - f.x); f.vx = Math.cos(a) * 460; f.vy = Math.sin(a) * 460; }
        if (f.type === "brute") { S.shake = 8; burst(f.x + f.face * 60, f.y, "#8c85a8", 18, 260); }
      }
    } else if (f.st === "atk") {
      // 判定
      let hx0, hx1, hy0 = f.y - f.h, hy1 = f.y;
      if(f.type==="sentinel"){hx0=f.x-112;hx1=f.x+112;hy0=f.y-33}
      else if (f.type === "walker") { hx0 = f.face > 0 ? f.x : f.x - 60; hx1 = hx0 + 60; }
      else if (f.type === "runner") { hx0 = f.x - 20; hx1 = f.x + 20; f.vx *= Math.pow(0.1, dt); }
      else if (f.type === "brute") { hx0 = f.face > 0 ? f.x : f.x - 140; hx1 = hx0 + 140; hy0 = f.y - 40; hy1 = f.y; }
      else { hx0 = f.x - 18; hx1 = f.x + 18; hy0 = f.y - 15; hy1 = f.y + 15; }
      if (!f.didHit && P.x + 14 > hx0 && P.x - 14 < hx1 && P.y > hy0 && P.y - 70 < hy1) {
        if (P.inv <= 0) f.didHit = true;
        hurtPlayer(f.dmg, f.x, f);
      }
      if (f.t > f.atk) { f.st = "rec"; f.t = 0; f.didHit = false; }
    } else if (f.st === "rec") {
      f.vx *= Math.pow(0.02, dt);
      if (f.fly) { f.vy = -140; }
      if (f.t > f.rec) { f.st = "walk"; f.t = 0; }
    }

    // 物理
    if (f.dropT > 0) f.dropT -= dt; /* 往下一层跳：穿过脚下的楼板 */
    if (!f.fly) {
      if (f.ground && f.y < GROUND - 1 && !platUnder(f, f.y)) f.ground = false;
      if (!f.ground) { f.vy += 1500 * dt; }
      const fy0 = f.y;
      f.y += f.vy * dt;
      if (f.vy < 0 && S.plats.solidCeil) for (const pl of S.plats) if (pl.solid && f.x > pl.x && f.x < pl.x + pl.w) { const bot = pl.rock ? GROUND - pl.base : GROUND - pl.h + 20; if (fy0 - f.h >= bot - 1 && f.y - f.h < bot) { f.y = bot + f.h; f.vy = 0; } } /* 怪也撞头 */
      if (f.vy >= 0 && f.y < GROUND && !(f.dropT > 0)) { const pl = landOn(f, fy0); if (pl) { f.y = pl; f.vy = 0; f.ground = true; } }
      if (f.y >= GROUND) { f.y = GROUND; if (!f.ground && f.vy > 400) { S.shake = Math.max(S.shake, 3); burst(f.x, GROUND, "#7d7896", 6, 120); } f.vy = 0; f.ground = true; }
    } else {
      f.y = clamp(f.y + f.vy * dt, S.street ? CEIL() + 10 : 40, GROUND - 10);
      if (f.st === "hurt") f.vy += 400 * dt;
    }
    const oldX=f.x;
    f.slowT = (f.slowT || 0) - dt; /* 踩在藤希的风痕上：慢 30% */
    f.x = clamp(f.x + f.vx * dt * (f.slowT > 0 ? 0.7 : 1), 20, WORLD - 20);
    // 互相别叠在一起
    if (!f.under) for (const g of S.foes) if (g !== f && g.st !== "dead" && !g.fly && !f.fly && !g.under && (!S.street || Math.abs(g.y - f.y) < 60)) {
      const d = f.x - g.x, m = (f.w + g.w) * 0.4;
      if (Math.abs(d) < m) f.x += Math.sign(d || 1) * (m - Math.abs(d)) * 0.5;
    }
    if(!LV && !f.fly)obstacle(f,oldX,S.plats,GROUND,true);
  }

  // 长夜之影：三种招式轮流用
  function bossAI(f, dt, dx, adx) {
    const P = p();
    const enraged = f.hp < f.maxHp * 0.5;
    if (enraged && !f.raged) { f.raged = true; text(f.x, f.y - 160, "长夜加深", "#c8b4ff", true); S.shake = 12; }
    f.face = Math.sign(dx) || f.face;
    if (f.sealT > 0) { // 被破魔：放不了招，只能往前走
      f.plan = null; f.st = "walk"; f.vx = adx > 60 ? f.face * f.sp : 0;
      if (Math.abs(f.x - P.x) < 40 && P.y > f.y - f.h) hurtPlayer(Math.round(f.dmg * 0.5), f.x, f);
      return;
    }
    if (!f.plan) {
      f.plan = ["orbs", "blink", "spikes", "orbs", "blink"][Math.floor(Math.random() * 5)];
      f.st = "wind"; f.t = 0;
    }
    const sp = enraged ? 1.4 : 1;
    if (f.st === "wind") {
      f.vx = adx > 260 ? f.face * f.sp : 0;
      if (f.t > 0.9 / sp) { f.st = "atk"; f.t = 0; f.fired = 0; }
    } else if (f.st === "atk") {
      if (f.plan === "orbs") {
        if (f.t > f.fired * 0.22 && f.fired < (enraged ? 7 : 5)) {
          f.fired++;
          const a = Math.atan2(P.y - 50 - (f.y - 90), P.x - f.x) + rand(-0.15, 0.15);
          S.shots.push({ x: f.x, y: f.y - 90, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, life: 4, dmg: Math.round(f.dmg * 0.6) });
        }
        if (f.t > 1.6) { f.st = "rec"; f.t = 0; }
      } else if (f.plan === "blink") {
        if (!f.fired) { f.fired = 1; burst(f.x, f.y - 60, "#8a6cff", 24, 260, 0); f.x = clamp(P.x - P.face * 90, 40, WORLD - 40); f.face = Math.sign(P.x - f.x) || 1; f.blinkT = 0; burst(f.x, f.y - 60, "#8a6cff", 24, 260, 0); }
        f.blinkT += dt;
        if (f.blinkT > 0.35 / sp && f.fired === 1) {
          f.fired = 2;
          const x0 = f.face > 0 ? f.x : f.x - 130;
          slash(f.x, f.y - 70, f.face, "#b59cff");
          if (P.x > x0 && P.x < x0 + 130 && P.y > f.y - 140) hurtPlayer(f.dmg, f.x, f);
        }
        if (f.t > 1.0) { f.st = "rec"; f.t = 0; }
      } else if (f.plan === "spikes") {
        if (f.t > f.fired * 0.28 && f.fired < 6) {
          f.fired++;
          const x = f.x + f.face * f.fired * 90;
          S.parts.push({ spike: true, x, y: GROUND, vx: 0, vy: 0, g: 0, life: 0.55, warn: 0.3, col: "#8a6cff", hitDone: false, dmg: Math.round(f.dmg * 0.8) });
        }
        if (f.t > 2) { f.st = "rec"; f.t = 0; }
      }
    } else if (f.st === "rec") {
      f.vx = 0;
      if (f.t > f.rec / sp) { f.st = "walk"; f.plan = null; }
    } else { f.plan = null; }
    if ((!S.big || f.st === "atk") && Math.abs(f.x - P.x) < 40 && P.y > f.y - f.h) hurtPlayer(Math.round(f.dmg * 0.5), f.x, f); /* 不死长夜里它蓄力、喘气时碰着不掉血，不然短兵器没法贴身打 */
  }

  // 地刺的伤害判定放在特效里
  function spikeCheck(dt) {
    const P = p();
    for (const q of S.parts) if (q.spike) {
      q.warn -= dt;
      if (q.warn <= 0 && !q.hitDone) { q.hitDone = true; S.shake = Math.max(S.shake, 4); if (Math.abs(P.x - q.x) < 36 && P.y > GROUND - 90) hurtPlayer(q.dmg, q.x); }
    }
  }

  // ---------------- 绘制 ----------------
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.6, r: Math.random() * 1.4 + 0.3, t: Math.random() * 6 }));
  const ruins = Array.from({ length: 14 }, (_, i) => ({ x: i * 260 + rand(-60, 60), w: rand(40, 110), h: rand(70, 190), tower: Math.random() < 0.35 }));
  const trees = Array.from({ length: 18 }, (_, i) => ({ x: i * 190 + rand(-50, 50), h: rand(60, 130), lean: rand(-0.2, 0.2) }));

  function drawBG() {
    if(!LV && S.region && S.region!=="old" && drawRegionBG(ctx,S.region,W,H,GROUND,S.cam,WORLD,S.seed,GROUND-(S.plats.surf??DEPTH))){ drawStructs(ctx,S.region,S.plats.structs,GROUND,S.cam,W); /* 新分城 / 大神殿地宫 */ }
    else if (S.street) { /* 大街：远景跟着镜头慢慢往下移，再是一排远处的房子、石板路、街 */
      const k = 2 + S.district, c = Math.round(S.camY || 0), up = Math.round(-c * 0.4);
      ctx.save(); ctx.translate(0, c + up); vista(ctx, W, H, GROUND, k, S.time, S.cam); if (up > 0) { ctx.fillStyle = zenith(k); ctx.fillRect(-80, -up - 80, W + 160, up + 81); } ctx.restore();
      SK.drawBack(ctx, S.cam, W);
      ctx.save(); ctx.translate(-S.cam, 0); paving(ctx, Math.floor((S.cam - 80) / 92) * 92, S.cam + W + 80, GROUND, H - GROUND + 60, k, S.time); ctx.restore();
      SK.draw(ctx, S.cam, W, S.time); return;
    }
    else if(!LV){
      vista(ctx,W,H,GROUND,2+S.district,S.time,S.cam);
      ctx.save();ctx.translate(-S.cam,0);
      paving(ctx,-60,WORLD+60,GROUND,H-GROUND+60,2+S.district,S.time);
      ctx.restore();
    }else if (LV.drawBG) LV.drawBG(ctx, env()); else drawSky();
    drawPlats();
    if (S.route) for (const q of S.plats.portals || [S.plats.portal]) drawPortal(ctx, q, GROUND, S.cam, S.time, W);
    if (S.plats.props) drawProps(ctx, S.plats.props, GROUND, S.cam, W, S.time, S.plats.needKey && !S.hasKey ? S.plats.portal : null);
    if (lost()) LOST.drawMid(ctx, LCX()); /* 遗落王城：宝箱、拉杆、刀阵、源晶 */
  }
  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0d0b1d"); g.addColorStop(0.55, "#221c45"); g.addColorStop(1, "#2e2650");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.45 * Math.sin(S.time * 1.4 + s.t);
      ctx.fillStyle = "#e6ebff"; ctx.beginPath(); ctx.arc(((s.x * W * 1.5 - S.cam * 0.05) % W + W) % W, s.y * H, s.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 神月
    const mx = W * 0.78 - S.cam * 0.03, my = H * 0.2;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
    mg.addColorStop(0, "rgba(245,235,205,0.35)"); mg.addColorStop(1, "rgba(245,235,205,0)");
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 120, 0, 7); ctx.fill();
    ctx.fillStyle = "#f3e9cc"; ctx.beginPath(); ctx.arc(mx, my, 38, 0, 7); ctx.fill();
    ctx.fillStyle = "#1a1636"; ctx.beginPath(); ctx.arc(mx + 15, my - 9, 33, 0, 7); ctx.fill();
    // 远处废墟（视差）
    ctx.fillStyle = "#1a1634";
    for (const r of ruins) {
      const x = r.x - S.cam * 0.3;
      const wx = ((x % (W + 400)) + W + 400) % (W + 400) - 200;
      ctx.fillRect(wx, GROUND - r.h - 10, r.w, r.h + 10);
      if (r.tower) { ctx.beginPath(); ctx.moveTo(wx - 6, GROUND - r.h - 10); ctx.lineTo(wx + r.w / 2, GROUND - r.h - 50); ctx.lineTo(wx + r.w + 6, GROUND - r.h - 10); ctx.fill(); }
    }
    // 近处枯树
    ctx.strokeStyle = "#131027"; ctx.lineCap = "round";
    for (const t of trees) {
      const x = t.x - S.cam * 0.6;
      const wx = ((x % (W + 300)) + W + 300) % (W + 300) - 150;
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(wx, GROUND); ctx.lineTo(wx + t.lean * t.h, GROUND - t.h); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(wx + t.lean * t.h * 0.6, GROUND - t.h * 0.6); ctx.lineTo(wx + t.lean * t.h * 0.6 + 26, GROUND - t.h * 0.8);
      ctx.moveTo(wx + t.lean * t.h * 0.8, GROUND - t.h * 0.8); ctx.lineTo(wx + t.lean * t.h * 0.8 - 22, GROUND - t.h); ctx.stroke();
    }
    // 地面
    const gg = ctx.createLinearGradient(0, GROUND, 0, H);
    gg.addColorStop(0, "#2a2442"); gg.addColorStop(1, "#120f22");
    ctx.fillStyle = gg; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = "#3d3560"; ctx.fillRect(0, GROUND, W, 2);
    ctx.fillStyle = "#231e3a";
    for (let i = -1; i < W / 60 + 2; i++) { const x = i * 60 - (S.cam % 60); ctx.fillRect(x, GROUND + 14, 30, 2); }
  }
  function drawPlats() {
    // 平台
    for (const pl of S.plats) {
      const x = pl.x - S.cam, y = GROUND - pl.h;
      if (x > W || x + pl.w < 0) continue;
      if(!LV){if(S.region&&S.region!=="old"&&drawRegionPlat(ctx,S.region,pl,x,y,GROUND,S.time))continue;drawRoad(ctx,pl,x,y,S.time);continue}
      if (LV && LV.drawPlat && LV.drawPlat(ctx, pl, x, y, env())) continue; /* 剧情关卡自己画（断柱、脚手架） */
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x + 6, y + 14, pl.w - 12, 8);
      ctx.fillStyle = "#3a3360"; ctx.fillRect(x, y, pl.w, 12);
      ctx.fillStyle = "#5a4f8a"; ctx.fillRect(x, y, pl.w, 3);
      ctx.fillStyle = "#2a2446"; for (let i = 18; i < pl.w; i += 36) ctx.fillRect(x + i, y + 4, 2, 8);
      ctx.strokeStyle = "#1c1833"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 14, y + 12); ctx.lineTo(x + 8, GROUND); ctx.moveTo(x + pl.w - 14, y + 12); ctx.lineTo(x + pl.w - 8, GROUND); ctx.stroke();
    }
    if (LV) return; /* 剧情关卡：两头不用压暗 */
    // 世界边界
    if (S.cam < 10) { ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(0, 0, 14 - S.cam, H); }
    if (S.cam > WORLD - W - 10) { ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(W - 14, 0, 14, H); }
  }

  const DEER_OPT = { floor: (x, y) => (S.street ? FO.floorAt(x, y) : GROUND), tow: () => K.cloud().on, ram: () => K.ram(), big: () => K.big(), wide: () => WORLD, st: () => K.deer() };
  const LAMB_OPT = { floor: DEER_OPT.floor, who: () => p(), st: () => (K && K.wool ? K.wool() : [0, 0, 0]) };
  const AUR_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, ult: 260, hover: HOVER_MAX, dir: () => hoverDir(), get waves() { return S.waves; }, floor: (x, y) => (S.street ? FO.floorAt(x, y) : GROUND) }; /* 打得到多远，圈就画多大 */
  const BOX_OPT = { get slam() { return AUR_OPT.slam; }, ult: 260, hover: HOVER_MAX, dir: () => hoverDir(), get waves() { return S.waves; }, floor: AUR_OPT.floor, near: () => S.foes.reduce((m, f) => (f.st === "dead" || f.under ? m : Math.min(m, Math.abs(f.x - p().x))), 9999) }; /* 「纸箱骑士」：同上 */
  const PAR_OPT = { king: () => (K && K.party ? K.party()[0] : 0), cmd: () => (K && K.party ? K.party()[1] : 0), floor: (x, y) => RAM_OPT.floor(x, y) }; /* 「拜年队」 */
  const RAM_OPT = { st: () => (K && K.gate ? K.gate() : [0, 0, 0, 1, false]), floor: (x, y) => (S.street ? FO.floorAt(x, y) : GROUND) }; /* 「守岁」 */
  const WICK_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, get again() { return S.mods.w_again ? 210 : 0; }, floor: (x, y) => RAM_OPT.floor(x, y) }; /* 「灯芯」：打得到多远，圈就画多大 */
  const BLOOM_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y) }; /* 「花开」：下砸打得到多远，花就长到哪 */
  const THIEF_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => (K && K.thief ? K.thief() : { sight: 0, steal: 0, copyT: 0, kind: null, fear: false, cv: null }) }; /* 「怪盗」 */
  const KOI_NO = { pools: [], shots: [], flow: null, shift: 0, line: null, cd: 0, lives: 0, near: 9999, aim: false }, KOI_OPT = { rx: 60, ry: 10, get slam() { return S.mods.echo ? 180 : 120; }, get blast() { return S.mods.t_tide ? 112 : 86; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => (K && K.koi ? K.koi() : KOI_NO) }; /* 「锦鲤」：水潭、水弹、浪都在 tideKit 里 */
  const STAR_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => ({ arrows: S.arrows, red: p().grudgeT || 0, aim: p().st === "aim" ? aimVec() : null, charge: S.aiming ? (performance.now() - S.aiming) / 1000 : 0, far: false, near: S.foes.reduce((m, f) => (f.st === "dead" || f.under ? m : Math.min(m, Math.abs(f.x - p().x))), 9999) }) }; /* 「追星」：飞着的箭、记仇还剩几秒、瞄哪 */
  const LAVA_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => ({ ...(K && K.lava ? K.lava() : { bar: 0, emp: 0, on: false, con: 0 }), near: S.foes.reduce((m, f) => (f.st === "dead" || f.under ? m : Math.min(m, Math.abs(f.x - p().x))), 9999) }) }; /* 「熔岩」：都在 stoneKit 里 */
  const KITE_NO = { ult: 0, max: 5, grow: 0, r0: 70, r1: 130, ry: 0.13 }, KITE_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => ({ ...(K && K.kite ? K.kite() : KITE_NO), near: S.foes.reduce((m, f) => (f.st === "dead" || f.under ? m : Math.min(m, Math.abs(f.x - p().x))), 9999) }) }; /* 「纸鸢」：都在 lanceKit 里 */
  const VOYAGE_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => (K && K.voyage ? { ...K.voyage(), barrier: p().barrier || 0 } : { n: 0, ultT: 0, flag: null, left: 0, R: 150, ry: 0.13, on: false, foe: false, barrier: 0 }) }; /* 「远航」：都在 notchKit 里 */
  const PD_NO = { n: 12, max: 12, klass: null, owe: [], near: 9999, won: false, boss: null }, PD_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => (K && K.pd ? K.pd() : PD_NO) }; /* 「货郎」：还剩几枚、谁欠着、学堂都在 purseKit 里 */
  const YX_NO = { dread: 0, brave: 0, brave0: 1, turn: 0, turn0: 1, mid: null, won: false }, YX_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => (K && K.yx ? K.yx() : YX_NO) }; /* 「元宵」：怕、那几夜、倒戈都在 leanKit 里 */
  const SHADOW_OPT = { get slam() { return S.mods.echo ? 180 : 120; }, floor: (x, y) => RAM_OPT.floor(x, y), st: () => (K && K.shadow ? K.shadow() : { pages: 0, max: 5, penT: 0, penK: 0, wrapT: 0, back: 4, near: 9999, boss: null, won: false }) }; /* 「皮影戏」：都在 scribeKit 里 */
  const CANDY_OPT = { floor: (x, y) => RAM_OPT.floor(x, y), st: () => (K && K.candy ? K.candy() : { hv: 0, ul: 0, cane: false, near: 9999, boss: null, won: false }) }; /* 「糖霜」：都在 joyKit 里 */
  const HAR_OPT = { ult: 230, rage: () => (K && K.har ? K.har.rage() : 0), cuts: () => (K && K.har ? K.har.cuts() : 0), quiet: () => !!(K && K.har && K.har.quiet()), floor: (x, y) => (S.street ? FO.floorAt(x, y) : GROUND), near: () => S.foes.reduce((m, f) => (f.st === "dead" || f.under ? m : Math.min(m, Math.abs(f.x - p().x))), 9999) }; /* 「丰年」：止戈在这里砍 230 远（game-heroes.js 的 wrathKit） */
  const FEITIE_OPT = { floor: (x, y) => (S.street ? FO.floorAt(x, y) : GROUND), st: () => ({ ult: (p().decisiveT || 0) > 0, near: S.foes.reduce((m, f) => (f.st === "dead" || f.under ? m : Math.min(m, Math.abs(f.x - p().x))), 9999), boss: S.foes.find((f) => f.st !== "dead" && (f.type === "boss" || f.kind === "weiyuan")) || null, won: S.won || NT.cleared() }) }; /* 「飞帖」 */
  function drawPlayer() {
    const P = p(); if (char.burrow) { P._hare = skinOf(char) === "hare" && tintOf(char); /* 穿的哪个颜色，没穿这款 = false */ if (P._hare) hareUnder(ctx, P, S.cam, S.foes, { pop: S.mods.c_burst ? 110 : 70, ult: 210 }); P._ft = skinOf(char) === "feitie"; if (P._ft) { sfx.dress(char.id, "xiancai-feitie"); feitieUnder(ctx, P, S.cam); } } /* 「雪兔」「飞帖」的特效 */
    if (char.sealSkill) { P._aur = skinOf(char) === "aurora"; P._box = skinOf(char) === "box"; sfx.dress(char.id, P._aur ? "lenie-aurora" : P._box && "lenie-box"); if (P._aur) auroraUnder(ctx, P, S.cam, AUR_OPT); if (P._box) boxUnder(ctx, P, S.cam, BOX_OPT); } /* 「极光」「纸箱骑士」的特效 */
    if (char.wind) { P._deer = skinOf(char) === "deer"; sfx.dress(char.id, P._deer && "tengxi-deer"); if (P._deer) deerUnder(ctx, P, S.cam); } /* 「鹿铃」的特效；鹿自己在怪后面画（deerBack） */
    if (char.joy) { P._sled = skinOf(char) === "winter"; sfx.dress(char.id, P._sled && "xiling-winter"); if (P._sled) { candyUnder(ctx, P, S.cam); sledUnder(ctx, P, S.cam); } } /* 「糖霜」的特效，闪避坐的雪橇 */
    if (char.mend) { sfx.dress(char.id, P._lamb && "pulis-lamb"); if (P._lamb) lambUnder(ctx, P, S.cam, LAMB_OPT); } /* 「暖绒」的特效 */
    if (char.wrath) { P._har = skinOf(char) === "harvest"; sfx.dress(char.id, P._har && "yangu-harvest"); if (P._har) harvestUnder(ctx, P, S.cam); } /* 「丰年」的特效 */
    if (char.king) { P._par = skinOf(char) === "parade"; sfx.dress(char.id, P._par && "kairi-parade"); if (P._par) parUnder(ctx, P, S.cam); } /* 「拜年队」的特效 */
    if (char.lifeSkill) { const sk = skinOf(char); P._fw = sk === "firework"; P._wick = sk === "wick"; sfx.dress(char.id, (P._fw && "weijie-firework") || (P._wick && "weijie-wick")); if (P._fw) fwUnder(ctx, P, S.cam); if (P._wick) wickUnder(ctx, P, S.cam); } /* 「烟花」「灯芯」的特效 */
    if (char.id === "selians") { P._bloom = skinOf(char) === "bloom"; sfx.dress(char.id, P._bloom && "selians-bloom"); if (P._bloom) bloomUnder(ctx, P, S.cam); } /* 「花开」的特效 */
    if (char.analyze) { P._thief = skinOf(char) === "thief"; sfx.dress(char.id, P._thief && "chenluo-thief"); if (P._thief) thiefUnder(ctx, P, S.cam); } /* 「怪盗」的特效 */
    if (char.tide) { P._koi = skinOf(char) === "koi"; sfx.dress(char.id, P._koi && "chaolin-koi"); if (P._koi) koiUnder(ctx, P, S.cam); } /* 「锦鲤」的特效 */
    if (char.bowSkill) { P._star = skinOf(char) === "star"; sfx.dress(char.id, P._star && "ximeng-star"); if (P._star) starUnder(ctx, P, S.cam); } /* 「追星」的特效 */
    if (char.stone) { P._lava = skinOf(char) === "lava"; sfx.dress(char.id, P._lava && "yanxin-lava"); if (P._lava) lavaUnder(ctx, P, S.cam); } /* 「熔岩」的特效 */
    if (char.lance) { P._kite = skinOf(char) === "kite"; sfx.dress(char.id, P._kite && "beike-kite"); if (P._kite) kiteUnder(ctx, P, S.cam); } /* 「纸鸢」的特效 */
    if (char.notch) { P._voyage = skinOf(char) === "voyage"; sfx.dress(char.id, P._voyage && "huona-voyage"); if (P._voyage) voyageUnder(ctx, P, S.cam); } /* 「远航」的特效 */
    if (char.purse) { P._pd = skinOf(char) === "peddler"; sfx.dress(char.id, P._pd && "luoyin-peddler"); if (P._pd) pdUnder(ctx, P, S.cam); } /* 「货郎」的特效 */
    if (char.lean) { P._yx = skinOf(char) === "yuanxiao"; sfx.dress(char.id, P._yx && "feier-yuanxiao"); if (P._yx) yxUnder(ctx, P, S.cam); } /* 「元宵」的特效 */
    if (char.scribe) { P._shadow = skinOf(char) === "shadow"; sfx.dress(char.id, P._shadow && "meimo-shadow"); if (P._shadow) shadowUnder(ctx, P, S.cam); } /* 「皮影戏」的特效 */
    if (char.guard) { P._ram = skinOf(char) === "ram"; sfx.dress(char.id, P._ram && "gaoerde-ram"); if (P._ram) ramUnder(ctx, P, S.cam); } /* 「守岁」的特效 */
    drawBody(); if (P._ft) feitieOver(ctx, P, S.cam); if (P._box) boxOver(ctx, P, S.cam); if (P._kite) kiteOver(ctx, P, S.cam); if (P._pd) pdOver(ctx, P, S.cam); if (P._yx) yxOver(ctx, P, S.cam); if (P._voyage) voyageOver(ctx, P, S.cam); if (P._shadow) shadowOver(ctx, P, S.cam); if (P._lava) { lavaShell(ctx, P, S.cam); lavaOver(ctx, P, S.cam); } if (P._star) starOver(ctx, P, S.cam); if (P._koi) { koiBed(ctx, P, S.cam); koiOver(ctx, P, S.cam); } if (P._thief) { thiefBed(ctx, P, S.cam); thiefOver(ctx, P, S.cam); } if (P._par) parOver(ctx, P, S.cam); if (P._fw) fwOver(ctx, P, S.cam); if (P._wick) wickOver(ctx, P, S.cam); if (P._bloom) bloomOver(ctx, P, S.cam); if (P._ram) ramOver(ctx, P, S.cam); if (P._har) harvestOver(ctx, P, S.cam); if (P._sled) { sledOver(ctx, P, S.cam); candyOver(ctx, P, S.cam); } if (P._lamb) lambOver(ctx, P, S.cam, LAMB_OPT); if (P._deer) deerOver(ctx, P, S.cam); if (P._hare) hareOver(ctx, P, S.cam); if (P._aur) auroraOver(ctx, P, S.cam);
  }
  function drawBody() {
    const P = p(), at = K && K.place ? K.place() : null, x = (at ? at.x : P.x) - S.cam, y = at ? at.y : P.y, f = P.face; /* place：喜灵被百衲衣裹走的那一下，人还画在原来的地方 */
    if (at && at.hide) { drawArrows(); return; }
    if (P.st === "hover" && !P._aur && !P._box) { // 乐尼空中蓄力：方向线 + 剩余时间
      const [dx, dy] = hoverDir(), k = Math.min(1, P.t / HOVER_MAX); ctx.save(); ctx.strokeStyle = C.glow; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(x, y - 50); ctx.lineTo(x + dx * 170, y - 50 + dy * 170); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.beginPath(); ctx.arc(x, y - 50, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke(); ctx.restore();
    }
    if (P.spareLife && P.hp > 0 && !P._fw && !P._wick) { // 未结存着的第二条命：头顶一圈淡光
      ctx.save(); ctx.strokeStyle = `rgba(159,209,255,${0.45 + 0.25 * Math.sin(S.time * 4)})`; ctx.lineWidth = 2.5; ctx.shadowColor = "#9fd1ff"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.ellipse(x, y - 98, 13, 4, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (P.buffT > 0 && P.hp > 0 && !P._fw && !P._wick) { // 未结强化中
      ctx.save(); ctx.globalAlpha = 0.18 + 0.1 * Math.sin(S.time * 16); ctx.fillStyle = "#ffe08a"; ctx.shadowColor = "#ffe08a"; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.ellipse(x, y - 42, 32, 54, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    if (P.hReady > 0 && !P._aur && !P._box) { // 乐尼存着的重击：脚下金圈 + 倒计时
      ctx.save(); ctx.strokeStyle = `rgba(255,224,138,${0.5 + 0.3 * Math.sin(S.time * 12)})`; ctx.lineWidth = 3; ctx.shadowColor = "#ffe08a"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(x, y + 2, 30, 8, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (SWIFT && !char.noAutoHeavy && P.hp > 0) { // 乐尼的蓄重击计数：两个小点 = 两下攻击，金菱形 = 存好的重击
      const ready = P.hReady > 0, n = ready ? 2 : (P.lc || 0), yy = y + 16;
      ctx.save(); ctx.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(x - 18 + i * 12, yy, 4, 0, 7); ctx.fillStyle = i < n ? "#9fe7ff" : "rgba(255,255,255,0.12)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.stroke(); }
      ctx.translate(x + 14, yy); ctx.rotate(Math.PI / 4);
      if (ready) { ctx.shadowColor = "#ffe08a"; ctx.shadowBlur = 10 + 6 * Math.sin(S.time * 12); }
      ctx.fillStyle = ready ? "#ffe08a" : "rgba(255,255,255,0.12)"; ctx.fillRect(-5, -5, 10, 10); ctx.strokeStyle = ready ? "#fff3c4" : "rgba(255,255,255,0.35)"; ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
      if (ready) { ctx.fillStyle = "#ffe08a"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(`下一刀必定重击 ${P.hReady.toFixed(1)}`, x, y + 34); }
    }
    if (P.armorT > 0) { // 霸体光环
      const pulse = 0.5 + 0.5 * Math.sin(S.time * 10);
      if (!P._bloom) { ctx.save(); ctx.strokeStyle = `rgba(255,217,160,${0.45 + pulse * 0.35})`; ctx.lineWidth = 4; ctx.shadowColor = "#ffd9a0"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(x, y - 44, 34, 56, 0, 0, 7); ctx.stroke(); ctx.restore(); } /* 「花开」身后是一朵大花 */
      ctx.fillStyle = "#ffd9a0"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; if (P._bloom) { ctx.save(); ctx.strokeStyle = "rgba(60,14,34,0.85)"; ctx.lineWidth = 3.5; ctx.lineJoin = "round"; ctx.strokeText(`霸体 ${P.armorT.toFixed(1)}`, x, y - 112); ctx.restore(); } ctx.fillText(`霸体 ${P.armorT.toFixed(1)}`, x, y - 112);
    }
    if (P.decisiveT > 0 && P.hp > 0 && !P._hare && !P._ft) { // 闲材果断：身上一层火光
      ctx.save(); ctx.globalAlpha = 0.25 + 0.1 * Math.sin(S.time * 14); ctx.fillStyle = "#ff9a5c"; ctx.shadowColor = "#ff9a5c"; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.ellipse(x, y - 44, 30, 52, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    if (P.barrier > 0 && P.hp > 0 && !P._voyage && !P._bloom && !P._lava && !(P._shadow && K.shadow().wrapT > 0) && !(P._lamb && K.wool()[1] > 0)) { // 护盾：身上一层白光
      ctx.save(); ctx.globalAlpha = 0.2 + 0.08 * Math.sin(S.time * 8); ctx.fillStyle = "#f2f6ff"; ctx.shadowColor = "#fff"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(x, y - 44, 30, 52, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    if (P.grudgeT > 0 && P.hp > 0) { ctx.fillStyle = "#ff7a7a"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText("记仇", x, y - 104); }
    if (P.inv > 0 && P.st !== "dodge" && P.st !== "skill" && P.st !== "burrow" && !(K && K.wrapped && K.wrapped()) && Math.sin(S.time * 40) > 0.3) ctx.globalAlpha = 0.5;
    // 影子
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(x, (S.street ? FO.floorAt(P.x, P.y) : GROUND) + 2, 20, 5, 0, 0, 7); ctx.fill();
    const realCtx = ctx, po = skinOf(char) === "pixel" ? pixBegin(P, x, y, 300, 300, 70, true, PX_HERO) : null; if (po) ctx = po.ctx; // 像素风（有立绘的角色不走像素）
    // 闲材遁地：往下沉进地里，完全下去后只剩一个会走的土包
    const sink = P.st === "burrow" ? clamp(P.t / 0.18, 0, 1) : P.st === "emerge" ? clamp(1 - P.t / 0.14, 0, 1) : P._koi ? koiSink(P) : 0;
    if (P.st === "burrow" && sink >= 1 && P._hare) hareMound(ctx, x, y, P.anim, f, Math.min(1, Math.abs(P.vx) / 240), P._hare);
    else if (P.st === "burrow" && sink >= 1 && !P._ft) {
      ctx.save(); const wob = Math.sin(P.anim * 18) * 2;
      ctx.fillStyle = "#5a4430"; ctx.beginPath(); ctx.ellipse(x, y + 1, 26 + wob, 9, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#7a5c40"; ctx.beginPath(); ctx.ellipse(x - 6, y - 3, 9, 4, 0, Math.PI, 0); ctx.ellipse(x + 9, y - 2, 7, 3, 0, Math.PI, 0); ctx.fill();
      ctx.globalAlpha = 0.35; ctx.strokeStyle = "#ff9a5c"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(x, y - 40, 16, 40, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    const sinkClip = sink > 0;
    if (sinkClip) { ctx.save(); ctx.beginPath(); ctx.rect(x - 90, y - 240, 180, 240); ctx.clip(); }
    ctx.save(); ctx.translate(x + (P._thief ? thiefStep(P) : 0), y + sink * (P._hare ? 128 : 96)); ctx.scale(f * (char.scale || 1), char.scale || 1); /* 兔耳朵高，要沉深一点 */ /* char.scale：剧情里 12 岁的西蒙画小一点 */
    const wind = K && K.cloud ? K.cloud() : null, cloud = wind ? ride(P.rig || (P.rig = {}), { on: wind.on, an: P.anim, vx: P.vx, vy: P.vy, face: f, ground: P.ground, top: wind.top, big: wind.big, wide: skinOf(char) === "illustrated" ? 1.15 : 1 }) : null, onCloud = cloud && skinOf(char) !== "forestChild"; // 藤希风势满：踩着云走（cloud.js）
    if (onCloud) (P._deer ? skis : mount)(ctx, cloud, C, !!po);
    let fl = null; if (P.hitFlash > 0) { if (po) ctx.filter = "brightness(2.2)"; else { fl = flashOn(ctx, 2.2); ctx = fl.ctx; } } /* 挨打闪白：先画到小图上，整张只过一次滤镜（flash.js） */
    const ultAge = P.ultAt == null ? null : P.anim - P.ultAt;
    if (char.id === "selians" && skinOf(char) !== "art3d" && !P._bloom) drawOathImpact(ctx, ultAge);
    const KR = (char.notch || char.lance) && K && K.rig ? K.rig() : null; /* 霍纳：刻了几道、旗在背上还是手里 */
    const classic = skinOf(char) === "classic", SM = !classic || !hasStrike(char) ? null : P.st === "attack" ? P.M || (P.move && mv(P.move)) : P.st === "skill" && char.autoWave ? WAVE_M : null;
    const hit = SM ? strikeOf(char, P.st === "skill" ? "skill" : P.move, SM, P.t, { ground: P.ground, classic: true, mem: P.rig || (P.rig = {}), anim: P.anim, shotA: P.shotA, bare: bareHand(P), pow: K && K.hot ? K.hot() : K && K.pow ? K.pow() : false, win: KR ? KR.win : undefined, chain: chains(P) }) : null;
    const G = classic && char.guard ? { C, st: P.st, move: P.move, wallT: K && K.rig && K.rig().guardUp ? 1 : 0, wallDir: 1, face: 1 } : null, front = G && classicShieldFront(G);
    const dash = classic && P.st === "dodge" ? P.dashPose || dashPose(P.face, 0, P.face) : null;
    const pose = hit || (classic ? holdOf(char, P.st === "chase" ? "run" : P.st === "feign" ? "dead" : P.st, { anim: P.anim, vx: P.vx * f, vy: P.vy, ground: P.ground, guard: front, bare: bareHand(P), cloud, mem: P.rig || (P.rig = {}), dash: dash && { lean: Math.max(dash.lean, dash.up ? -1 : 0.7), up: dash.up, leg: dash.legA }, cast: ultimatePose(char, P.st, ultAge, P.ground) }) : null);
    if (pose) { // 经典皮肤：出招（strikes.js）、站着跑着跳着拿武器（holds.js），每个角色照自己的来，和竞技场同一份
      if (dash && dash.sy !== 1) ctx.scale(1, dash.sy);
      if (P.st === "dead" || P.st === "feign") { const k = clamp(P.t / 0.4, 0, 1), e = k * (2 - k); ctx.translate(26 * e, 0); ctx.rotate(-1.45 * e); ctx.translate(11 * e, 0); } /* 0.4 秒倒在地上（以前死了还站着） */
      if (hit) strikeFx(ctx, "back", hit, C);
      classicStrike(ctx, char, C, pose, { ...(KR ? { win: KR.win, flag: KR.flag } : null), vx: P.vx, anim: P.anim, bare: bareHand(P), ready: P.en >= 100, lookBack: !!hit && char.weapon === "bow" && Math.abs(P.shotA || 0) > Math.PI / 2, shieldFront: front, shield: G ? (g, sx, sy, fr) => classicShield(g, G, 0, fr, sx == null ? null : [sx, sy]) : null });
      if (hit) strikeFx(ctx, "front", hit, C);
    } else if (classic) { // 经典皮肤：旧版动作
    let lean = 0, bob = 0, legA = 0, armA = -0.4;
    if (P.st === "run") { legA = Math.sin(P.anim * 14) * 0.7; bob = Math.abs(Math.sin(P.anim * 14)) * 3; lean = 0.12; }
    if (P.st === "idle") bob = Math.sin(P.anim * 3) * 1.5;
    if (P.st === "jump") { legA = 0.5; armA = -1.2; }
    let sy = 1;
    if (P.st === "dodge") { const d = P.dashPose || dashPose(P.face, 0, P.face); lean = d.lean; legA = d.legA; armA = d.armA; sy = d.sy; }
    if (P.st === "hurt") lean = -0.3;
    if (P.st === "attack") {
      const M = P.M || mv(P.move), k = clamp(P.t / M.a1, 0, 1);
      const MS = M.multi && !M.noLunge; // 未结的多段普攻：动作还是一刀，只是伤害分三下
      const seg = MS ? (P.t % (M.t / 3)) / (M.t / 3) : 0, odd = MS && Math.floor(P.t / (M.t / 3)) % 2 === 1;
      armA = (MS ? (odd ? 1.0 - seg * 2.4 : -1.6 + seg * 2.6) : P.move === "heavy" ? -2.6 + k * 3.9 : P.move === "l3" ? -2.2 + k * 3.6 : P.move === "l2" ? 1.0 - k * 2.4 : -1.6 + k * 2.8) - Math.PI; /* 在身前挥（以前少转半圈，武器全挥到背后去了） */
      lean = 0.15;
    }
    if (P.st === "skill") { armA = -1.8 + clamp(P.t / 0.2, 0, 1) * 2.0 - Math.PI; lean = 0.2; }
    if (P.st === "aim") { armA = -2.6; lean = -0.1; }
    if (P.st === "plunge") { armA = 3.0; legA = 0.3; }
    if (P.st === "land") { armA = 2.7; legA = 0.7; lean = 0.35; bob = -8; } // 落地蹲着收招
    const cast = ultimatePose(char, P.st, ultAge, P.ground);
    if (cast) {
      const w = cast.weight;
      lean += (cast.lean - lean) * w; bob += (-cast.y - bob) * w;
      legA += (cast.spread - legA) * w; armA += (cast.blade - Math.PI - armA) * w;
    }
    const BOW = char.weapon === "bow";
    if (BOW) { // 西蒙：手臂指着射箭的方向（往身后射就转腰回射）
      let a = P.st === "run" ? 0.5 : 0.7;
      if (P.st === "aim") { const [dx, dy] = aimVec(); a = Math.atan2(dy, Math.abs(dx) || 0.001); }
      else if ((P.st === "attack" || P.st === "skill") && P.shotA != null) { a = P.shotA; if (Math.abs(a) > Math.PI / 2) lean = -0.22; }
      armA = a - Math.PI;
    }
    if (sy !== 1) ctx.scale(1, sy);
    ctx.rotate(lean);
    const lookBack = BOW && (P.st === "attack" || P.st === "skill") && P.shotA != null && Math.abs(P.shotA) > Math.PI / 2;
    classicBody(ctx, char, C, { bob, legA, vx: P.vx, anim: P.anim, lookBack }); /* 每个角色的样子在 classic.js */
    // 手臂 + 武器
    if (hasHold(char)) leftAt(P.rig || (P.rig = {}), P.anim, armA + Math.PI + lean, 17, armA + Math.PI + lean, lean, -bob, legA);
    ctx.save(); ctx.translate(2, -50 - bob); ctx.rotate(armA + Math.PI / 2);
    classicArm(ctx, char, C);
    if (BOW) { // 弓：拉弦
      classicBow(ctx, C, P.st === "aim" ? 18 : (P.st === "attack" && P.M && P.t < P.M.a0) ? 12 * P.t / P.M.a0 : 0, P.en >= 100);
    } else classicWeapon(ctx, char, C, P.en >= 100, P.anim);
    ctx.shadowBlur = 0; ctx.restore();
    } else {
    // 骨架动画（rig.js，和竞技场共用）
    const BOW = char.weapon === "bow";
    let aimA = null; if (P.st === "aim" && BOW) { const [dx, dy] = aimVec(); aimA = Math.atan2(dy, Math.abs(dx) || 0.001); }
    drawRig(ctx, { ...(K && K.rig ? K.rig() : null), cloud, face: f, st: K && K.rigSt ? K.rigSt(P.st) : P.st === "hover" ? "aim" : P.st, t: P.st === "hover" ? Math.min(1, P.t) : P.t, anim: P.anim, vx: P.vx * f, vy: P.vy, ground: P.ground, move: P.move, chain: chains(P), M: P.st === "attack" && (P.M || P.move) ? (P.M || mv(P.move)) : null,
      waveAge:P.waveVisual ? P.anim-P.waveVisual.at : -1, waveBack:P.waveVisual?.dx*f<0,
      waveAngle:P.waveVisual ? Math.atan2(P.waveVisual.dy,Math.abs(P.waveVisual.dx))*180/Math.PI : 0,
      char, jumps: P.jumps, quick: P.st === "skill" && !!P.quickWave, belt: false, shotA: P.shotA, aimA, dashPose: P.dashPose, dodgeBack: P.dodgeBack, dodgeVertical: P.dodgeVertical, glow: P.en >= 100, ult: ultAge, fw: P._fw ? P.fwfx : null, wick: P._wick ? P.wickfx : null, bloom: P._bloom ? P.bloomfx : null, par: P._par ? P.parfx : null, ...(P._koi ? { koi: P.koifx, pose: koiPose(P) } : null), ...(P._star ? { star: P.starfx, pose: starPose(P) } : null), ...(P._lava ? { lava: P.lavafx, pose: lavaPose(P) } : null), ...(P._box ? { box: P.boxfx, pose: boxPose(P) } : null), ...(P._kite ? { kite: P.kitefx, pose: kitePose(P) } : null), ...(P._har ? { har: P.harvest, pose: harvestPose(P) } : null), ...(P._ft ? { feitie: P.ftfx, pose: feitiePose(P) } : null), ...(P._shadow ? { shadow: P.shadowfx, pose: shPose(P) } : null), voyage: P._voyage ? P.voyagefx : null, ...(P._pd ? { pd: P.pdfx, pose: pdPose(P) } : null), ...(P._yx ? { yx: P.yxfx, pose: yxPose(P) } : null), ...(P._thief ? { thief: P.thieffx, pose: thiefPose(P) } : null),
      lookBack: BOW && (P.st === "attack" || P.st === "skill") && P.shotA != null && Math.abs(P.shotA) > Math.PI / 2, ...(LV && P.pose ? { pose: P.pose } : null) /* 剧情关卡：抓着绳子滑过去这种固定姿势 */ }, C, P.rig || (P.rig = {}));
    }
    if (onCloud && !P._deer) foam(ctx, cloud);
    if (fl) { ctx = realCtx; flashOff(ctx, fl); }
    ctx.restore(); ctx.globalAlpha = 1;
    if (sinkClip) ctx.restore();
    if (po) { ctx = realCtx; pixEnd(ctx, po); } ctx.globalAlpha = 1;
    if (char.bowSkill && skinOf(char)==="king") {
      drawGrudge(ctx,P,S.cam,char);
      drawBowFx(ctx,P,S.cam,char);
      for (const a of S.arrows) drawArrow(ctx,a,P.anim,S.cam);
      return;
    }
    drawArrows();
  }
  function drawArrows() { /* 西蒙的箭、喜灵的光球 */
    if (p()._star) { starShots(ctx, p(), S.cam); return; } /* 「追星」：流星、星狼 */
    for (const a of S.arrows) {
      if (a.coin) { const X = a.x - S.cam; if (X > -80 && X < W + 80) p()._pd ? thrown(ctx, warePal(char.colors), { ...a, x: X, heavy: a.strong || a.heavy }, S.time) : drawFlying(ctx, X, a.y, a.dx, a.dy, a.strong || a.heavy ? 11.5 : 9, S.time); continue; } /* 洛因的铜钱 */
      if (a.orb) { const X = a.x - S.cam; if (X > -80 && X < W + 80) drawBall(ctx, X, a.y, a.dx, a.dy, (a.size || 11) * (a.strong ? 1.45 : 1), S.time, a.ice, skinOf(char)); continue; }
      const L = a.big ? 64 : 34; ctx.save(); ctx.translate(a.x - S.cam, a.y); ctx.rotate(Math.atan2(a.dy, a.dx)); ctx.lineCap = "round";
      if (a.big) { ctx.shadowColor = C.glow; ctx.shadowBlur = 22; }
      ctx.strokeStyle = a.big ? "#f4ffe6" : "#d9c9a3"; ctx.lineWidth = a.big ? 5 : 2.5; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = C.glow; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L - 8, -5); ctx.moveTo(-L, 0); ctx.lineTo(-L - 8, 5); ctx.stroke(); ctx.restore();
    }
  }

  /* 大街区里怪多：小画布几十张轮着用，不给每只怪都新开一张。挤满屏的时候，样子隔一帧画一次（单双号错开），位置还是每帧都动——看不出来，省一半时间 */
  const slots = []; let frameN = 0, seenN = 0, crowd = 0;
  function slotOf(f) {
    if (f.slot && f.slot.who === f) return f.slot;
    const q = slots.find((o) => o.at < frameN - 1) || (slots[slots.length] = { n: slots.length }); q.who = f; q.at = -9; return (f.slot = q);
  }
  function drawFoe(f) {
    const x = f.x - S.cam, y = f.y;
    if (f.story) { /* 剧情关卡的敌人：自己画自己；挨过打的头上有血条 */
      if (x < -200 || x > W + 200 || !f.paint) return;
      ctx.save(); if (f.st === "dead") ctx.globalAlpha *= clamp(1 - f.t / 0.7, 0, 1); f.paint(ctx, x, y, f); ctx.restore();
      if (!f.quiet && f.st !== "dead" && f.hp < f.maxHp) { ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x - 18, y - f.h - 14, 36, 4); ctx.fillStyle = "#ff8a7a"; ctx.fillRect(x - 18, y - f.h - 14, 36 * clamp(f.hp / f.maxHp, 0, 1), 4); }
      return;
    }
    if (x < -150 || x > W + 150 || f.apart || (f.under && !(f.riseT > 0))) return; /* apart：倒下时散成了碎片（debris.js）；在地底下的：foes.js 的 under 画土包 */
    const out = f.riseT > 0 ? 1 - f.riseT / 0.8 : 1; /* 正从地里往外爬：露出来几成 */
    if (f.sealT > 0 && f.st !== "dead" && p()._box) boxSeal(ctx, x, y - f.h - 32, f.sealT, S.time, x, y - f.h * 0.72, Math.max(20, Math.min(46, f.w * 0.55))); /* 「纸箱骑士」：被破魔的脸上打一个大红叉，再缩到头顶 */
    if (f.sealT > 0 && f.st !== "dead" && p()._aur) sealMark(ctx, x, y - f.h - 30, f.sealT, S.time, x, f.fly ? null : y, f.w); /* 「极光」：被破魔的头上一块冰封印，脚冻住 */
    if (f.records > 0 && f.st !== "dead" && p()._hare) lampRow(ctx, f.records, x - (f.records - 1) * 5.5, y - f.h - 24, S.time);
    else if (f.records > 0 && f.st !== "dead") { // 闲材点在敌人身上的蜡烛
      ctx.save(); for (let i = 0; i < f.records; i++) { const cx = x - f.records * 4 + i * 8, cy = y - f.h - 26; ctx.fillStyle = "#f3e6c8"; ctx.fillRect(cx, cy, 5, 9);
        ctx.fillStyle = "#ffb15c"; ctx.shadowColor = "#ff9a5c"; ctx.shadowBlur = 6; ctx.beginPath(); ctx.ellipse(cx + 2.5, cy - 3, 2, 3.5 * (1 + Math.sin(S.time * 12 + i) * 0.25), 0, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
      ctx.restore();
    }
    const realCtx = ctx, big = f.kind === "weiyuan" ? 560 : f.type === "boss" ? 420 : 300, dead = f.st === "dead", key = S.big && big === 300 ? slotOf(f) : f;
    if (key !== f) {
      const same = !dead && out === 1 && crowd > 18 && key.at === frameN - 1 && (frameN + key.n) % 2 ? pixAgain(key, x, y) : null; key.at = frameN; seenN++;
      if (same) { pixEnd(ctx, same, FO.box(f)); foeMark(f, x, y, dead); return; }
    }
    const po = pixBegin(key, x, y, big, big, f.fly ? big / 2 : 70); if (po) ctx = po.ctx; // 像素风
    if (dead) realCtx.globalAlpha = Math.max(0, 1 - f.t / 0.8);
    if (!f.fly) { ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(x, (S.street ? FO.floorAt(f.x, y) : GROUND) + 2, f.w * 0.6, 5, 0, 0, 7); ctx.fill(); }
    const warn = f.st === "wind";
    const body = f.hitT > 0 ? "#ffffff" : warn && Math.sin(S.time * 30) > 0 ? "#a35a5a" : f.col;
    const jolt = f.flinch > 0 ? (f.flinchDir || 1) * 6 * (f.flinch / 0.12) : 0; // 挨打往后一抖（只是画面，不影响行动）
    ctx.save(); if (out < 1) { ctx.beginPath(); ctx.rect(x - 140, y - 220, 280, 221); ctx.clip(); }
    ctx.translate(x + jolt, y + f.h * (1 - out)); ctx.scale(f.face, 1); if (f.sc && f.type !== "walker" && f.type !== "runner" && f.type !== "brute") ctx.scale(f.sc, f.sc); /* 精英大一圈、小肉团小一圈（三种老的照 w、h 画，自己会变大） */
    if (dead) ctx.rotate(-Math.min(1.4, f.t * 3));
    const sway = f.st === "walk" && !f.kind ? Math.sin(f.wob * 6) * 0.08 : 0;
    ctx.rotate(sway);
    if (f.kind === "weiyuan") WY.drawBody(ctx, f, S.time);
    else if (f.type === "feast") WY.drawFeast(ctx, f, S.time);
    else if (f.mob) FO.look(ctx, f, body, S.time); /* 新怪（foes.js） */
    else if (additions[f.type]) drawNewFoe(ctx,f,body);
    else if (f.type === "crow") {
      const flap = Math.sin(S.time * 18) * 12;
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-18, -14 - flap); ctx.lineTo(6, -4); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(24, 0); ctx.lineTo(14, 3); ctx.fill();
      ctx.fillStyle = "#ff5c5c"; ctx.fillRect(9, -4, 3, 3);
    } else if (f.type === "boss") {
      const fl = Math.sin(S.time * 2) * 4;
      const og = ctx.createRadialGradient(0, -70, 10, 0, -70, 110);
      og.addColorStop(0, "rgba(138,108,255,0.35)"); og.addColorStop(1, "rgba(138,108,255,0)");
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, -70, 110, 0, 7); ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-50, -80, -20, -120 + fl); ctx.lineTo(20, -120 + fl);
      ctx.quadraticCurveTo(50, -80, 40, 0);
      for (let i = 0; i < 5; i++) ctx.lineTo(40 - i * 20 - 10, -12 + (i % 2) * 12);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -125 + fl, 22, 0, 7); ctx.fill();
      ctx.fillStyle = "#cdb8ff"; ctx.shadowColor = "#a88bff"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(-8, -127 + fl, 4, 0, 7); ctx.arc(10, -127 + fl, 4, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = "#cdb8ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -150 + fl, 14, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else {
      const h = f.h, w = f.w;
      // 腿
      ctx.strokeStyle = "#1e2a24"; ctx.lineWidth = f.type === "brute" ? 10 : 6; ctx.lineCap = "round";
      const la = f.st === "walk" ? Math.sin(f.wob * 8) * 0.5 : 0;
      ctx.beginPath(); ctx.moveTo(-w * 0.15, -h * 0.35); ctx.lineTo(-w * 0.15 + Math.sin(la) * 12, -2);
      ctx.moveTo(w * 0.15, -h * 0.35); ctx.lineTo(w * 0.15 - Math.sin(la) * 12, -2); ctx.stroke();
      // 身体（破布）
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-w / 2, -h * 0.3); ctx.lineTo(-w * 0.4, -h * 0.82); ctx.lineTo(w * 0.4, -h * 0.82); ctx.lineTo(w / 2, -h * 0.3);
      ctx.lineTo(w * 0.2, -h * 0.25); ctx.lineTo(0, -h * 0.33); ctx.lineTo(-w * 0.2, -h * 0.25); ctx.closePath(); ctx.fill();
      if (f.type === "brute") { ctx.fillStyle = "#6d6a7d"; ctx.fillRect(-w * 0.42, -h * 0.8, w * 0.84, h * 0.18); }
      // 头
      ctx.fillStyle = f.hitT > 0 ? "#fff" : "#a9b8a8";
      ctx.beginPath(); ctx.arc(w * 0.08, -h * 0.9, w * (f.type === "brute" ? 0.26 : 0.32), 0, 7); ctx.fill();
      ctx.fillStyle = "#ff4d4d"; ctx.shadowColor = "#ff4d4d"; ctx.shadowBlur = 6;
      ctx.fillRect(w * 0.14, -h * 0.93, 4, 3); ctx.shadowBlur = 0;
      // 手臂/武器
      ctx.strokeStyle = body; ctx.lineWidth = f.type === "brute" ? 10 : 6;
      let aa = f.st === "wind" ? -2.2 : f.st === "atk" ? 0.6 : -0.3 + Math.sin(f.wob * 3) * 0.2;
      if (f.type === "runner" && f.st === "atk") aa = -0.1;
      ctx.save(); ctx.translate(w * 0.2, -h * 0.75); ctx.rotate(aa + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, h * 0.35); ctx.stroke();
      if (f.type === "brute") { ctx.fillStyle = "#4a4660"; ctx.fillRect(-14, h * 0.35, 28, 26); }
      ctx.restore();
    }
    ctx.restore();
    if (po) { if (S.big && !dead) LT.side(po, f); ctx = realCtx; pixEnd(ctx, po, S.big ? FO.box(f) : null); }
    foeMark(f, x, y, dead);
  }
  function foeMark(f, x, y, dead) { /* 头上的：要出手了的「!」、血条 */
    const warn = f.st === "wind";
    // 预警
    if(warn && f.type==="sentinel"){
      ctx.fillStyle="#ff81484d";ctx.fillRect(x-112,y-5,224,5);
    }
    if (warn && !dead) { ctx.fillStyle = "#ff6b6b"; ctx.font = "bold 22px system-ui"; ctx.textAlign = "center"; ctx.fillText("!", x, y - f.h - 22); }
    // 血条
    if (!dead && f.ax2) { /* 精英：一直有血条，长一点，上面写词缀和名字 */
      const w2 = 74, by = y - f.h - 16; ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(x - w2 / 2 - 1, by - 1, w2 + 2, 8); ctx.fillStyle = "#ffb03c"; ctx.fillRect(x - w2 / 2, by, w2 * Math.max(0, f.hp) / f.maxHp, 6);
      if (f.ward > 0) { ctx.fillStyle = "#eef4ff"; ctx.fillRect(x - w2 / 2, by, w2 * f.ward / f.wardMax, 2.5); }
      ctx.font = "bold 12px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(8,6,18,0.8)"; const nm = FO.eliteName(f); ctx.strokeText(nm, x, by - 5); ctx.fillStyle = "#ffe3a6"; ctx.fillText(nm, x, by - 5);
    } else if (!dead && f.type !== "boss" && f.hp < f.maxHp) {
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x - 22, y - f.h - 14, 44, 4);
      ctx.fillStyle = "#e66"; ctx.fillRect(x - 22, y - f.h - 14, 44 * f.hp / f.maxHp, 4);
    }
    ctx.globalAlpha = 1;
  }

  function drawFX() {
    for (const q of S.parts) {
      const x = q.x - S.cam;
      if (q.blast) { /* 炸开的一圈（foes.js、street.js） */
        const k = 1 - q.life / 0.34, r = q.r * (0.35 + 0.65 * Math.sqrt(Math.max(0, k))); ctx.globalAlpha = 0.32 * (1 - k); ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(x, q.y, r, 0, 7); ctx.fill();
        ctx.globalAlpha = Math.max(0, 1 - k); ctx.strokeStyle = q.col; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, q.y, r, 0, 7); ctx.stroke();
      } else if (q.ghost) { drawGhost(ctx, x, q.y, q.face, q.pose, q.col, Math.max(0, q.life / 0.2) * 0.4); }
      else if (q.tip) tipStar(ctx, { ...q, x }); /* 贝克：枪尖打中的金星 */
      else if (q.ring) {
        ctx.globalAlpha = q.life / 0.35; ctx.strokeStyle = q.col; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(x, q.y, 130 * (1 - q.life / 0.35) + 20, 26 * (1 - q.life / 0.35) + 6, 0, 0, 7); ctx.stroke();
      } else if (q.slash) {
        ctx.globalAlpha = q.life / 0.16; ctx.strokeStyle = q.col; ctx.lineWidth = 6; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(x, q.y, 58, q.face > 0 ? -1.2 : Math.PI - 1.2 + 0.0, q.face > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(x, q.y, 50, q.face > 0 ? -0.9 : Math.PI - 0.9, q.face > 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
      } else if (q.spike) {
        if (q.warn > 0) { ctx.globalAlpha = 0.6; ctx.fillStyle = "#8a6cff"; ctx.fillRect(x - 30, GROUND - 3, 60, 4); }
        else { ctx.globalAlpha = Math.min(1, q.life * 4); ctx.fillStyle = "#6b4fd8";
          ctx.beginPath(); ctx.moveTo(x - 26, GROUND); ctx.lineTo(x - 8, GROUND - 90); ctx.lineTo(x, GROUND - 40); ctx.lineTo(x + 10, GROUND - 110); ctx.lineTo(x + 26, GROUND); ctx.fill(); }
      } else {
        ctx.globalAlpha = Math.max(0, q.life * 1.8); ctx.fillStyle = q.col; ctx.fillRect(x, q.y, q.r, q.r);
      }
    }
    ctx.globalAlpha = 1;
    // 技能波
    for (const w of S.waves) {
      const x = w.x - S.cam; if (p()._box) { boxWave(ctx, p().C, x, w.y, Math.atan2(w.dy, w.dx), w.big || 1, S.time, !!w.ctl, S.waves.length); continue; } if (p()._aur) { auroraWave(ctx, x, w.y, Math.atan2(w.dy, w.dx), w.big || 1, S.time, !!w.ctl, S.waves.length); continue; } if (p()._bloom) { bloomWave(ctx, p().C, x, w.y, Math.atan2(w.dy || 0, w.dx || w.dir), w.big || 1, S.time); continue; }
      if (skinOf(char) === "anim" && drawFx(ctx, "wave", x, w.y, 118 * (w.big || 1), Math.atan2(w.dy, w.dx), 1, C.glow, 0.72, 0.5)) continue; // 新月斩：贴图剑气
      ctx.save(); ctx.translate(x, w.y); ctx.rotate(Math.atan2(w.dy, w.dx)); if (w.big) ctx.scale(w.big, w.big);
      ctx.shadowColor = C.glow; ctx.shadowBlur = 24;
      ctx.fillStyle = "rgba(220,240,255,0.9)";
      ctx.beginPath(); ctx.arc(-20, 0, 80, -1.1, 1.1); ctx.arc(-50, 0, 72, 1.0, -1.0, true); ctx.fill();
      ctx.restore();
    }
    // 弹
    ctx.fillStyle = "#b59cff"; ctx.shadowColor = "#8a6cff"; ctx.shadowBlur = 12;
    for (const s of S.shots) if (!s.flesh && !s.look) { if (s.pal) ctx.fillStyle = "#ffd98a"; ctx.beginPath(); ctx.arc(s.x - S.cam, s.y, 7, 0, 7); ctx.fill(); if (s.pal) ctx.fillStyle = "#b59cff"; } /* 费尔的靠山打出来的是金的 */
    ctx.shadowBlur = 0;
    if (S.big) for (const s of S.shots) if (s.look) FO.shotLook(ctx, s, s.x - S.cam, S.time); /* 弩箭、火瓶、火星 */
    for (const s of S.shots) if (s.flesh) { // 伪源吐的肉块
      ctx.fillStyle = "#9c8358"; ctx.beginPath(); ctx.arc(s.x - S.cam + 2, s.y + 2, 11, 0, 7); ctx.fill();
      ctx.fillStyle = "#d6c194"; ctx.beginPath(); ctx.arc(s.x - S.cam, s.y, 11, 0, 7); ctx.fill();
      ctx.fillStyle = "#7a6442"; ctx.beginPath(); ctx.arc(s.x - S.cam - 3, s.y - 2, 2, 0, 7); ctx.arc(s.x - S.cam + 3, s.y - 2, 2, 0, 7); ctx.fill();
    }
    // 回复球
    for (const o of (S.orbs || [])) {
      ctx.fillStyle = "#9ff0b0"; ctx.shadowColor = "#9ff0b0"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(o.x - S.cam, o.y + Math.sin(S.time * 4) * 4, 8, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
    // 飘字
    ctx.textAlign = "center";
    let old = S.texts.length - 80; /* 字太多（一屏几十只怪一起掉血）只画最新的八十个，大字都画 */
    for (const t of S.texts) {
      if (old-- > 0 && !t.big) continue; if (t.num && (t.x < S.cam - 60 || t.x > S.cam + W + 60)) continue; /* 屏幕外的数字不画 */
      ctx.globalAlpha = Math.min(1, t.life * 2); if (t.num) { drawNum(ctx, t, t.x - S.cam, t.y); continue; } ctx.fillStyle = t.col;
      ctx.font = t.big ? "bold 22px 'Songti SC','Noto Serif SC',serif" : t.small ? "bold 12px system-ui,sans-serif" : "bold 15px system-ui,sans-serif"; /* small：法术、持续伤害的小字 */
      ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 3; ctx.strokeText(t.t, t.x - S.cam, t.y); ctx.fillText(t.t, t.x - S.cam, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // 瞄大招：画面变暗，从角色身上拉出一道方向线
  function drawAim() {
    const P = p(); if (P.st !== "aim") return;
    const [dx, dy] = aimVec(), x = P.x - S.cam, y = P.y - 50;
    if (K && K.drawAim) K.drawAim(ctx, S.cam); /* 喜灵：落在哪、圈里有几个会笑 */
    else {
    ctx.fillStyle = "rgba(8,6,20,0.45)"; ctx.fillRect(-20, -20, W + 40, H + 40);
    if (P._star) starCharge(ctx, P, S.cam);
    if (P._star) starAim(ctx, C, [[x + dx * 40, y - 2 + dy * 40], [x + dx * 236, y - 2 + dy * 236]], P.anim, 1.4); else {
    ctx.save(); ctx.strokeStyle = C.glow; ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.shadowColor = C.glow; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * 220, y + dy * 220); ctx.stroke(); ctx.setLineDash([]);
    const a = Math.atan2(dy, dx), ex = x + dx * 230, ey = y + dy * 230;
    ctx.fillStyle = C.glow; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 16, ey + Math.sin(a) * 16);
    ctx.lineTo(ex + Math.cos(a + 2.4) * 16, ey + Math.sin(a + 2.4) * 16); ctx.lineTo(ex + Math.cos(a - 2.4) * 16, ey + Math.sin(a - 2.4) * 16); ctx.fill();
    ctx.restore(); } }
    const left = Math.max(0, 3 - (performance.now() - S.aiming) / 1000);
    ctx.textAlign = "center"; ctx.font = "bold 16px system-ui"; ctx.fillStyle = "#e6f3ff";
    ctx.fillText(`瞄准${(char.pveSkillName || char.skill.name)} · 松手放出 ${left.toFixed(1)}`, W / 2, H * 0.2);
  }

  const FX = 100, FY = 50; /* 小地图的格子（世界像素） */
  function revealFog() {
    const P = p(), ph = GROUND - P.y, add = (x0, x1, h0, h1) => { for (let cx = Math.floor(Math.max(0, x0) / FX); cx <= Math.floor(Math.min(WORLD, x1) / FX); cx++) for (let cy = Math.floor(Math.max(0, h0) / FY); cy <= Math.floor(h1 / FY); cy++) S.fog.add(cx + "," + cy); };
    const t = S.plats.tiles;
    if (t) { lightTiles(); for (const i of S.lit) if (!t.S[i]) { const c = i % t.cols, rr = (i / t.cols) | 0; S.fog.add(Math.floor((c * t.T + t.T / 2) / FX) + "," + Math.floor(((t.rows - rr - 0.5) * t.T) / FY)); } return; }
    add(P.x - W * 0.35, P.x + W * 0.35, ph - 40, ph + layerH() * 0.8);
    if (S.plats.rooms) for (const q of S.plats.rooms) if (P.x >= q.x0 && P.x <= q.x1 && ph >= q.base - 4 && ph <= q.base + q.hh) add(q.x0, q.x1 - 1, q.base, q.base + q.hh - 1); /* 进了房间：整间都显示 */
  }
  function lightTiles() { /* 主题地宫：从人站的格子往外找连着的空地（穿不过岩石和没打开的易碎墙），近处的才看得见 */
    const t = S.plats.tiles, P = p(), C = t.cols, Rw = t.rows;
    if (!t.brkIdx) { t.brkIdx = new Map(); for (const k of t.brk) for (let rr = k.r0; rr <= k.r1; rr++) t.brkIdx.set(rr * C + k.c, k.wall); }
    const blocked = (i) => t.S[i] === 1 || (t.brkIdx.has(i) && t.brkIdx.get(i).h > -1000);
    const c0 = Math.max(0, Math.min(C - 1, Math.floor(P.x / t.T))), r0 = Math.max(0, Math.min(Rw - 1, Rw - 1 - Math.floor((GROUND - P.y + 4) / t.T)));
    const lit = new Set(), q = [r0 * C + c0]; lit.add(q[0]);
    const RX = Math.ceil(W * 0.62 / t.T), RY = Math.ceil(H * 0.55 / t.T);
    while (q.length) { const i = q.pop(), c = i % C, rr = (i / C) | 0;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = rr + dr; if (nc < 0 || nc >= C || nr < 0 || nr >= Rw || Math.abs(nc - c0) > RX || Math.abs(nr - r0) > RY) continue;
        const j = nr * C + nc; if (lit.has(j)) continue; lit.add(j); if (!blocked(j)) q.push(j); } } /* 岩石的那一格也算看见（看得见墙面），但不再往里看 */
    S.lit = lit; if (!S.seenT) S.seenT = new Set(); for (const i of lit) S.seenT.add(i);
  }
  function drawDark() { /* 没看见过的：全黑；看见过但现在看不到的：暗一点 */
    const t = S.plats.tiles, C = t.cols, T = t.T;
    const ca = Math.max(0, Math.floor(S.cam / T) - 1), cb = Math.min(C - 1, Math.ceil((S.cam + W) / T) + 1);
    const top = GROUND - t.rows * T, ra = Math.max(0, Math.floor(((S.camY || 0) - top) / T) - 1), rb = Math.min(t.rows - 1, Math.ceil(((S.camY || 0) + H - top) / T) + 1);
    for (let rr = ra; rr <= rb; rr++) for (let c = ca; c <= cb; c++) { const i = rr * C + c; if (S.lit.has(i)) continue;
      ctx.fillStyle = S.seenT && S.seenT.has(i) ? "rgba(4,4,12,0.6)" : "rgba(3,3,9,0.97)"; ctx.fillRect(c * T - S.cam - 0.5, top + rr * T - 0.5, T + 1, T + 1); }
    for (const q of S.plats.props || []) if (q.kind === "crystal" && q.hp > 0) { /* 紫色水晶在黑暗里也会一闪一闪，看得见远处有宝石 */
      const c = Math.floor(q.x / T), rr = t.rows - Math.round(q.h / T) - 1; if (S.lit.has(rr * C + c) || c < ca || c > cb) continue;
      const a = 0.35 + 0.3 * Math.sin(S.time * 2.5 + q.x); ctx.fillStyle = `rgba(178,140,255,${a})`; ctx.beginPath(); ctx.arc(q.x - S.cam, GROUND - q.h - 16, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(178,140,255,${a * 0.25})`; ctx.beginPath(); ctx.arc(q.x - S.cam, GROUND - q.h - 16, 16, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawMap(x, y, w, h, cx, ch, s, full) { /* 地图：只画走过的格子里的东西 */
    const seen = (wx, wh) => S.fog.has(Math.floor(wx / FX) + "," + Math.floor(Math.max(0, wh) / FY));
    const mx = (wx) => x + w / 2 + (wx - cx) * s, my = (wh) => y + h / 2 - (wh - ch) * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = "rgba(8,8,18,0.72)"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(70,84,140,0.55)";
    for (const k of S.fog) { const [a, b] = k.split(","); const px = mx(a * FX), py = my((+b + 1) * FY); ctx.fillRect(px, py, FX * s + 0.6, FY * s + 0.6); }
    ctx.lineWidth = full ? 2 : 1.4;
    for (const pl of S.plats) {
      if (pl.h < -1000 || pl.kind === "rung" || pl.rock) continue;
      if (pl.kind === "wall") { if (seen(pl.x + pl.w / 2, (pl.base || 0) + 4)) { ctx.strokeStyle = "#b9c0e8"; ctx.beginPath(); ctx.moveTo(mx(pl.x + pl.w / 2), my(pl.base || 0)); ctx.lineTo(mx(pl.x + pl.w / 2), my(pl.h)); ctx.stroke(); } continue; }
      ctx.strokeStyle = pl.kind === "street" || pl.kind === "layer" ? "#cfd5f5" : "#9aa3cf";
      for (let a = pl.x; a < pl.x + pl.w; a += FX) { const b2 = Math.min(pl.x + pl.w, a + FX); if (seen((a + b2) / 2, pl.h)) { ctx.beginPath(); ctx.moveTo(mx(a), my(pl.h)); ctx.lineTo(mx(b2), my(pl.h)); ctx.stroke(); } }
    }
    { ctx.strokeStyle = "#cfd5f5"; for (let a = 0; a < WORLD; a += FX) if (seen(a + FX / 2, 0)) { ctx.beginPath(); ctx.moveTo(mx(a), my(0)); ctx.lineTo(mx(a + FX), my(0)); ctx.stroke(); } }
    const dot = (wx, wh, col, r) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(mx(wx), my(wh), r, 0, Math.PI * 2); ctx.fill(); };
    for (const q of S.plats.portals || (S.plats.portal ? [S.plats.portal] : [])) if (seen(q.x, q.h + 10)) dot(q.x, q.h + 40, "#c8b4ff", full ? 6 : 4);
    for (const q of S.plats.props || []) if (seen(q.x, q.h + 10)) {
      if (q.kind === "key" && !q.taken) dot(q.x, q.h + 20, "#ffd27a", full ? 5 : 3.5);
      else if (q.kind === "chest" && !q.open) dot(q.x, q.h + 14, "#e8c06a", full ? 4 : 3);
      else if (q.kind === "altar" && !q.used) dot(q.x, q.h + 24, "#b39dff", full ? 4 : 3);
    }
    const P = p(); dot(P.x, GROUND - P.y + 30, "#ffffff", full ? 5 : 3.5);
    ctx.restore();
    ctx.strokeStyle = "rgba(200,190,255,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  function drawMinimap(pad) { /* 右上角的小地图；点它（或按 M）打开整张地图 */
    const P = p(), w = Math.min(190, W * 0.26), h = Math.round(w * 0.45), x = W - pad - w, y = pad + 40;
    drawMap(x, y, w, h, P.x, GROUND - P.y, w / 2600, false);
    S.mmRect = { x, y, w, h };
    if (S.bigMap) {
      const top = DEPTH + 420, s = Math.min((W * 0.92) / WORLD, (H * 0.72) / top), bw = WORLD * s, bh = top * s;
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, 0, W, H);
      drawMap((W - bw) / 2, (H - bh) / 2, bw, bh, WORLD / 2, top / 2 - 40, s, true);
      ctx.fillStyle = "#cfc9e6"; ctx.font = "13px system-ui,sans-serif"; ctx.textAlign = "center";
      ctx.fillText("整张地图 · 白点是你，紫圈传送门，黄点钥匙 · 再点一下关掉", W / 2, (H - bh) / 2 - 10);
    }
    return h + 8;
  }
  /* 左上角：拿到的天赋，一个一个小方格。颜色 = 哪一组，右下角数字 = 拿了几次，盖着黑影 = 还在冷却 */
  const KIND_COL = { 通用: "#f3d27a", 职业: "#8fc7ff", 角色: "#d2a8ff", 组合: "#ffab6b" };
  function drawPicks(x0, y0) {
    const cnt = new Map(); for (const id of S.picks) cnt.set(id, (cnt.get(id) || 0) + 1);
    const s = 19, g = 3, per = Math.max(6, Math.floor(Math.min(W - x0 * 2 - (S.big ? 150 : 96), 330) / (s + g))); let i = 0;
    ctx.save(); ctx.textAlign = "center"; ctx.lineWidth = 1.2;
    for (const [id, n] of cnt) {
      const b = TAL[id]; if (!b) continue;
      const x = x0 + (i % per) * (s + g), y = y0 + Math.floor(i / per) * (s + g), col = KIND_COL[b.kind] || KIND_COL.通用; i++;
      ctx.fillStyle = "rgba(12,10,26,0.72)"; ctx.fillRect(x, y, s, s); ctx.strokeStyle = col; ctx.strokeRect(x + 0.6, y + 0.6, s - 1.2, s - 1.2);
      ctx.fillStyle = col; ctx.font = "bold 12px 'Songti SC','Noto Serif SC',serif"; ctx.fillText(b.ch, x + s / 2, y + 14);
      const k = B.cool(id); if (k > 0) { ctx.fillStyle = "rgba(6,4,16,0.66)"; ctx.fillRect(x, y, s, s * k); }
      if (n > 1) { ctx.fillStyle = "#0c0a1a"; ctx.fillRect(x + s - 8, y + s - 9, 9, 10); ctx.fillStyle = "#fff"; ctx.font = "bold 9px system-ui,sans-serif"; ctx.fillText(String(n), x + s - 3.5, y + s - 1); }
    }
    ctx.restore();
    return Math.ceil(i / per) * (s + g) + 4;
  }
  function drawHUD() {
    if (LV) return drawLvHUD();
    const P = p(), pad = 12, dy = S.big ? 17 : 0; /* 老街区：能量条下面多一条「下一个天赋」 */
    const bw = Math.min(220, W * 0.42);
    // 生命
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(pad, pad, bw, 12);
    ctx.fillStyle = P.hp / P.max < 0.3 ? "#ff5c6c" : "#ff8a9a"; ctx.fillRect(pad, pad, bw * P.hp / P.max, 12);
    if (P.barrier > 0) { const k = Math.max(0, P.hp / P.max), sk = Math.max(0.02, Math.min(1, P.barrier / P.max)), s0 = Math.min(k, 1 - sk); ctx.fillStyle = "#f2f6ff"; ctx.fillRect(pad + bw * s0, pad, bw * sk, 12); const ln = (P.layers || []).length; ctx.font = "bold 11px system-ui"; ctx.textAlign = "left"; ctx.fillText("盾 " + Math.round(P.barrier) + (ln > 1 ? " ×" + ln : ""), pad + bw + 6, pad + 10); } // 护盾
    // 破魔值
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(pad, pad + 16, bw, 7);
    ctx.fillStyle = P.en >= 100 ? (Math.sin(S.time * 10) > 0 ? "#dff3ff" : C.glow) : C.glow; ctx.fillRect(pad, pad + 16, bw * P.en / EN_MAX, 7);
    if (EN_MAX > 100) { ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(pad + bw / 2 - 1, pad + 15, 2, 9); } // 能存两个
    if (S.big) NT.bar(ctx, pad, pad + 26, bw);
    ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#cfc9e6";
    ctx.fillText(`${char.name} · ${Math.ceil(P.hp)}/${P.max}`, pad, pad + 38 + dy);
    if (P.en >= 100) { ctx.fillStyle = C.glow; ctx.fillText(`${(char.pveSkillName || char.skill.name)} 就绪`, pad, pad + 54 + dy); }
    if (P.shield > 0) { ctx.fillStyle = "#f3e9cc"; ctx.fillText("月之盾 ×" + P.shield, pad + 110, pad + 38 + dy); }
    if (P.spareLife) { ctx.fillStyle = "#9fd1ff"; ctx.fillText("第二条命 ✓", pad + 110, pad + 54 + dy); }
    else if (P.paidLife) { ctx.fillStyle = "#9fd1ff"; ctx.fillText("额外生命 ✓", pad + 110, pad + 54 + dy); }
    if (P.buffT > 0) { ctx.fillStyle = "#ffe08a"; ctx.fillText("强化 " + P.buffT.toFixed(1) + "s", pad + 190, pad + 54 + dy); }
    let ih = S.picks.length ? drawPicks(pad, pad + 61 + dy) : 0;
    if (S.big) for (const [ch, name, sec, col] of SK.hud()) { ctx.font = "bold 13px 'Songti SC','Noto Serif SC',serif"; ctx.textAlign = "left"; ctx.fillStyle = "rgba(12,10,26,0.72)"; ctx.fillRect(pad, pad + 62 + dy + ih, 98, 18); ctx.fillStyle = col; ctx.fillRect(pad, pad + 78 + dy + ih, 98 * sec / 30, 2); ctx.fillText(`${ch} ${name} ${Math.ceil(sec)}`, pad + 5, pad + 75 + dy + ih); ih += 22; } /* 月祠求来的 */
    if (K && K.hud) K.hud(ctx, pad, pad + 62 + dy + ih); /* 风势、不动如岩、人心、硬化…… */
    const boss = S.foes.find((f) => f.type === "boss" && f.st !== "dead"), upTop = S.big && hooks.bottomSpace && H >= 500; /* upTop：手机竖着拿，底下是按键，首领的血条看右上角那条 */
    if (S.big) NT.hud(ctx, W, H, upTop && boss && boss.kind === "weiyuan" ? WY.hud(boss).sub : ""); /* 右上：第几夜、还剩多久、怪、时间、源晶、连击 */
    else {
    // 右上
    ctx.textAlign = "right"; ctx.fillStyle = "#f3d27a"; ctx.font = "bold 15px system-ui,sans-serif";
    ctx.fillText(`第 ${S.night} 夜  ${S.score} 分`, W - pad, pad + 12);
    ctx.fillStyle = "#9fe7ff"; ctx.font = "13px system-ui,sans-serif";
    ctx.fillText(`◆ ${S.crystals}`, W - pad, pad + 30);
    const mmH = S.route && S.fog ? drawMinimap(pad) : 0;
    if (S.combo >= 3) { ctx.textAlign = "right"; ctx.fillStyle = "#ffe08a"; ctx.font = "bold 22px system-ui"; ctx.fillText(`${S.combo} 连击`, W - pad, pad + 58 + mmH); }
    }
    // Boss 血条
    if (boss && !upTop) {
      const bw2 = Math.min(420, W * 0.7), bx = (W - bw2) / 2, by = H - 26;
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(bx, by, bw2, 10);
      const bh = boss.kind === "weiyuan" ? WY.hud(boss) : { name: "长夜之影", sub: "", col: "#9b7dff" };
      ctx.fillStyle = bh.col; ctx.fillRect(bx, by, bw2 * Math.max(0, boss.hp) / boss.maxHp, 10);
      if (boss.kind === "weiyuan") { ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(bx + bw2 * 0.5 - 1, by - 2, 2, 14); } // 一半血：不朽
      ctx.textAlign = "center"; ctx.fillStyle = "#d7caff"; ctx.font = "13px 'Songti SC',serif"; ctx.fillText(bh.name + (bh.sub ? "　" + bh.sub : ""), W / 2, by - 6);
    }
    // 波次横幅
    if (S.banner > 0) {
      ctx.globalAlpha = Math.min(1, S.banner);
      ctx.textAlign = "center"; ctx.fillStyle = "#f3d27a"; ctx.font = "bold 34px 'Songti SC','Noto Serif SC',serif";
      ctx.fillText(MODE === "weiyuan" ? "伪源" : LAST_NIGHT < Infinity ? `第 ${S.night} / ${LAST_NIGHT} 夜` : `第 ${S.night} 夜`, W / 2, H * 0.32);
      if(!LV && (!S.boss || S.guardWave)){
        ctx.font="bold 15px system-ui";ctx.fillStyle="#faedcc";
        ctx.fillText(S.guardWave?"清除守卫 · 迎战伪源":S.route?(castle()?(S.plats.lost?"遗落王城  ·  一路往下，最深处有传送门":S.castleIdx===-2?"新分城 · 先找钥匙，再找传送门":S.castleIdx===-3?"大神殿地宫 · 先找钥匙，再找传送门":S.castleIdx<0?"随机地宫 · 先找钥匙，再找传送门":"城堡地宫 第"+(S.castleIdx+1)+"关「"+CASTLE_LEVELS[S.castleIdx].name+"」  ·  找到传送门"):REGION_NAME[S.region]+"  ·  找到传送门，去下一夜"):((S.street&&S.street.name)||REGION_NAME[S.region]||districts[S.district])+(S.big?`  ·  ${NT.D.name}  ·  怪全出完就能跳过`:"  ·  登高拾取生命与能量"),W/2,H*.32+29);
      }else if (S.boss) { ctx.font = "16px 'Songti SC',serif"; ctx.fillStyle = S.bossKind === "weiyuan" ? "#f3e2a8" : "#c8b4ff"; ctx.fillText(S.bossKind === "weiyuan" ? (MODE === "weiyuan" ? "有存在、无灵的假源" : "伪源将至") : "长夜之影将至", W / 2, H * 0.32 + 28); }
      ctx.globalAlpha = 1;
    }
  }

  /* 画面的保险：哪一样东西画到一半出错，就跳过那一样，画笔还原，别的照常画。
     没有它的时候（2026-12-27 以前），一个特效出错，画笔就停在那儿没还原，后面每一帧越画越歪，整个屏幕花掉、血条也没了。
     lens：这一层的画笔从哪里开始（震屏、镜头上下移都算在里面），出错以后照它摆回去 */
  const pen = ctx; let lens = null, oopsN = 0;
  function oops(e) { if (oopsN++ < 5) (window.reportError || console.error)(e); } /* 照样报出来，不然以后查不到 */
  function part(fn) {
    try { fn(); } catch (e) {
      oops(e); const at = ctx; ctx = pen; for (let i = 0; i < 64; i++) { pen.restore(); if (at !== pen) at.restore(); } /* 多还原几次没关系；at：正在画像素小人的那张小画布，也一起还原 */
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.shadowBlur = 0; ctx.filter = "none"; ctx.setLineDash([]); ctx.save(); lens();
    }
  }
  function draw() {
    const sk = S.shake > 1 ? S.shake * shakeMul() : 0, sx = sk && rand(-sk, sk), sy = sk && rand(-sk, sk); /* 不到一个像素的晃动看不出来，只会让画面发虚 */
    lens = () => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (sk) ctx.translate(sx, sy); if (S.camY) ctx.translate(0, -Math.round(S.camY)); }; /* camY：往下挖的关卡，整个世界跟着镜头上下移 */
    ctx.save(); lens();
    const lit = S.big && LT.gather(W, H, S.cam, Math.round(S.camY || 0), GROUND);
    part(drawBG);
    if (lit) part(() => LT.shadows(ctx)); /* 墙上、地上的影子 */
    part(() => WY.drawUnder(ctx, S.cam, S.time)); // 伪源：连接花的丝、肉浪、分裂花
    if (S.big) part(() => FO.under(ctx, S.cam, W, S.time)); /* 地上的火、冰锥的影子、瞄准线、土包 */
    if (char.sealSkill) { p()._box = skinOf(char) === "box"; if (p()._box) part(() => boxBack(ctx, p(), S.cam, BOX_OPT)); } /* 「纸箱骑士」：大招的红叉和涂鸦，在怪后面 */
    if (p()._aur) part(() => auroraBack(ctx, p(), S.cam)); /* 「极光」大招的帘子：在怪后面 */
    if (p()._par) part(() => parBack(ctx, p(), S.cam, PAR_OPT)); /* 「拜年队」：金龙、春联、大鼓，在怪后面 */
    if (p()._fw) part(() => fwBack(ctx, p(), S.cam, RAM_OPT)); /* 「烟花」：钟、大烟花、喷泉，在怪后面 */
    if (p()._wick) part(() => wickBack(ctx, p(), S.cam, WICK_OPT)); /* 「灯芯」：大纸灯，在怪后面 */
    if (p()._bloom) part(() => bloomBack(ctx, p(), S.cam, BLOOM_OPT)); /* 「花开」：身后的大花，在怪后面 */
    if (char.analyze) { p()._thief = skinOf(char) === "thief"; if (p()._thief) part(() => thiefBack(ctx, p(), S.cam, THIEF_OPT)); } /* 「怪盗」：放复刻时的大礼帽，在怪后面 */
    if (char.tide) { p()._koi = skinOf(char) === "koi"; if (p()._koi) { part(() => koiPools(ctx, p(), S.cam, KOI_OPT)); part(() => koiBack(ctx, p(), S.cam, KOI_OPT)); } } /* 「锦鲤」：荷花池、归潮的大荷花，在怪后面 */
    if (char.bowSkill) { p()._star = skinOf(char) === "star"; if (p()._star) part(() => starBack(ctx, p(), S.cam, STAR_OPT)); } /* 「追星」：蓄力的大狼，在怪后面 */
    if (char.stone) { p()._lava = skinOf(char) === "lava"; if (p()._lava) part(() => lavaBack(ctx, p(), S.cam, LAVA_OPT)); } /* 「熔岩」：地上的裂缝，在怪后面 */
    if (char.lance) { p()._kite = skinOf(char) === "kite"; if (p()._kite) part(() => kiteBack(ctx, p(), S.cam, KITE_OPT)); } /* 「纸鸢」：城头、天上的风筝、飘着的燕子，在怪后面 */
    if (char.burrow) { p()._ft = skinOf(char) === "feitie"; if (p()._ft) part(() => feitieBack(ctx, p(), S.cam, FEITIE_OPT)); } /* 「飞帖」：先记下这一帧 */
    if (char.notch) { p()._voyage = skinOf(char) === "voyage"; if (p()._voyage) part(() => voyageBack(ctx, p(), S.cam, VOYAGE_OPT)); } /* 「远航」：大船、甲板、插着的桅杆，在怪后面 */
    if (char.joy) { p()._sled = skinOf(char) === "winter"; if (p()._sled) part(() => candyBack(ctx, p(), S.cam, CANDY_OPT)); } /* 「糖霜」：圣诞树，在怪后面 */
    if (char.purse) { p()._pd = skinOf(char) === "peddler"; if (p()._pd) part(() => pdBack(ctx, p(), S.cam, PD_OPT)); } /* 「货郎」：大招的学堂，在怪后面 */
    if (char.lean) { p()._yx = skinOf(char) === "yuanxiao"; if (p()._yx) part(() => yxBack(ctx, p(), S.cam, YX_OPT)); } /* 「元宵」：大招的灯山，在怪后面 */
    if (char.scribe) { p()._shadow = skinOf(char) === "shadow"; if (p()._shadow) part(() => shadowBack(ctx, p(), S.cam, SHADOW_OPT)); } /* 「皮影戏」：大招的白幕，在怪后面 */
    if (p()._ram) part(() => ramBack(ctx, p(), S.cam, RAM_OPT)); /* 「守岁」：城门、闪避的门，在怪后面 */
    if (p()._har) part(() => harvestBack(ctx, p(), S.cam, HAR_OPT)); /* 「丰年」：落日和后面那排麦子，在怪后面 */
    if (p()._deer && K && K.ram) part(() => deerBack(ctx, p(), S.cam, DEER_OPT)); /* 「鹿铃」的驯鹿：在怪后面，不挡人 */
    if (char.mend) { p()._lamb = skinOf(char) === "lamb"; if (p()._lamb) part(() => lambBack(ctx, p(), S.cam, LAMB_OPT)); } /* 「暖绒」的毛线球、织毯子的小羊：在怪后面 */
    if (S.big) part(() => DB.draw(ctx, S.cam, W));
    frameN++; crowd = seenN; seenN = 0;
    for (const f of S.foes) part(() => { drawFoe(f); const x = f.x - S.cam; if (x > -90 && x < W + 90 && !f.under) B.mark(ctx, f, x); }); /* mark：冰、火、毒、标记 */
    if (S.big) part(() => FO.over(ctx, S.cam, W, S.time));
    part(() => B.drawUnder(ctx, S.cam)); /* 天赋：阵法、灯光、陷阱、地上的火 */
    if (K && K.drawUnder) part(() => K.drawUnder(ctx, S.cam)); /* 水潭、风痕、凯里的手下 */
    if (p()._koi) part(() => koiWater(ctx, p(), S.cam, KOI_OPT)); /* 「锦鲤」：浪、鱼群、水弹 */
    part(drawPlayer);
    if (lit) part(() => LT.paint(ctx)); /* 灯光盖上去：后面画的都是特效、数字，自己就是亮的 */
    if (K && K.drawOver) part(() => K.drawOver(ctx, S.cam)); /* 水弹、盾墙、恒定 */
    part(() => B.drawOver(ctx, S.cam)); /* 天赋：环刃、飞刀、雷、流星、月灵 */
    if (S.big) part(() => SK.drawOver(ctx, S.cam, W, S.time)); /* 守夜石像、大弩箭、钟声、提示字 */
    if (LV && LV.drawFront) part(() => LV.drawFront(ctx, env())); /* 剧情关卡：落石、士兵、挡在人前面的石料 */
    if (lost()) part(() => LOST.drawFront(ctx, LCX())); /* 遗落王城：水、瀑布、没找到的密室 */
    part(drawFX);
    part(drawAim);
    if (S.plats && S.plats.tiles && S.lit) part(drawDark); /* 主题地宫：看不见的地方是黑的 */
    ctx.restore();
    lens = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0); lens(); /* 从这里开始贴着屏幕画 */
    if (LV && LV.drawOver) part(() => LV.drawOver(ctx, env())); /* 剧情关卡：夜色、火把光 */
    part(() => WY.drawOver(ctx, S.cam, S.time, W, H)); // 伪源的长夜
    if (S.flash > 0) { ctx.fillStyle = `rgba(220,240,255,${S.flash})`; ctx.fillRect(0, 0, W, H); }
    if (S.slow > 0) { ctx.fillStyle = "rgba(120,200,255,0.06)"; ctx.fillRect(0, 0, W, H); }
    part(drawHUD);
  }

  let speed = 1; /* 动作速度（站长权限） */
  function loop(t) {
    raf = requestAnimationFrame(loop);
    let dt = Math.min(0.05, (t - last) / 1000 || 0) * speed; /* 站长慢放 */
    if (!paused && S.big && !S.choosing) ecoTick(t - last);
    if (!paused && S.nt && !S.choosing) S.rT = (S.rT || 0) + Math.min(0.25, (t - last) / 1000 || 0) * speed; /* 真实过了多久：night.js 的倒计时用 */
    last = t;
    if (!paused) {
      /* 顿帧、慢动作只留在竞技场（2026-12-26 站长要的）：这边怪一多，几乎每一帧都有打中的，会一直停着（后几夜只剩六成速度）。
         打中、挨打、完美闪避、放大招、打死首领都不停不慢，只有倒下、通关那一下还慢放 */
      if (!S.over) S.stop = S.slow = 0;
      if (S.stop > 0) { S.stop -= dt; dt = 0; }
      if (S.slow > 0) { S.slow -= dt; dt *= 0.3; }
      S.heat = Math.max(0, (S.heat || 0) * (1 - Math.min(1, dt * 2.5))); /* 这一会儿打中得有多密，见 hitFoe 里的 S.shake */
      if (S.aiming) dt *= 0.08; // 瞄大招时世界几乎静止
      S.flash = Math.max(0, S.flash - dt * 2);
      S.shake = Math.max(0, S.shake - (dt || 0.016) * 30);
      if (dt > 0 && !S.choosing) try { update(dt); spikeCheck(dt); } catch (e) { oops(e); } /* 算错了也接着画，至少还能暂停、退出、拿到源晶 */
    }
    draw();
  }

  // ---------------- 输入 ----------------
  // 键位：玩家可以在竞技场的设置里改（keybinds.js）
  const atkHold = holdAttack(() => doAttack(), (d) => { input.heavyHeld = d; if (d) doHeavy(); else { if (K && K.heavyUp) K.heavyUp(); hoverFire(); } }); /* heavyUp：高尔德松手还一矛 */ // 塞连斯：按住一直砍
  function press(action, down) {
    if (!S || paused) return;
    if (action === "left" || action === "right") { input[action] = down; if (down) { input.stepDir = action === "left" ? -1 : 1; input.stepT = 0.12; } return; } // 点一下方向也会走一小步
    if (action === "walk") { input.walk = down; return; } // 摇杆推的力度：0.35～1
    if (action === "aim") {
      input.ax = down[0]; input.ay = down[1];
      if (Math.hypot(down[0], down[1]) >= 0.3) { input.lx = down[0]; input.ly = down[1]; input.lt = performance.now(); } // 记住最近推过的方向
      return;
    }
    if (action === "attack") { atkHold(down); return; } // 点一下普攻，按住重击
    if (action === "skillaim") { S.aimVec = down; S.aimVecUsed = !!(down && Math.hypot(down[0], down[1]) >= 0.3); return; }  // 拖动大招键瞄准
    if (action === "atkaim") { input.atkAim = down; return; }
    if (action === "tideaim") { if (K && K.aim) K.aim(down); return; } /* 潮琳：长按攻击键拖动选水潭落点 */
    if (action === "tidecast") { if (K && K.castAim) K.castAim(); return; }
    if (action === "hoveraim") { input.hAim = down; return; }
    if (action === "atkdir") { input.meleeAim = down; return; } // 乐尼空中蓄力：按住攻击键拖的方向 // 西蒙：拖攻击键自己瞄
    if (action === "atkhold") { S.atkHold = down; return; }
    if (action === "dodgedir") { input.dodgeDir = down; input.dodgeT = performance.now(); return; } // 拖动闪避键选方向
    if (action === "skill" && !down) { releaseSkill(); return; }
    if (action === "jump") {
      input.up = down;
      // 键盘：刚按过跳，也记成“往上”，这样跳完马上闪会往上冲
      if (down && Math.hypot(input.ax, input.ay) < 0.3) { input.lx = (input.right ? 1 : 0) - (input.left ? 1 : 0); input.ly = -1; input.lt = performance.now(); }
    }
    if (action === "down") { input.down = down; if (down && castle() && S.p && !S.p.climb && S.p.ground) { const P = S.p, L = ((S.plats && S.plats.structs) || []).find((l) => l.kind === "ladder" && Math.abs(P.x - (l.x + l.w / 2)) < 70 && Math.abs(P.y - (GROUND - l.top)) < 4); if (L) { grabLadder(L); P.x = L.x + L.w / 2; P.y += 6; } } } /* 站在梯子顶上按下：顺着梯子往下爬 */
    if (action === "heavy") input.heavyHeld = down;
    if (action === "heavy" && !down) { if (K && K.heavyUp) K.heavyUp(); hoverFire(); return; }
    if (!down) return;
    if (action === "down") { const P = p(); if (P.ground && P.y < GROUND - 1) { if(!LV && S.plats.some(pl=>(pl.kind==="wall"||pl.solid) && Math.abs(P.y-GROUND+pl.h)<2 && P.x>=pl.x-6 && P.x<=pl.x+pl.w+6))return; /* 遗落王城的实心地板也穿不下去 */ P.dropT = 0.25; P.dropH = GROUND - P.y; P.ground = false; } else if (!P.ground && !P.swim) doPlunge(); return; }
    ({ attack: doAttack, heavy: doHeavy, skill: doSkill, jump: doJump, dodge: doDodge })[action]?.();
  }
  const onKey = (down) => (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.code === "KeyM" && S && S.fog) { if (down && !e.repeat) S.bigMap = !S.bigMap; return; } /* M：整张地图 */
    const a = keyAction(e.code); if (!a && S && S.nt && !paused && !S.choosing && (e.code === "KeyF" || e.code === "KeyG")) { if (down && !e.repeat) { if (e.code === "KeyF") NT.fast(); else NT.skip(); } return; } /* F 加速、G 跳过（玩家自己把 F、G 设成别的动作时让给他的） */
    if (!a || a === "pause") return; // 暂停键由外面的页面处理
    e.preventDefault();
    if (down && e.repeat && a !== "left" && a !== "right") return;
    press(a, down);
  };
  const kd = onKey(true), ku = onKey(false);
  const tapMap = (e) => { /* 点右上角小地图：打开 / 关掉整张地图 */
    if (!S || !S.fog || !S.mmRect) return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, m = S.mmRect;
    if (S.bigMap || (x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h)) { S.bigMap = !S.bigMap; e.stopPropagation(); }
  };
  const ro = new ResizeObserver(() => resize());

  window.__mizpahStory = () => S; // 测试用：看一眼当前状态
  return {
    skillPct: () => (S && S.p ? Math.min(100, S.p.en) : 0), // 电脑按键说明里显示大招好没好
    start() {
      resize(); reset();
      input.left = input.right = false;
      if (!running) {
        running = true;
        window.addEventListener("keydown", kd); window.addEventListener("keyup", ku); window.addEventListener("pointerdown", tapMap, true);
        ro.observe(canvas);
        last = performance.now(); raf = requestAnimationFrame(loop);
      }
    },
    press,
    setPaused(v) { paused = v; input.left = input.right = false; if (v && K && K.aim) K.aim(null); /* 暂停时松手收不到：潮琳正在选的落点先取消，不然虚线圈一直留在地上 */ },
    setSpeed(k) { speed = k; },
    /* 配乐看一眼：现在多激烈（night-music.js 每 0.12 秒问一次，只看不改）。near 身边的怪有多少分量；boss 首领还剩几成血；calm 打光了、正在过夜 */
    mood() {
      if (!S || LV) return null; const P = p(), N = S.nt; let near = 0, boss = null; for (const f of S.foes) { if (f.st === "dead" || f.sleep) continue; if (f.type === "boss" || f.kind === "weiyuan") boss = Math.max(boss ?? 0, clamp(f.hp / f.maxHp, 0, 1)); else if (Math.abs(f.x - P.x) < 760 && Math.abs(f.y - P.y) < 520) near += f.elite ? 2.5 : 1; }
      return { near, boss, weak: P.hp > 0 && P.hp < P.max * 0.35, night: S.night, calm: !!N && !!(N.done || (N.all && !N.alive && !N.boss)), over: !!S.over, won: !!S.won, paused, choosing: !!S.choosing };
    },
    gems: () => (S ? S.crystals - S.banked : 0), total: () => (S ? S.crystals : 0), dawn: () => (S ? S.dawn : 0), /* 这一局的源晶：还没存的、一共的；一共几个曙光（run-gems.js） */
    /* 任务要数的：这一局到现在一共多少（quests.js 的 DAY / ALL）。只算玩家玩的老街区；带着天赋接着打的，一直往上加 */
    tally: () => (S && S.big ? { kill: NT.kills, night: Math.max(0, S.night - (S.won ? 0 : 1)), talent: S.picks.length - S.tl.base, elite: NT.elites, boss: NT.bosses, streak: NT.streakBest, combo: S.best, ult: S.tl.ult, dodge: S.tl.dodge, prop: S.tl.prop, win: S.tl.win, hard: S.tl.hard, abyss: S.tl.abyss } : null),
    tell: (a, b) => !!(S && S.big && NT.tell(a, b)),
    info: () => (S && S.big && !S.won ? { ...NT.info(), over: S.over } : null), /* 这一局到哪了：暂停菜单、离开前的警告 */
    fast: () => NT.fast(), skip: () => NT.skip(), goOn,
    paidHelp: () => !!(S && S.paidHelp), awaitRevive: () => !!(S && S.awaitRevive),
    get paused() { return paused; },
    picks() { /* 暂停菜单：这一局拿到的天赋 */
      const out = new Map(); for (const id of (S && S.picks) || []) { const b = TAL[id]; if (!b) continue; const q = out.get(id); if (q) q.n++; else out.set(id, { ...cardOf(b), n: 1 }); }
      return [...out.values()];
    },
    destroy() {
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("pointerdown", tapMap, true);
      ro.disconnect();
    }
  };
}
