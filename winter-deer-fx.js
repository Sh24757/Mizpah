/* 冬天的皮肤「鹿铃」（藤希，2026-12-29）：驯鹿跟在哪、什么时候跑到前面，手里那根绳子，还有整套特效。只管画，不改判定。衣服在 winter-deer.js，鹿的样子在 winter-reindeer.js。
   站长：「我觉得还是牵着不错」。所以鹿不是坐骑：
     平时跟在她身后，她牵着笼头上的绳子；掉头它也掉头，跳起来它跟着跳，停下来它东张西望。
     风势满了（原来脚下踩云），鹿冲到前面拉着她滑，她脚下是一对雪板。
     闪避、追云（重击）：她扶着鹿的项圈，一起跳过去、一起冲过去；追云是鹿低头用角顶着人跑。
     乘风（大招）：鹿抬起前腿，角亮起来，一群光鹿从身后跑过；地上的风痕换成一条踩满蹄印的雪路。
   2027-01-02 升成限定（站长：「我想把那个货郎和皮影戏变成限定的，还有糖霜和鹿铃」），共用的账在 limited.js（a.L），新加的画法在 winter-deer-forms.js。鹿还是牵着的，不骑：
     形态：追云换成小白熊（收招以后再留 2 秒），鹿的角结成冰角；乘风换成鹿神，鹿变成白鹿，脚下是一道极光。
     小动作：喂胡萝卜、跺脚哈气搓手、团个雪球让鹿用鼻子顶着、抱着鹿脖子蹭脸。
     两套走路轮着来：踩着雪一脚高一脚低，手杖当登山杖；坐雪橇，鹿在前头拉，她吹着骨笛，推到底就抓紧缰绳飞跑。身边有人、风势满了只用第一套。
     跳：单独的一套，鹿一步跨到前头，拉着雪橇飞上天；第二跳踩碎一颗大星星，再蹿高一截，后面拖一道极光。旧的跳跃、空翻、踩出来的蹄印都不要。
     残血：发箍上的小鹿角断了一只，围巾撕了口子；再少，袄子也破了，鹿头上缠着绷带，耳朵耷拉，红鼻子一闪一闪。补回来，断角扎上红布条，破口缝上格子布，鹿角上扎朵蝴蝶结。
     首领来了：她套上一棵小松树装树，树尖上还站着一只不知情的小鸟；鹿把头扎进雪堆，屁股直抖。打光了：她靠着趴下的鹿吹笛子，天上飘起极光，小兔子、小狐狸过来听。
     红鼻子一直照着路，大招好了更亮（deerLight）。
   接法：怪和对手画之前叫 deerBack（鹿在他们后面，不挡人），她画之前叫 deerUnder，画完叫 deerOver；deerPose 给 rig.js 摆姿势，绳子由 winter-deer.js 的 hold 叫 leadRope。
   都是看她的状态自己认出来的，录像、联机也就自动有；只有「打中」要在打中的地方叫一声 deerHit。东西记在 o.deer 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   R = { floor(x, y) 那里往下最近的地面, tow() 风势满着, ram() 追云正往哪冲（0 = 没在冲）, big() 乘风还剩几秒, wide() 场地多宽, st() = { near 最近的对手多远, boss 首领 { x }, won 赢了 / 打光了 } } */
import { sfx } from "./sfx.js?v=1798874450";
import { drawDeer, jingle, aura, FURS } from "./winter-reindeer.js?v=1798874450";
import { newLife, life, runActs, swirl, startle } from "./limited.js?v=1798874450";
import { aurora, critter, drift, starPad, heart, note as tune, NOSE, warmDeer } from "./winter-deer-forms.js?v=1798874450";
import { snowball } from "./winter-candy.js?v=1798874450";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), ex = (dt, t) => 1 - Math.exp(-dt / t), rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); }, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const S = 0.86, FAR = 74, SNOW = "#ffffff", ICE = "#cfe4f7"; /* S 鹿多大；FAR 平时离她多远 */
const dots = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of L) if (r > 0.25) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); };

/* ---------- 鹿跟着走 ---------- */
const fresh = (o) => ({ an: o.anim, x: o.x, y: o.y, vx: 0, st: o.st, ult: o.ultAt, jumps: o.jumps | 0, ground: o.ground, n: 0, side: -(o.face || 1), go: 0, h: 0, fx: [], prints: [], step: 0, rear: 0, L: newLife(o), key: "", act: null, at: o.anim + 1.1, sl: 0, tilt: 0, star: 0, rib: [], carrot: 1, ball: null, front: -1, song: 0, sing: 0, nose: null, s: NO,
  d: { x: o.x - (o.face || 1) * FAR, y: o.y, vx: 0, vy: 0, f: o.face || 1, tu: o.face || 1, ph: 0, v: 0, air: 0, up: 0, low: 0, rear: 0, lit: 0, nod: 0, kind: 0, lie: 0, dig: 0, hurt: 0, healed: 0, chew: 0 } });
const NO = { near: 9999, boss: null, won: false };
/* 小动作。手在哪写在 holds.js；鹿站到哪边、离多远在 SPOT */
const ACTS = { feed: { T: 3.8 }, warm: { T: 2.7 }, toss: { T: 4 }, nuzzle: { T: 3.2, happy: true }, won: {} }, ORDER = ["feed", "warm", "toss", "nuzzle"], SPOT = { feed: 71, toss: 74, nuzzle: 60 };
function tick(o, R) {
  let a = o.deer; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.deer = fresh(o); wreathPic(); herdPics(); warmDeer(); } /* 第一次、录像拖了进度条：从头记。大招那群鹿、花环先画好存着，用到的时候不顿一下 */
  (o.rig || (o.rig = {})).dr = a; /* holds.js 从这里看 */ const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a;
  const s = a.s = R.st ? R.st() : NO, L = a.L, face = o.face || 1, off = o.st === "ko" || o.st === "dead" || o.hp <= 0, ev = life(L, o, s, dt, { form: o.st === "chase" ? 1 : 0, keep: 2, big: R.big() > 0, roam: !R.tow() }), act = acts(o, a, R, dt, off), A = act && !act.end ? act.id : "";
  const d = a.d, mx = o.x - a.x, my = o.y - a.y, jump = Math.hypot(mx, my) > 150, ix = jump ? 0 : mx / dt, iy = jump ? 0 : my / dt; a.x = o.x; a.y = o.y; a.vx += (ix - a.vx) * ex(dt, 0.045);
  for (const q of a.fx) q.t += dt; for (const q of a.prints) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T); a.prints = a.prints.filter((q) => q.t < 0.9); if (a.prints.length > 40) a.prints.splice(0, a.prints.length - 40);
  const run = abs(a.vx), dir = sign(a.vx) || o.face || 1, ram = R.ram(), leap = o.st === "dodge", hit = o.st === "attack", down = o.st === "hurt" || o.st === "stun" || o.st === "ko" || o.st === "dead" || o.hp <= 0, sky = o.st === "jump" && o.ground === false && !down, sit = L.led > 0.5 && !sky, tow = !ram && !leap && !hit && !down && !sky && R.tow() && run > 80; if (sky && o.rig.ride) o.rig.ride = null; /* 跳起来坐雪橇，脚下的雪板先收起来 */
  /* 站哪边：往一边走了一小会儿才换到另一边，左右乱晃时鹿不跟着来回跑；出招时要是它正好在前面，让到身后去 */
  if (run > 60 && !hit) { a.go = (a.go * dir > 0 ? a.go : 0) + dir * dt; if (abs(a.go) > 0.16) a.side = -dir; } else if (run < 20) a.go = 0; if (hit && (d.x - o.x) * (o.face || 1) > 8) a.side = -(o.face || 1);
  const W = R.wide(); if (o.x + a.side * FAR < 24) a.side = 1; else if (o.x + a.side * FAR > W - 24) a.side = -1; /* 场地边上：别站到外面去 */
  let tx, near = FAR; const flat = (x) => abs(R.floor(x, o.y) - o.y) < 26, room = (m) => [FAR, 60, 46, 32].find((k) => flat(o.x + m * k) && flat(o.x + m * (k + 15))) || 16; /* 那一边能站多远：前蹄后蹄都得踩在地上 */
  if (o.ground && run < 40 && !hit && !ram && !leap && room(a.side) < 46 && room(-a.side) > room(a.side) + 10) a.side = -a.side; /* 她站在台子边上：鹿换到有地方的那一边 */ if (SPOT[A]) a.side = face; else if (A === "won") a.side = -face;
  if (ram) tx = o.x - ram * 34; else if (leap) tx = o.x - dir * 7; else if (sky || sit) tx = o.x + face * (sky ? 86 : 84); else if (tow) tx = o.x + dir * 76; else if (A && (SPOT[A] || A === "won")) tx = o.x + a.side * (near = SPOT[A] || 50); else { if (o.ground) near = room(a.side); tx = o.x + a.side * near; } /* 台子窄，就挨近一点，不悬在边上 */
  tx = clamp(tx, 8, W - 8); const px = d.x, py = d.y; if (abs(d.x - o.x) > 260 || abs(d.y - o.y) > 300 || jump) { d.x = o.x + a.side * near; d.y = o.y; d.vx = d.vy = 0; add(a, "puff", 0.4, { x: d.x, y: d.y }); }
  else if (sky || sit) { d.x += ix * dt + (tx - d.x) * ex(dt, sky ? 0.055 : 0.11); d.vx = (d.x - px) / dt; } /* 一步跨到前头，拉着雪橇跑 */
  else if (ram || leap) { d.x += ix * dt + (tx - d.x) * ex(dt, ram ? 0.035 : 0.05); d.vx = ix; }
  else if (tow) { d.x += ix * dt * 0.97 + (tx - d.x) * ex(dt, 0.15); d.vx = (d.x - px) / dt; }
  else { d.vx += (clamp(a.vx * 0.92 + (tx - d.x) * 6.4, -620, 620) - d.vx) * ex(dt, 0.07); if (abs(tx - d.x) < 3 && run < 20) d.vx *= 1 - ex(dt, 0.04); d.x += d.vx * dt; const off = d.x - o.x; if (abs(off) > 96) d.x = o.x + sign(off) * 96; } /* 绳子就这么长 */
  /* 高低：她在地上，它就踩着自己脚下的地；她在空中，它晚一点点跟着跳起来 */
  const fl = o.ground ? R.floor(d.x, o.y) : R.floor(d.x, d.y - 4), base = o.ground && abs(fl - o.y) > 40 ? o.y : fl; let fly = false;
  const nose = sky ? clamp((o.vy || 0) / 600, -0.58, 0.46) : sit ? (0.03 * sin(L.step * 1.1) - 0.05) * L.mv : 0; a.tilt += (nose - a.tilt) * ex(dt, sky ? 0.06 : 0.09); /* 橇头翘多高 */
  if (sky) { d.y += iy * dt + (o.y - 9 + 84 * sin(a.tilt) - d.y) * ex(dt, 0.05); fly = true; d.vyF = 0; } else if (leap || ram) { d.y += (o.y - d.y) * ex(dt, 0.04); fly = leap; } else if (!o.ground) { d.y += (min(o.y, fl) - d.y) * ex(dt, 0.085); fly = d.y < fl - 5; } else if (d.y < base - 1.5) { d.vyF = (d.vyF || 0) + 1700 * dt; d.y = min(base, d.y + d.vyF * dt); fly = d.y < base - 5; } else { d.y += (base - d.y) * ex(dt, 0.04); d.vyF = 0; } if (!o.ground) d.vyF = max(0, (d.y - py) / dt);
  const vy = (d.y - py) / dt; d.vy += (vy - d.vy) * ex(dt, 0.05);
  /* 朝哪、步子、姿势 */
  const sp = abs(d.vx), want = ram || (sky || sit ? face : leap ? dir : run > 60 || tow || abs(d.x - o.x) > 90 ? (sp > 45 ? sign(d.vx) : d.f) : sign(o.x - d.x) || 1); d.f = want; /* 她站住了：鹿脸朝着她，退着走回原位 */ d.tu += (d.f - d.tu) * ex(dt, 0.05); const v = sky ? 1.1 : clamp(sp / 330, 0, 1.3); d.v += (v - d.v) * ex(dt, 0.07); d.ph = (d.ph + (d.vx * d.f < 0 ? -1 : 1) * (sky ? TAU * 3.3 * dt : min(TAU * 4.6 * dt, sp * dt * lerp(0.125, 0.074, clamp((d.v - 0.45) / 0.4, 0, 1)))) + TAU) % TAU;
  d.air += ((sky ? 0.34 : fly ? 1 : 0) - d.air) * ex(dt, 0.05); d.up += (clamp(-d.vy / 420, -1, 1) - d.up) * ex(dt, 0.07); d.low += ((ram ? 1 : 0) - d.low) * ex(dt, ram ? 0.035 : 0.1); a.rear = max(0, a.rear - dt); d.rear += ((a.rear > 0.12 ? 1 : 0) - d.rear) * ex(dt, a.rear > 0.12 ? 0.07 : 0.1); const big = R.big() > 0, to = (n, v, t) => { d[n] += (v - d[n]) * ex(dt, t); if (abs(d[n] - v) < 0.004) d[n] = v; }; d.lit += ((big || a.star > 0.3 ? 1 : o.en >= 100 && !down ? 0.55 : 0) - d.lit) * ex(dt, 0.12);
  d.kind = L.big > 0.5 ? 2 : L.form === 1 && !off ? 1 : 0; to("lie", A === "won" && abs(d.x - tx) < 14 ? 1 : 0, 0.14); to("dig", L.hide > 0.5 && o.st === "idle" && sp < 40 && L.jolt < 0.4 ? 1 : 0, 0.1); to("hurt", L.cut[1].v === 1 && !off ? 1 : 0, 0.1); to("healed", L.cut[1].v === 2 && !off ? 1 : 0, 0.1); to("chew", A === "feed" && act.t > 1 && act.t < 3.2 ? 1 : 0, 0.05);
  d.nod += ((down ? 1.5 : A === "feed" ? (act.t > 0.9 && act.t < 3.2 ? 0.35 + 0.35 * sin(a.an * 11) : 0) : A === "nuzzle" ? -0.9 + 0.5 * sin(a.an * 5) : A === "toss" ? (act.t > 1.3 ? -1.5 : -0.5) : A === "won" ? 0.3 * sin(a.an * 1.4) : d.hurt > 0.5 && sp < 40 ? 0.9 : hit ? 0.7 * sin(a.an * 20) : sp < 40 ? 0.9 * sin(a.an * 0.62) * sin(a.an * 0.23 + 1) : 0) - d.nod) * ex(dt, 0.12); a.h += ((tow || ram || leap || sky || sit ? 1 : 0) - a.h) * ex(dt, 0.09); a.tow = tow; a.ram = ram; a.leap = leap; a.big = big; a.sky = sky; a.sit = sit; a.hop = leap && o.ground ? 15 * sin(PI * clamp((o.t || 0) / 0.3, 0, 1)) : 0; note(o, a, R, dir, ev, dt); a.st = o.st;
  /* 蹄印：拉着她跑、一起闪、一起冲的时候，踩过的地方亮一下 */
  a.step += Math.hypot(d.x - px, d.y - py); if ((tow || ram || leap || big || sky) && a.step > (sky ? 46 : 23) && !jump) { a.step = 0; const s = a.n++; a.prints.push({ t: 0, x: d.x - d.f * (4 + 14 * (s % 2)), y: d.y + (fly ? 1 + 3 * (s % 2) : 0), f: d.f, r: fly ? clamp(Math.atan2(d.vy, abs(d.vx) || 1), -1, 1) : 0, fly, s: s % 9 }); }
  const rg = o.rig && o.rig.ride; if (rg) { rg.lead = clamp((d.x - o.x) * (o.face || 1) / 40, -1, 1); rg.god = L.big; } a.front += (clamp((d.x - o.x) * face / 40, -1, 1) - a.front) * ex(dt, 0.06); /* 鹿在她前面还是后面：牵绳子的手跟着换边 */ /* 告诉 holds.js：鹿在前面还是后面，手往哪伸 */
  return a;
}
/* 她这一帧起了什么变化：该添什么特效、响什么 */
function note(o, a, R, dir, ev, dt) {
  const L = a.L, cry = (k) => (o.fx && o.fx.parts ? sfx.from(o) : sfx).deer(k), f = o.face || 1, gy = R.floor(o.x, o.y);
  if (ev.cut != null) { add(a, "bits", 0.7, { x: o.x, y: o.y, f }); cry("snap"); } if (ev.mend != null) { add(a, "mend", 0.8, { x: o.x, y: o.y, f }); cry("sew"); } if (ev.lord) cry("rustle");
  if (ev.form != null) { add(a, "wrap", 0.46, { x: o.x, y: o.y, f, on: ev.form }); cry(ev.form ? "bear" : "flap"); } if (ev.big) { add(a, "bloom", 0.7, { x: o.x, y: o.y, f, on: ev.big > 0 }); if (ev.big < 0) cry("flap"); }
  /* 雪橇飞上天：第一跳扬一蓬雪，第二跳踩碎一颗星星 */
  if (ev.pull) { if (ev.first) o.rig.sp = null; if (ev.pull > 0.9) { a.star = 1; add(a, "pad", 0.5, { x: o.x + f * 26, y: o.y + 8 }); } else add(a, "puff", 0.4, { x: o.x, y: o.y, low: 1 }); } a.star = max(0, a.star - dt / 0.6); if (ev.land && L.touch > 0.9) { add(a, "puff", 0.4, { x: o.x, y: o.y, low: 1 }); a.side = f; const h = o.rig.sp; if (h) h.arm = 0.35; if (!o.bot) cry("land"); }
  const sl = a.sky || a.sit ? 1 : 0, was = a.sl; a.sl = clamp(a.sl + (sl ? dt / 0.1 : -dt / 0.16), 0, 1); if (!sl && was >= 1 && o.ground) add(a, "puff", 0.4, { x: o.x, y: o.y, low: 1 });
  for (const q of a.rib) q.t += dt; a.rib = a.rib.filter((q) => q.t < 0.55); if (a.sky && a.star > 0 || (a.big && a.tow) || (a.sky && a.big)) { a.rib.push({ x: o.x - f * 34, y: o.y - 12, t: 0 }); if (a.rib.length > 40) a.rib.shift(); }
  if (ev.led) { add(a, "puff", 0.4, { x: o.x, y: o.y, low: 1 }); if (ev.led > 0) cry("bells"); }
  /* 踩着雪走：一步一个坑；坐雪橇一路溅雪；熊一步一个墩子 */
  if (L.mv > 0.5 && o.ground && !a.tow && Math.floor(L.step / PI) !== Math.floor((L.step - lerp(8, 13, L.run) * dt) / PI)) { const bear = L.form === 1; add(a, "foot", bear ? 1.1 : 0.9, { x: o.x + f * (a.sit ? -30 : 6), y: gy, f, big: bear ? 1.7 : a.sit ? 0.8 : 1, sled: a.sit }); if (!o.bot) cry(bear ? "stomp" : a.sit ? "slide" : "crunch"); }
  if (L.hide > 0.9 && L.mv > 0.4 && !o.bot && Math.floor(L.step * 1.6 / PI) !== Math.floor((L.step * 1.6 - 10 * dt) / PI)) cry("rustle");
  /* 换了拿法：手从现在的地方接着走 */
  const key = L.hide > 0.5 ? "t" : a.sit ? (L.run > 0.5 ? "r" : "w") : L.form ? "b" : a.act && !a.act.end && o.st === "idle" ? a.act.id : ""; if (key !== a.key) { a.key = key; if (o.st === "run" || o.st === "idle") o.rig.hs = null; }
  const say = (k) => (o.fx && o.fx.parts ? sfx.from(o) : sfx).deer(k), d = a.d, j = o.jumps | 0;
  if (o.st !== a.st) { if (o.st === "dodge") { add(a, "whirl", 0.4, { x: o.x, y: o.y, f: dir }); say("leap"); } else if (o.st === "chase") { add(a, "whirl", 0.5, { x: o.x - 20 * dir, y: o.y, f: dir, big: 1 }); say("ram"); } }
  if (o.ultAt !== a.ult) { const nu = o.ultAt != null && (a.ult == null || abs(o.ultAt - a.ult) > 0.25) && o.anim - o.ultAt < 0.3; a.ult = o.ultAt; if (nu) { a.rear = 0.62; a.fx = a.fx.filter((q) => q.k !== "herd"); add(a, "herd", 1.7, { x: o.x, y: o.y, f: o.face || 1 }); add(a, "whirl", 0.62, { x: o.x, y: o.y, f: o.face || 1, big: 1.5 }); } } /* 大招的声音在 sfx.skill 里 */
  a.jumps = j; a.ground = o.ground;
  if (a.tow && !a.was) { add(a, "puff", 0.4, { x: o.x, y: o.y, low: 1 }); say("bells"); } a.was = a.tow || (a.was && !R.tow() ? false : a.was); /* 风势满了，鹿跑到前面去：一串铃 */
  a.clop = (a.clop || 0) + abs(d.vx) * 0.016; if (a.clop > (d.v > 0.6 ? 62 : 44)) { a.clop = 0; if (!o.bot && d.air < 0.3) say(d.v > 0.6 ? "clop2" : "clop"); } /* 蹄子声，很轻 */
}
const add = (a, k, T, q) => a.fx.push({ k, T, t: 0, s: a.n++ % 9, ...q });
/* 站着的小动作、打光了坐下来吹笛子 */
function acts(o, a, R, dt, off) {
  const L = a.L, f = o.face || 1, ok = o.st === "idle" && o.ground !== false && !off && L.quiet > 0.6, calm = ok && !L.lord && !L.form && L.big < 0.1 && L.led < 0.1 && !R.tow() && a.sl < 0.1, c = runActs(a, o, dt, { ACTS, ORDER, calm: calm || (ok && !!a.s.won && L.big < 0.1), won: !!a.s.won }), cry = (k) => (o.fx && o.fx.parts ? sfx.from(o) : sfx).deer(k), t = c ? c.t : 0;
  a.carrot = c && c.id === "feed" ? 1 - 0.34 * (seg(t, 1.25, 1.32) + seg(t, 1.9, 1.97) + seg(t, 2.55, 2.62)) : 0;
  if (c && c.id === "feed") { for (const x of [1.25, 1.9, 2.55]) if (c.at(x)) { cry("munch"); add(a, "crumbs", 0.5, { x: o.x + f * 27, y: o.y - 46, f }); } if (c.at(2.9)) { add(a, "love", 1, { x: o.x + f * 34, y: o.y - 78 }); cry("snort"); } }
  if (c && c.id === "nuzzle") { if (c.at(0.9) || c.at(1.8)) { add(a, "love", 1, { x: o.x + f * (10 + 16 * (a.n % 2)), y: o.y - 92 }); } if (c.at(0.8)) cry("snort"); }
  if (c && c.id === "warm") for (const x of [0.4, 0.75, 1.1, 1.45, 1.8, 2.15]) if (c.at(x)) { cry("crunch"); if (x > 1) add(a, "breath", 0.8, { x: o.x + f * 16, y: o.y - 60, f }); }
  /* 雪球：团好了往上一抛，鹿拿鼻子接住顶着，最后一甩头抖掉 */
  if (c && c.id === "toss") { if (c.at(0.5) || c.at(0.85)) cry("crunch"); if (c.at(1.3)) cry("toss"); if (c.at(1.85)) cry("boop"); if (c.at(3.35)) { add(a, "puff", 0.4, { x: o.x + f * 32, y: o.y - 62 }); cry("crunch"); } a.ball = t > 0.35 && t < 3.35 && !c.end ? { r: 7 * seg(t, 0.35, 1), fly: seg(t, 1.3, 1.85), on: t >= 1.85 } : null; } else a.ball = null;
  const won = !!c && c.id === "won" && !c.end; if (c && c.id === "won" && c.fresh) cry("song"); a.song = won ? a.song + dt : 0; a.sing = clamp(a.sing + (won ? dt / 1.6 : -dt / 0.5), 0, 1); if (won && a.song > 5.6) { a.song = 0.8; cry("song"); } return c;
}

/* 一个蹄印：两瓣，后面两个小点 */
function hoof(g, x, y, f, r, s, flat) { g.save(); g.translate(x, y); g.rotate(r * f); g.scale(f * s, s * (flat ? 0.42 : 1)); g.beginPath(); for (const m of [-1, 1]) { g.moveTo(-3.6, m * 0.9); g.quadraticCurveTo(-4.4, m * 5, 0.6, m * 4.8); g.quadraticCurveTo(5.4, m * 4, 6, m * 0.7); g.closePath(); g.moveTo(-5.2, m * 2.8); g.arc(-6.4, m * 2.8, 1.3, 0, TAU); } g.fill(); g.restore(); }
function printFx(g, q, cam) { const k = q.t / 0.9, e = 1 - k, x = q.x - cam; aura(g, "#ffd27a", x, q.y - (q.fly ? 0 : 1), 13 * (0.7 + 0.5 * out(min(1, k * 4))), e * 0.75); const A = g.globalAlpha; g.globalAlpha = A * min(1, e * 1.6); g.fillStyle = "#fff4d2"; hoof(g, x, q.y, q.f, q.r, q.fly ? 1.05 : 1, !q.fly); g.globalAlpha = A; }

/* ---------- 松枝鞭子、松枝花环（strikes.js 叫）：普攻甩出去的是一串松枝，挂着红果和铃铛；第三下连着手杖转成一个花环 ---------- */
/* W 从杖头往外的一串点，a 多浓，t 时间 */
export function garland(g, W, a, t) {
  const n = W.length - 1, K = [[], []], B = []; g.save(); g.globalAlpha *= clamp(a, 0, 1); g.lineCap = g.lineJoin = "round"; for (const [c, w] of [["#173a29", 7.4], ["#2a5e42", 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...W[0]); for (let i = 1; i < n; i++) g.quadraticCurveTo(...W[i], (W[i][0] + W[i + 1][0]) / 2, (W[i][1] + W[i + 1][1]) / 2); g.lineTo(...W[n]); g.stroke(); }
  for (let i = 1; i <= n; i++) { const p = W[i], q = W[i - 1], d = Math.atan2(p[1] - q[1], p[0] - q[0]); for (let j = 0; j < 3; j++) { const u = j / 3, x = q[0] + (p[0] - q[0]) * u, y = q[1] + (p[1] - q[1]) * u, l = 6.4 + 2.6 * rnd(i * 3 + j, 2); for (const m of [-1, 1]) K[(i + j) % 2].push([x, y, x + cos(d + m * 0.85) * l, y + sin(d + m * 0.85) * l]); } if (i % 2) B.push([p[0] - sin(d) * 2.6 * (i % 4 === 1 ? 1 : -1), p[1] + cos(d) * 2.6 * (i % 4 === 1 ? 1 : -1), 2.7]); }
  K.forEach((L, c) => { g.strokeStyle = c ? "#7cc18a" : "#3f8a5e"; g.lineWidth = c ? 1.3 : 1.9; g.beginPath(); for (const [x, y, X, Y] of L) { g.moveTo(x, y); g.lineTo(X, Y); } g.stroke(); }); dots(g, "#8f2130", B.map(([x, y, q]) => [x, y, q + 0.7])); dots(g, "#ee4c42", B); for (const i of [Math.round(n * 0.4), Math.round(n * 0.72)]) jingle(g, W[i][0], W[i][1] + 3, 3.2, sin(t * 30 + i) * 0.4); { const e = W[n]; jingle(g, e[0], e[1], 5, sin(t * 26) * 0.4); }
  const D = []; for (let i = 2; i <= n; i++) D.push([W[i][0] + (rnd(i, 4) - 0.5) * 20, W[i][1] + (rnd(i, 5) - 0.3) * 18, 1.2 + 1.8 * rnd(i, 6)]); dots(g, SNOW, D); g.restore();
}
let ring = null;
function wreathPic() { if (ring) return ring; const Z = 2, c = ring = document.createElement("canvas"); c.width = c.height = 150 * Z; const g = c.getContext("2d"); g.scale(Z, Z); g.translate(75, 75); g.lineCap = "round";
  for (const [c, w] of [["#143524", 14], ["#255a3e", 10]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke(); } for (const [c, w, l, s] of [["#1f5138", 2.6, 15, 1], ["#3f8a5e", 1.9, 13, 2], ["#84c892", 1.2, 10, 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 74; i++) { const a = i * TAU / 74 + s * 0.03, R = 46 + 12 * rnd(i, s), x = cos(a) * R, y = sin(a) * R, d = a + D + (rnd(i, s + 5) - 0.5) * 2.4; g.moveTo(x, y); g.lineTo(x + cos(d) * l, y + sin(d) * l); } g.stroke(); }
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.4, x = cos(a) * 52, y = sin(a) * 52; for (const [dx, dy] of [[0, 0], [5, 2.6], [1.4, 5.4]]) { dots(g, "#8f2130", [[x + dx, y + dy, 3.9]]); dots(g, "#ee4c42", [[x + dx, y + dy, 3.1]]); dots(g, "#ffd9cf", [[x + dx - 1, y + dy - 1, 0.9]]); } } for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.92; jingle(g, cos(a) * 54, sin(a) * 54, 5, a); }
  dots(g, "rgba(255,255,255,0.92)", Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, R = 46 + 13 * rnd(i, 9); return [cos(a) * R, sin(a) * R, 1 + 1.7 * rnd(i, 8)]; })); return c; }
/* (x,y) 手在哪，r 多大，w 转到哪，k 还剩几成 */
export function wreath(g, x, y, r, w, k, t) {
  const z = r / 52; g.save(); g.translate(x, y); g.scale(1, 1); aura(g, "#ffd890", 0, 0, r * 1.35, 0.34 * k); for (const [d, a] of [[-0.5, 0.2], [-0.26, 0.36], [0, 1]]) { g.save(); g.rotate(w + d); g.globalAlpha *= a * min(1, k * 1.5); g.drawImage(wreathPic(), -75 * z, -75 * z, 150 * z, 150 * z); g.restore(); }
  g.globalAlpha *= k; g.lineCap = "round"; g.strokeStyle = "rgba(255,250,236,0.85)"; for (const [d, q, lw] of [[0, 1.2, 2.6], [PI, 1.2, 2.6], [1.4, 0.72, 1.5], [1.4 + PI, 0.72, 1.5]]) { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r * q, w + d - 1.1, w + d); g.stroke(); } dots(g, SNOW, Array.from({ length: 10 }, (_, i) => { const a = i * 0.63 - t * 13, q = r * (1.05 + rnd(i, 1) * 0.5) + (1 - k) * 20; return [cos(a) * q, sin(a) * q, 1.4 + 2 * rnd(i, 2)]; })); g.restore();
}

/* ---------- 打中：一对鹿角从打中的地方顶出来，松针、红果溅开 ---------- */
const HORN = "M3 9C4 -2 13 -10 11 -25M6.4 -4.4C12 -6 17.6 -5 21.4 -9.6M11.6 -13C17 -14.6 21.4 -18.4 22.4 -24M11.4 -20C7.6 -23.6 5 -27.4 5.4 -32";
let hornP = null; const hornPath = () => hornP || (hornP = new Path2D(HORN));
/* 光鹿：把鹿画成剪影存八张，大招时一群跑过去，不用每帧现画 */
let herd = null;
function herdPics() { if (herd) return herd; return herd = Array.from({ length: 8 }, (_, i) => { const Z = 1.5, c = document.createElement("canvas"); c.width = 134 * Z; c.height = 126 * Z; const g = c.getContext("2d"); g.scale(Z, Z); g.translate(56, 118); drawDeer(g, { ph: i * TAU / 8, v: 1, air: 0, up: 0, low: 0.12, rear: 0, lit: 0, nod: 0, an: 1.3 + i * 0.02 }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-in"; const G = g.createLinearGradient(0, 0, 0, c.height); G.addColorStop(0, "#ffe6ac"); G.addColorStop(0.4, "#ffb95c"); G.addColorStop(0.8, "rgba(255,150,80,0.5)"); G.addColorStop(1, "rgba(255,140,90,0.06)"); g.fillStyle = G; g.fillRect(0, 0, c.width, c.height); return c; }); }

const DRAW = {
  puff(g, q, k) { const e = 1 - k, u = out(k), L = [[], []], h = q.low ? 5 : 20; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + q.s; L[i % 3 ? 0 : 1].push([q.x + cos(a) * (10 + 30 * u) * 1.2, q.y - h + sin(a) * (8 + 20 * u) * (q.low ? 0.4 : 1), (6 * e + 0.6) * (0.6 + 0.6 * rnd(i, q.s))]); } g.globalAlpha *= min(1, e * 1.7); dots(g, ICE, L[1]); dots(g, SNOW, L[0]); },
  /* 第二跳踩碎的星星 */
  pad(g, q, k) { const e = 1 - k; starPad(g, q.x, q.y, k, q.t); for (let i = 0; i < 9; i++) { const v = i * TAU / 9 + q.s, r = 46 * out(k); aura(g, i % 2 ? "#ffe08a" : "#9ff3e0", q.x + cos(v) * r, q.y + sin(v) * r * 0.5 + 34 * k * k, 7 * e + 1, e); } },
  /* 一脚一个雪坑 */
  foot(g, q, k) { const e = 1 - k, u = out(min(1, k * 4)), L = []; if (!q.sled) { const A = g.globalAlpha; g.globalAlpha = A * min(1, e * 2) * 0.75; g.fillStyle = "#9db9d8"; g.beginPath(); g.ellipse(q.x, q.y + 1.2, 6.6 * q.big, 2 * q.big, 0, 0, TAU); g.fill(); g.fillStyle = "#eef6ff"; g.beginPath(); g.ellipse(q.x - q.f * 1, q.y + 0.4, 7.6 * q.big, 1.5, 0, PI, TAU); g.fill(); g.globalAlpha = A; } for (let i = 0; i < 5 * q.big; i++) { const m = rnd(i, q.s) - 0.5; L.push([q.x + m * 30 * u * q.big - q.f * (q.sled ? 26 * u : 4), q.y - 2 - (8 + 9 * rnd(i, q.s + 3)) * q.big * sin(PI * min(1, k * 2.2 + 0.1)), (k < 0.45 ? 3 * (1 - k * 2.2) : 0) * q.big * (0.6 + 0.6 * rnd(i, 5))]); } dots(g, SNOW, L); },
  /* 裹上熊皮、脱下来：一圈白毛旋上去；鹿神那一下：一圈光散开 */
  wrap(g, q, k) { swirl(g, ["#6f7c98", "#f8fafd", "#c6d2e4"], q.x, q.y, k, q.t, 1); const L = []; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + q.s, r = (18 + 34 * rnd(i, q.s)) * out(k); L.push([q.x + cos(a) * r, q.y - 44 + sin(a) * r + 30 * k * k, 4 * (1 - k) + 0.5]); } g.globalAlpha *= min(1, (1 - k) * 2); dots(g, SNOW, L); },
  bloom(g, q, k) { const e = 1 - k, u = out(k); if (q.on) swirl(g, ["#a87422", "#ffe7a6", "#9ff3e0"], q.x, q.y, k, q.t, -1); aura(g, "#9ff3e0", q.x, q.y - 48, 96 * (0.5 + 0.6 * u), 0.8 * e); g.globalAlpha *= e; g.lineWidth = 3.4 * e + 0.6; for (const [c, r] of [["#57e6b4", 1], ["#58c7f2", 0.78], ["#a98bff", 0.56]]) { g.strokeStyle = c; g.beginPath(); g.ellipse(q.x, q.y - 48, 74 * u * r, 60 * u * r, 0, 0, TAU); g.stroke(); } },
  bits(g, q, k) { const e = 1 - k, L = [[], []]; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + q.s, r = 40 * out(k) * (0.4 + 0.7 * rnd(i, q.s)); L[i % 2].push([q.x + cos(a) * r, q.y - 66 + sin(a) * r + 70 * k * k, 2.8 * e + 0.5]); } g.globalAlpha *= min(1, e * 2); dots(g, "#f0dcb0", L[0]); dots(g, "#bf7640", L[1]); },
  mend(g, q, k) { const e = sin(PI * k); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + k * 2.4, r = lerp(42, 10, out(k)); aura(g, i % 2 ? "#ffd873" : "#8ff0b8", q.x + cos(a) * r, q.y - 50 + sin(a) * r, 6.5 * e + 1, e); } },
  love(g, q, k) { for (const [dx, dl, z] of [[0, 0, 1], [9, 0.18, 0.72], [-7, 0.3, 0.6]]) { const u = clamp(k * 1.3 - dl, 0, 1); heart(g, q.x + dx + 3 * sin(u * 9), q.y - 24 * u, z * (0.5 + 0.7 * min(1, u * 4)), sin(PI * u) * 1.6); } },
  crumbs(g, q, k) { const L = []; for (let i = 0; i < 5; i++) L.push([q.x + (rnd(i, q.s) - 0.5) * 20 * out(k), q.y + 44 * k * k - 6 * rnd(i, 4) * k, 1.6 * (1 - 0.5 * k)]); g.globalAlpha *= min(1, (1 - k) * 2); dots(g, "#f58a2c", L); },
  breath(g, q, k) { const L = []; for (let i = 0; i < 4; i++) L.push([q.x + q.f * (4 + 20 * out(k) + i * 3), q.y - 7 * k - i * 1.6, 2 + 4 * k + i * 0.5]); g.globalAlpha *= 0.55 * (1 - k); dots(g, "#f2f8ff", L); },
  /* 闪避、追云、大招起手：一股风卷着雪和松针 */
  whirl(g, q, k) { const e = 1 - k, u = out(k), z = q.big || 0.8; g.translate(q.x, q.y); g.lineCap = "round"; for (let i = 0; i < 5; i++) { const y = -8 - i * 17 * z, w = (16 + 9 * i) * (0.7 + 0.6 * u) * z, a = q.f * (k * 9 + i * 1.1); g.globalAlpha = 0.85 * e * e; g.strokeStyle = i % 2 ? "#ffffff" : ICE; g.lineWidth = (4.6 - 0.5 * i) * e + 0.5; g.beginPath(); g.ellipse(0, y, w, w * 0.3, 0.06 * q.f, a, a + 3.6); g.stroke(); } g.globalAlpha = min(1, e * 1.6); const L = []; for (let i = 0; i < 14; i++) { const a = i * 2.4 + k * 8 * q.f, r = (14 + 34 * rnd(i, q.s)) * (0.5 + 0.8 * u) * z; L.push([cos(a) * r, -84 * z * rnd(i, 3) + sin(a) * r * 0.3 - 10 * u, (3.6 * e + 0.6) * (0.5 + 0.7 * rnd(i, 5))]); } dots(g, SNOW, L); g.translate(0, -34 * z); needles(g, q.s, 9, u, 52 * z, 30 * z, 30 * k * k); },
  hit(g, q, k) {
    const e = 1 - k, b = q.big, u = out(min(1, k * 3.4)), z = b * (0.35 + 0.72 * u); g.translate(q.x, q.y); aura(g, "#ffd277", 0, 0, 34 * b * (0.7 + 0.4 * u), e * 0.9); const A = g.globalAlpha; g.lineCap = g.lineJoin = "round"; g.globalAlpha = A * (k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5); g.save(); g.rotate((rnd(q.s, 9) - 0.5) * 0.4 + q.dir * 0.16); g.translate(0, 6 * b); for (const m of [-1, 1]) { g.save(); g.scale(m * z, z); g.rotate(0.14 + 0.1 * (1 - u)); for (const [c, w] of [["#6a4022", 7], ["#e9b968", 4.4], ["#fff7dc", 1.9]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(hornPath()); } g.restore(); } g.restore();
    g.globalAlpha = A * min(1, e * 1.7); if (!q.few) { needles(g, q.s, 7, out(k), 34 * b, 30 * b, 34 * k * k); const L = []; for (let i = 0; i < 5; i++) { const a = q.s + i * TAU / 5, r = (10 + 30 * out(k)) * b; L.push([cos(a) * r + q.dir * 12 * k, sin(a) * r + 44 * k * k, 3 * e + 0.8]); } dots(g, "#8f2130", L.map(([x, y, r]) => [x, y, r + 0.8])); dots(g, "#ee4c42", L); } dots(g, SNOW, Array.from({ length: q.few ? 3 : 7 }, (_, i) => { const a = i * 0.9 + q.s, r = (8 + 26 * out(k)) * b; return [cos(a) * r, sin(a) * r + 20 * k * k, (3.4 * e + 0.5) * (0.6 + 0.6 * rnd(i, 3))]; }));
  },
  /* 乘风：一群光鹿从身后跑过去 */
  herd(g, q) { const H = herdPics(); g.globalCompositeOperation = "lighter"; const A = g.globalAlpha; for (const [i, dly, dy, z, a] of [[0, 0.02, -46, 0.66, 0.42], [2, 0.26, -30, 0.8, 0.52], [1, 0.14, -12, 0.94, 0.62], [3, 0.36, 4, 1.08, 0.74]]) { const t = q.t - dly; if (t <= 0) continue; const k = t / 1.4; if (k >= 1) continue; const x = -300 - 34 * i + 1080 * k, h = -13 * abs(sin(t * 11 + i)), fr = Math.floor(t * 26 + i * 3) % 8, al = a * min(1, k * 5) * min(1, (1 - k) * 3.2); for (const [b, m] of [[-26, 0.26], [0, 1]]) { g.save(); g.translate(q.x + q.f * (x + b), q.y + dy + h); g.scale(q.f * z, z); g.globalAlpha = A * al * m; g.drawImage(H[fr], -56, -118, 134, 126); g.restore(); } aura(g, "#ffcf7a", q.x + q.f * (x - 30), q.y + dy - 4, 46 * z, al * 0.4); } }
};
/* 几根松针飞开：n 根，u 飞出去几成，w、h 多远，fall 往下掉多少 */
function needles(g, s, n, u, w, h, fall) { for (const c of [0, 1]) { g.strokeStyle = c ? "#7cc18a" : "#2f7a55"; g.lineWidth = 1.7; g.lineCap = "round"; g.beginPath(); for (let i = c; i < n; i += 2) { const a = i * TAU / n + s, r = 0.35 + 0.65 * rnd(i, s), x = cos(a) * w * r * u, y = sin(a) * h * r * u + fall, d = a + u * 5 + i; g.moveTo(x - cos(d) * 3.4, y - sin(d) * 3.4); g.lineTo(x + cos(d) * 3.4, y + sin(d) * 3.4); } g.stroke(); } }
/* 打中的地方叫一声。dir 往哪边打 */
export function deerHit(o, x, y, big = 1, dir = 0) { const a = o.deer; if (!a || !o._deer) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 14, t: 0, T: 0.42, big, dir, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); sfx.deer(big > 1 ? "thump" : "hit"); }

/* ---------- 乘风跑过的地上：一条踩满蹄印的雪路（对手踩上去走不快）。L 一串点，life 还剩几秒 ---------- */
export function deerTrail(g, L, cam, T = 1.6) { g.save(); for (const [c, z, al] of [["#a9c9e6", 1.16, 0.55], ["#f5faff", 1, 0.8]]) { g.fillStyle = c; for (const p of L) { g.globalAlpha = al * min(1, p.life / 0.6); g.beginPath(); g.ellipse(p.x - cam, p.y - 0.4, 17 * z, 4.2 * z, 0, 0, TAU); g.fill(); } } L.forEach((p, i) => { if (Math.round(p.x / 13) % 2) return; const a = min(1, p.life / 0.6), n = L[i + 1] || L[i - 1] || p, f = sign(L[i + 1] ? n.x - p.x : p.x - n.x) || 1; aura(g, "#ffc65e", p.x - cam, p.y - 1, 12, a * 0.6 * (p.life / T + 0.3)); g.globalAlpha = a; g.fillStyle = "#b98a4e"; hoof(g, p.x - cam, p.y - 0.6, f, 0, 0.9, true); }); g.restore(); }
const show = (g, q, cam) => { g.save(); DRAW[q.k](g, cam ? { ...q, x: q.x - cam } : q, clamp(q.t / q.T, 0, 1)); g.restore(); };

/* 怪和对手都没画的时候先画：鹿、蹄印 */
export function deerBack(g, o, cam, R) {
  const a = tick(o, R), d = a.d, x = d.x - cam, fc = o.face || 1; if (a.sing > 0.01) { aurora(g, o.x - cam + fc * 6, o.y - 92, 196, 150, a.an, smooth(a.sing)); } for (const q of a.fx) if (q.k === "herd") show(g, q, cam); ribbon(g, a, cam); g.save(); for (const q of a.prints) printFx(g, q, cam);
  { const fl = R.floor(d.x, d.y - 6), h = clamp((fl - d.y) / 200, 0, 1); g.fillStyle = `rgba(0,0,0,${(0.3 * (1 - h)).toFixed(3)})`; g.beginPath(); g.ellipse(x, fl + 2, 27 * (1 - 0.4 * h), 5, 0, 0, TAU); g.fill(); }
  const w = abs(d.tu) < 0.16 ? 0.16 * (sign(d.tu) || 1) : d.tu; g.save(); g.translate(x, d.y - (a.hop || 0)); g.scale(S * w, S); if (d.dig > 0.02) { g.beginPath(); g.rect(-120, -200, 240, 202); g.clip(); if (d.dig > 0.4) g.translate(0.9 * sin(a.an * 52), 0); } /* 头扎进雪里：地底下的不画 */ const P = drawDeer(g, { ...d, an: o.anim }); g.restore(); { const q = S * w; a.nose = [d.x + (P.ring[0] + 9.6) * q, d.y - (a.hop || 0) + (P.ring[1] - 5) * S]; } if (d.dig > 0.03) drift(g, x + 38 * S * w, d.y + 1, d.dig, a.an);
  const p = [lerp(P.ring[0], P.yoke[0], a.h), lerp(P.ring[1], P.yoke[1], a.h)], X = x + p[0] * S * w, Y = d.y - (a.hop || 0) + p[1] * S, m = g.getTransform(); a.dev = [m.a * X + m.c * Y + m.e, m.b * X + m.d * Y + m.f]; /* 绳子那一头在画布上哪个像素：画她的时候再换算回去 */
  g.restore();
}
/* 身后拖着的一道极光 */
function ribbon(g, a, cam) { const R = a.rib, n = R.length; if (n < 3) return; g.save(); const A = g.globalAlpha, p0 = R[0], p1 = R[n - 1]; [["#a98bff", -13], ["#58c7f2", -6.5], ["#57e6b4", 0]].forEach(([c, dy], b) => { const G = g.createLinearGradient(p0.x - cam, p0.y, p1.x - cam, p1.y + 0.01); G.addColorStop(0, c + "00"); G.addColorStop(0.35, c + "88"); G.addColorStop(1, c + "ee"); g.fillStyle = G; g.globalAlpha = A * 0.85; const w = (r) => dy + 3.4 * sin(r.t * 15 + b * 1.7), h = (r) => 4.6 * (1 - r.t / 0.55) + 0.4; g.beginPath(); R.forEach((r, i) => g[i ? "lineTo" : "moveTo"](r.x - cam, r.y + w(r) - h(r))); for (let i = n - 1; i >= 0; i--) g.lineTo(R[i].x - cam, R[i].y + w(R[i]) + h(R[i])); g.closePath(); g.fill(); }); g.restore(); }
/* 她画之前、画完以后。FRONT 画在人前面的那些 */
const FRONT = new Set(["hit", "herd", "wrap", "bloom", "bits", "mend", "love", "crumbs", "breath"]);
export function deerUnder(g, o, cam) { const a = o.deer; if (!a) return; for (const q of a.fx) if (!FRONT.has(q.k)) show(g, q, cam); if (a.big || a.d.lit > 0.5) motes(g, a, cam); }
/* 乘风的时候：角上一点一点往上飘的光 */
function motes(g, a, cam) { const d = a.d, k = clamp((d.lit - 0.4) / 0.6, 0, 1); for (let i = 0; i < 7; i++) { const u = (a.an * 0.8 + i / 7) % 1, x = d.x - cam + d.f * 22 + (rnd(i, 2) - 0.5) * 44 - d.vx * 0.05 * u, y = d.y - 70 - 40 * u; aura(g, "#ffd873", x, y, 6.5 * (1 - u) + 1.5, k * (1 - u)); } }
export function deerOver(g, o, cam) {
  const a = o.deer; if (!a) return; { const f = o.face || 1, x = o.x - cam;
    if (a.ball && a.ball.fly > 0) { const b = a.ball, from = [x + f * 22, o.y - 46], to = a.nose ? [a.nose[0] - cam, a.nose[1] - b.r - 3] : from, u = b.fly, X = b.on ? to[0] + 1.4 * sin(a.an * 9) : lerp(from[0], to[0], u), Y = b.on ? to[1] - abs(sin(a.an * 9)) * 1.2 : lerp(from[1], to[1], u) - 46 * sin(PI * u); snowball(g, X, Y, b.r, 0, true); }
    if (a.sing > 0.01) { critter(g, 0, x + f * 47, o.y + 1, -f, a.an, seg(a.sing, 0.35, 0.8)); critter(g, 1, x + f * 76, o.y + 1, -f, a.an + 0.6, seg(a.sing, 0.5, 1)); }
    const play = a.sing > 0.5 || (a.sit && a.L.run < 0.5 && a.L.mv > 0.3); if (play) for (let i = 0; i < 3; i++) { const u = (a.an * 0.55 + i / 3) % 1; tune(g, x + f * (26 + 16 * i * u + 10 * sin(u * 5 + i)), o.y - 64 - 46 * u + (a.sing > 0.5 ? 12 : 0), 0.8 + 0.3 * sin(i * 2.1), sin(PI * u), i % 2 ? "#9ff3e0" : "#ffe08a"); } }
  for (const q of a.fx) if (FRONT.has(q.k) && q.k !== "hit" && q.k !== "herd") show(g, q, cam); if (a.ram) { /* 追云：角前面顶着几道弧，身后拉出风线，脚下翻起雪 */ const x = o.x - cam, y = o.y, f = a.ram, t = a.an, L = []; g.save(); g.lineCap = "round"; for (let i = 0; i < 3; i++) { const u = (t * 5 + i / 3) % 1; g.globalAlpha = 0.9 * sin(PI * u); g.strokeStyle = i % 2 ? "#9fdcff" : "#ffffff"; g.lineWidth = 3.6 * (1 - u) + 0.8; g.beginPath(); g.ellipse(x + f * (14 + 24 * u), y - 40, 12, 36 - 6 * u, 0, f > 0 ? -1.15 : PI - 1.15, f > 0 ? 1.15 : PI + 1.15); g.stroke(); } for (let i = 0; i < 6; i++) { const u = (t * 4 + i * 0.37) % 1, l = 30 + 34 * rnd(i, 2); g.globalAlpha = 0.6 * sin(PI * u); g.strokeStyle = i % 2 ? ICE : "#ffffff"; g.lineWidth = 2; g.beginPath(); const X = x - f * (56 + 46 * u), Y = y - 10 - i * 13; g.moveTo(X, Y); g.lineTo(X - f * l, Y); g.stroke(); } g.globalAlpha = 0.95; for (let i = 0; i < 12; i++) { const u = (t * 4.6 + i / 12) % 1; L.push([x - f * (22 + 60 * u), y - 1 - 26 * sin(PI * u) * (0.35 + 0.65 * rnd(i, 7)), 4.8 * (1 - u) + 0.8]); } if (o.ground) dots(g, SNOW, L); g.restore(); } for (const q of a.fx) if (q.k === "hit") show(g, q, cam); }

/* 绳子：从她手里到鹿那头。松的时候垂下来，拉着跑的时候绷直；上面挂三颗小铃。bh 手在哪（身体的坐标） */
export function leadRope(g, a, bh, A, when) {
  if (when !== "hand" || !bh || !a.dev || a.d.lie > 0.3 || a.d.dig > 0.3) return; const m = g.getTransform(), t = m.a * m.d - m.b * m.c; if (!t) return; const [ox, oy] = g.flashAt || [0, 0], X = a.dev[0] - ox - m.e, Y = a.dev[1] - oy - m.f, q = [(m.d * X - m.c * Y) / t, (m.a * Y - m.b * X) / t];
  const L = Math.hypot(q[0] - bh[0], q[1] - bh[1]), sag = lerp(clamp(46 - L, 3, 30), 1 + 1.6 * sin(A.an * 40), a.h), sw = sin(A.an * (2.4 + 6 * A.run)) * (2 + 3 * A.run) * (1 - a.h), c = [(bh[0] + q[0]) / 2 + sw, (bh[1] + q[1]) / 2 + sag * 1.5], pt = (k) => { const u = 1 - k; return [u * u * bh[0] + 2 * u * k * c[0] + k * k * q[0], u * u * bh[1] + 2 * u * k * c[1] + k * k * q[1]]; };
  g.save(); g.shadowBlur = 0; g.lineCap = "round"; for (const [col, w, dash] of [["#6d1a26", 3.8, []], [FURS.red, 2.3, []], ["#f6cfa0", 1, [2.4, 4.6]]]) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); g.moveTo(bh[0], bh[1]); g.quadraticCurveTo(c[0], c[1], q[0], q[1]); g.stroke(); } g.setLineDash([]);
  if (L > 14) for (const k of [0.3, 0.52, 0.74]) { const p = pt(k), s = sin(A.an * (3 + 14 * A.run) + k * 9) * (0.15 + 0.3 * A.run); jingle(g, p[0] + s * 2, p[1] + 3.2, 2.3, s); } g.restore();
}
/* 雪橇头上两根拉绳，一直连到鹿的项圈。橇跟着身子歪，所以画在身体的坐标里 */
export function traces(g, a, A) {
  if (!a.dev || a.sl < 0.3) return; const m = g.getTransform(), t = m.a * m.d - m.b * m.c; if (!t) return; const [ox, oy] = g.flashAt || [0, 0], X = a.dev[0] - ox - m.e, Y = a.dev[1] - oy - m.f, q = [(m.d * X - m.c * Y) / t, (m.a * Y - m.b * X) / t], p = [NOSE[0] - (A.P.x || 0), NOSE[1] - (A.P.y || 0)];
  g.save(); g.shadowBlur = 0; g.lineCap = "round"; for (const [col, w] of [["#3a2230", 3.2], ["#c98f52", 1.7]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (const o of [0, 5]) { g.moveTo(p[0], p[1] + o * 0.6); g.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 3 + sin(A.an * 30) * 0.8, q[0], q[1] + o); } g.stroke(); } g.restore();
}

/* 她的姿势：闪避、追云的时候蹲低了扶着鹿的项圈滑；坐雪橇、装树、小动作。不用摆 = null */
export function deerPose(o) {
  const a = o._deer && o.deer; if (!a) return null; const on = a.ram || (o.st === "dodge" && a.leap); if (!on) return body(o, a);
  const w = sin(a.an * 34) * 0.06; if (a.ram) return { x: -28, y: 9, rot: 0, lean: 0.3, head: -0.24, sx: 1, sy: 1, fl1: 0.42, fl2: 0.95, bl1: D + 0.35, bl2: PI - 0.5, ba1: 0.05 + w, ba2: -0.32, fa1: PI - 0.5, fa2: PI - 0.25 + w, wpn: 2.9 };
  return { x: -4, y: -3 - (a.hop || 0), rot: a.d.up * -0.28, lean: 0.2, head: -0.16, sx: 1, sy: 1, fl1: D - 0.15, fl2: D + 0.75, bl1: D + 0.5, bl2: D + 1.25, ba1: -0.05 + w, ba2: -0.4, fa1: PI - 0.4, fa2: PI + w, wpn: 3.0 };
}

/* 平时、走路、坐雪橇、形态、小动作的身体姿势 */
const SEAT = { sx: 1, sy: 1, fl1: -0.36, fl2: 0.9, bl1: -0.1, bl2: 0.7 };
function body(o, a) {
  const L = a.L, air = o.ground === false, c = a.act, T = a.an;
  if (a.sky) { const e = smooth(L.fall), up = a.star > 0 ? smooth(min(1, a.star * 2)) : 0; return { ...SEAT, x: 0, y: 8, rot: a.tilt, lean: lerp(-0.16, 0.16, e) - 0.14 * up, head: lerp(-0.14, 0.12, e) - 0.1 * up, fl1: -0.36 - 0.4 * up, bl1: -0.1 - 0.3 * up }; } /* 坐在飞起来的雪橇上；第二跳乐得蹬腿 */
  if (!["idle", "run"].includes(o.st) || air || (o.rig && o.rig.ride)) return null; /* 踩着雪板：cloud 那套拿法自己管 */
  if (o.st === "idle" && L.jolt > 0.01 && L.hide < 0.5) return startle(L);
  if (L.hide > 0.5) { const m = L.mv, s = sin(L.step * 1.6); return { sx: 1, sy: 1, x: 0.8 * sin(T * 47) * (1 - m) * (L.low > 0 ? 1.3 : 0.7), y: 2 - 1.6 * abs(s) * m, rot: 0.05 * s * m, fl1: D - 0.06 - 0.3 * s * m, fl2: D + 0.05 - 0.25 * s * m, bl1: D + 0.08 + 0.3 * s * m, bl2: D + 0.1 + 0.25 * s * m, head: 0.05 * sin(T * 1.7) }; } /* 套着小松树，一小步一小步挪 */
  if (a.sit) { const r = L.run, b = abs(sin(L.step * 1.1)) * L.mv; return { ...SEAT, x: 0, y: 8 - (1 + 1.6 * r) * b, rot: a.tilt, lean: lerp(-0.2, 0.02, r), head: lerp(0.06 * sin(T * 3.4), -0.06, r), fl1: lerp(-0.5, -0.3, r), fl2: lerp(0.5, 0.9, r), bl1: lerp(-0.85, -0.06, r), bl2: lerp(1.15 + 0.14 * sin(T * 3.4), 0.74, r) }; } /* 翘着腿吹笛子；跑起来坐直了抓缰绳 */
  if (L.form === 1) { if (o.st === "run") { const s = sin(L.step), r = L.run, leg = (q) => { const v = sin(q), th = D - lerp(0.38, 0.66, r) * v; return [th, th + 0.08 + lerp(0.5, 0.9, r) * max(0, cos(q))]; }, [fl1, fl2] = leg(L.step), [bl1, bl2] = leg(L.step + PI); return { sx: 1 + 0.03 * abs(cos(L.step)), sy: 1 - 0.03 * abs(cos(L.step)), fl1, fl2, bl1, bl2, y: 2 - 3.4 * abs(s), rot: 0.11 * s, head: -0.08 * s }; } const w = sin(T * 2.6); return { sx: 1, sy: 1, rot: 0.05 * w, y: 1.6, fl1: D - 0.24, fl2: D - 0.1, bl1: D + 0.22, bl2: D + 0.28, head: -0.05 * w - 0.2 * max(0, sin(T * 1.3)) ** 6 }; } /* 小白熊：左一墩右一墩 */
  if (o.st === "run") { const s = sin(L.step), r = L.run, leg = (q) => { const v = sin(q), th = lerp(D - 0.32 * v - 0.6 * max(0, v), D - 0.82 * v, r); return [th, th + lerp(0.16 + 1.25 * max(0, v), 0.24 + 1.25 * max(0, cos(q)), r)]; }, [fl1, fl2] = leg(L.step), [bl1, bl2] = leg(L.step + PI); return { sx: 1, sy: 1, fl1, fl2, bl1, bl2, y: lerp(3 - 4.6 * abs(s), 1 - 3.2 * abs(cos(L.step)), r), rot: 0.045 * s * (1 - r), head: 0.06 * sin(L.step * 2) * (1 - r) }; } /* 踩着厚雪，腿抬得老高 */
  if (o.st === "idle" && L.touch > 0.01) { const u = sin(PI * min(1, (1 - L.touch) * 1.2)); return { sx: 1, sy: 1, y: 1.6 + 4.6 * u, fl1: D - 0.16 - 0.4 * u, fl2: D + 0.05 + 0.5 * u, bl1: D + 0.16 - 0.1 * u, bl2: D + 0.14 + 0.7 * u, head: 0.1 * u }; }
  if (!c) return { sx: 1, sy: 1 }; const w = smooth(c.w), t = c.t;
  if (c.id === "feed") return { sx: 1, sy: 1, lean: 0.12 * w, head: (0.1 + 0.05 * sin(t * 6)) * w, y: 1 + 1.4 * w };
  if (c.id === "warm") { const s = sin(t * 9), m = seg(t, 0.25, 0.5) * (1 - seg(t, 2.2, 2.5)); return { sx: 1, sy: 1, y: 1 - 2.4 * abs(s) * m, rot: 0.035 * s * m, lean: 0.06 * w, head: 0.14 * w, fl1: D - 0.16 - 0.34 * max(0, s) * m, fl2: D + 0.05 + 0.5 * max(0, s) * m, bl1: D + 0.16 - 0.34 * max(0, -s) * m, bl2: D + 0.14 + 0.5 * max(0, -s) * m, x: 0.5 * sin(T * 44) * w }; } /* 冷得直跺脚 */
  if (c.id === "toss") { const d = smooth(seg(t, 0.05, 0.35)) * (1 - smooth(seg(t, 1, 1.25))) * w, up = sin(PI * seg(t, 1.15, 1.5)), j = t > 1.95 && t < 3.3 ? abs(sin((t - 1.95) * 8)) * w : 0; return { sx: 1, sy: 1, lean: 0.42 * d + 0.03, head: 0.16 * d - 0.3 * seg(t, 1.3, 1.6) * (1 - seg(t, 3.3, 3.6)) * w, y: 1 + 6 * d - 5 * up - 4.4 * j, fl1: D - 0.5 * d - 0.14, fl2: D + 0.55 * d + 0.08, bl1: D - 0.1 * d + 0.14, bl2: D + 0.95 * d + 0.14 }; }
  if (c.id === "nuzzle") return { sx: 1, sy: 1, lean: 0.14 * w, head: (-0.05 + 0.07 * sin(t * 5)) * w, rot: 0.03 * sin(t * 2.5) * w, y: 1 - 1.2 * abs(sin(t * 5)) * w };
  if (c.id === "won") { const k = w, n = sin(T * 2.2); return { sx: 1, sy: 1, x: -2 * k, y: lerp(1.6, 20.4, k), lean: -0.2 * k + 0.03 * n, head: (0.05 + 0.06 * n) * k, fl1: lerp(D - 0.16, 0.02, k), fl2: lerp(D + 0.05, 0.1, k), bl1: lerp(D + 0.16, -0.78, k), bl2: lerp(D + 0.14, 0.98 + 0.08 * sin(T * 4.4), k) }; } /* 坐下来靠着鹿 */
  return { sx: 1, sy: 1 };
}
/* 红鼻子照着路（lights.js 的 mine）：大招好了更亮；鹿神一身光；打光了天上是极光 */
export const deerLight = (o) => { const a = o.deer; if (!a || !o._deer || !(o.hp > 0)) return []; const d = a.d, n = a.nose || [d.x + d.f * 40, d.y - 48], Q = [[n[0], n[1], 130 + 90 * d.lit, d.kind === 2 ? "#e8c47a" : "#ff8a66", (0.3 + (d.kind === 2 ? 0 : 0.26) * d.lit) * (d.hurt > 0.5 ? 0.45 : 1)]]; if (a.L.big > 0.05) Q.push([o.x - 30 * (o.face || 1), o.y - 20, 300, "#7fd8c8", 0.2 * a.L.big]); if (a.sing > 0.05) Q.push([o.x, o.y - 120, 380, "#8ff0d0", 0.62 * a.sing]); return Q; };
/* 竞技场头顶的血条、名字要往上让多少：熊帽子、金鹿角、小松树 */
export const deerTop = (o) => { const a = o.deer; if (!a) return 0; const L = a.L; return max(L.form === 1 ? 10 * min(1, L.formAt / 0.12) : 0, 32 * L.big, 32 * smooth(L.hide)); };

/* 风势满了：脚下一对雪板（代替那朵云，cloud.js 的 mount）。画完画笔就抬到板上、跟着板子歪 */
const SKI = "M-31 2.2L24 2.2Q35.4 1.6 39.4 -6.8";
export function skis(g, r) {
  if (r.god > 0.5) { /* 鹿神：脚下是一道极光 */ const t = r.an, k = clamp(r.k * 1.6, 0, 1), v = min(1, abs(r.v)), dr = r.v < 0 ? -1 : 1; g.translate(0, -r.lift * 0.42 - 4); g.rotate(r.lean * 0.9); g.save(); g.lineCap = "round"; aura(g, "#9ff3e0", 0, 3, 46, 0.7 * k); g.globalAlpha *= k; [["#a98bff", 6.4], ["#58c7f2", 3], ["#57e6b4", 0]].forEach(([c, y], i) => { g.strokeStyle = c; g.lineWidth = 5.4 - i; g.beginPath(); for (let j = 0; j <= 12; j++) { const u = j / 12, x = dr * (34 - u * (62 + 46 * v)), Y = y + 1.5 + (1 + 4.6 * u) * sin(u * 7 - t * 9 + i); g[j ? "lineTo" : "moveTo"](x, Y); } g.stroke(); }); g.restore(); return; }
  const k = clamp(r.k * 1.6, 0, 1), V = min(1, abs(r.v)), t = r.an, A = g.globalAlpha; g.translate(0, -r.lift * 0.42); g.rotate(r.lean * 0.9); g.save(); g.globalAlpha = A * k;
  if (r.ground && V > 0.12) { const L = [[], []], d = r.v < 0 ? -1 : 1; for (let i = 0; i < 9; i++) { const u = (t * 3.1 + i / 9) % 1; L[i % 3 ? 0 : 1].push([-d * (18 + 40 * u), 3 - 17 * sin(PI * u) * (0.4 + 0.6 * rnd(i, 3)) * V, (4.8 * (1 - u) + 0.8) * V]); } dots(g, ICE, L[1]); dots(g, SNOW, L[0]); }
  g.scale(0.55 + 0.45 * k, 1); g.lineCap = "round"; for (const [x, y, far] of [[5, -2.2, 1], [0, 0, 0]]) { g.save(); g.translate(x, y); const p = SKIP(); g.strokeStyle = FURS.edge; g.lineWidth = 6.2; g.stroke(p); g.strokeStyle = far ? "#a87a44" : "#dba968"; g.lineWidth = 4; g.stroke(p); g.lineCap = "butt"; for (const [a, b, c] of [[-24, -15, FURS.red], [-13, -10, FURS.green], [14, 23, FURS.red], [9, 12, FURS.green]]) { g.strokeStyle = far ? "#7f2a2e" : c; g.lineWidth = 4; g.beginPath(); g.moveTo(a, 2.2); g.lineTo(b, 2.2); g.stroke(); } g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-29, 1); g.lineTo(23, 1); g.stroke(); g.lineCap = "round"; g.restore(); }
  g.restore();
}
let ski = null; const SKIP = () => ski || (ski = new Path2D(SKI));

