/* 皮肤「丰年」（岩谷）站着、走路、跑步的小动作（2027-01-02，站长：「给丰年补小动作」）。只管画，不碰判定、移速、出招时间。
   记在 o.harvest（a）里，harvest-yangu-fx.js 的 tick 每帧叫一次 harvestMoves；看它的有：holds.js 的 "yangu-harvest"（手和镰刀）、harvestPose（腿和头）、harvest-yangu.js（表情 mug、麦冠往下拉 a.cap、手边的东西 harvestHold）。
     站着轮流：whet 镰刀横过来，拿磨刀石磨几下，用拇指试试刀口 / eat 镰刀插到身后，把嘴里那根麦子拿下来搓，吹掉壳，倒进嘴里嚼，再叼一根新的 / shoo 麻雀落在麦冠上偷吃，拿嘴里那根麦子当掸子一赶，过会儿又飞回来，随它去了 / nap 站久了：靠着一捆麦子坐下，麦冠往下一拉盖住眼睛打盹，三只麻雀趁机吃个够。
     走：镰刀扛在肩上，另一只手一把一把撒种子，落地的地方冒两片叶的小麦苗。跑：蓑衣飘起来往下掉麦粒，三只麻雀追在后面抢。
   出手、闪避、挨打的时候马上停；安稳 0.7 秒再开始。对手走到 190 以内就不做，260 以内不坐下。
   别弄混的（这些有别的意思，小动作一概不碰）：蓑衣多黄 = 怒气；草尖、麦芒烧着 = 满了；脚边一圈低着头的黄麦子 = 正在忍；稻草人和散开飞走的麻雀 = 刚闪避过；刀背上飘起的金点 = 大招好了。
   所以：这里的麻雀又圆又胖，脖子上系着红布条，只围着他转；麦苗是绿的、只有脚踝高，不发光；种子往脚跟前撒，不往对手那边飞；试刀口那一下的反光是白的。 */
import { ear, straw, shine, pic, grains, rnd, CLOTH } from "./harvest-yangu-fx.js?v=1798876846";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), bump = (t, a, b, c, d) => smooth(seg(t, a, b)) * (1 - smooth(seg(t, c, d)));
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const DARK = "#3a2415", HULL = "#7a4a14";

/* ---------- 站着的小动作 ----------
   T 多长，up 伸手、收手要多久；hold 镰刀放哪（lap 横在腰上，back 插在身后，front 还在原地、后手扶着），放好了前手（hand）才空出来；off 后手。手的坐标跟 holds.js 一样，脚底是 0 */
const ACTS = {
  whet: { T: 6.7, up: 0.62, hold: "lap", hand: [22, -44], off: [14, -38], lean: 5 },
  eat: { T: 8.5, up: 0.6, hold: "back", hand: [20, -52], off: [14, -40], lean: 1 },
  shoo: { T: 9.2, up: 0.3, hold: "front", hand: [14, -50], off: [16, -37], lean: 1 },
  nap: { T: 15.2, up: 0.66, hold: "back", hand: [14, -40], off: [-12, -30], lean: -19 }
};
const ORDER = ["whet", "eat", "shoo", "nap"];
export const moves0 = (an) => ({ run: 1, go: 0, step: 0, moving: 0, soft: 0, idle0: 0, act: null, acts: -1, at: an + 0.9, busy: -9, sit: 0, cap: 0, side: 0, top: 0, headA: 0, lean: 0, feet: 0, look: 0, lookY: 0, mood: null, bare: false, birds: [], flock: null, shed: 0, slow: false, sow: sowHand });
const BUSY = new Set(["attack", "skill", "dodge", "hurt", "stun", "plunge", "aim", "ko", "dead", "chase"]);
/* 时间表。whet：磨几下、试刀口、一亮 */
const WHET = { s0: 1.0, n: 6, each: 0.4, test: 3.9, ting: 4.65 };
/* eat：从嘴里拿下来、搓、摊开、吹、倒进嘴里、嚼、拿一根新的叼上 */
const EAT = { take: 0.95, rub: 1.25, open: 2.75, blow: 3.05, toss: 4.25, chew: 4.45, gulp: 6.5, reach: 6.85, put: 7.5 };
/* shoo：麻雀落下、啄、他发现、赶、又回来、啄、随它去、吃饱飞走 */
const SHOO = { land: 1.05, peck: [1.35, 1.65, 1.95], see: 1.75, up: 2.25, away: 2.55, down: 3.35, back: 4.75, peck2: [5.1, 5.4, 5.75, 6.3, 6.6, 6.95], give: 5.35, go: 7.7 };
/* nap：麦捆放下、坐下、拉麦冠、睡着、三只麻雀落下、醒 */
const NAP = { put: 0.5, sit: 0.85, grab: 1.55, pull: [1.8, 2.1], sleep: 2.6, land: [3.7, 4.7, 5.9], wake: 11.7, lift: [12.0, 12.35] };
export const SHEAF = -30; /* 麦捆在身后多远 */
/* 麦冠上落脚的三个地方（头上的坐标），第三只落在肚子上 */
const PERCH = [[-9.6, -86.4], [9.8, -85.2], [-5.4, -89.4]], perch = (A, a, i) => { const [x, y] = PERCH[i], k = a.cap || 0, r = 0.1 * k; return A.H(x + 1.6 * k - r * (y + 74), y + 8.6 * k + r * (x - 2)); }; /* 麦冠拉下来，麻雀跟着下来 */
const pecks = (t, L) => { let p = 0; for (const s of L) p = max(p, sin(PI * seg(t, s - 0.1, s + 0.13))); return p; };
const NP = [0, 1, 2].map((i) => { const L = []; for (let s = NAP.land[i] + 0.35, k = 0; s < NAP.wake - 0.3; k++) { L.push(s); s += k % 4 === 3 ? 0.95 + 0.2 * i : 0.34 + 0.05 * i; } return L; }); /* 三只各啄各的 */

/* near 最近的对手多远；hot 真伤开着；add、say 是 tick 里的 */
export function harvestMoves(o, a, near, hot, dt, down, add, say) {
  const f = o.face || 1, to = (k, v, r) => { a[k] += (v - a[k]) * (1 - Math.exp(-dt / r)); if (abs(a[k] - v) < 0.002) a[k] = v; }, air = o.ground === false;
  const flee = (L) => { L.forEach((b, i) => add("flee", 0.95, { x: b.x, y: b.y, m: b.m ?? (i % 2 ? 1 : -1), z: b.z || 0.8, i })); if (L.length) say("flap"); };
  if (BUSY.has(o.st) || down || hot) a.busy = a.an;
  /* 走、跑：推得轻、刚起步、倒着退都是走。忍斗里还有前后走（vz） */
  const vx = o.vx || 0, v = Math.hypot(vx, o.vz || 0), mv = o.st === "run" && v > 12, back = mv && vx * f < -12; a.moving = mv ? a.moving + dt : 0; if (mv && a.moving <= dt * 1.5) a.soft = a.idle0 > 0.2 ? 0.2 : 0; a.idle0 = o.st === "idle" && !air ? a.idle0 + dt : 0;
  const walk = mv && (back || v < 122 || a.moving < a.soft); a.slow = walk; if (mv) to("run", walk ? 0 : 1, 0.1); else if (o.st !== "run") a.run = o.st === "idle" ? 0 : 1; to("go", mv ? 1 : 0, mv ? 0.09 : 0.05);
  const p0 = a.step; if (mv) a.step += lerp(clamp(v * 0.1, 6, 10.6), 12.2, a.run) * dt * (back ? -1 : 1);
  if (mv && !air && !down) {
    if (Math.floor(p0 / PI) !== Math.floor(a.step / PI)) { a.feet++; if (a.moving > 0.12) say((walk ? "foot" : "step") + a.feet % 2); }
    if (walk && !back && a.moving > 0.25 && Math.floor((p0 - SOW) / TAU) !== Math.floor((a.step - SOW) / TAU)) { const s = a.feet % 7; say("sow"); add("seed", 0.6, { x: o.x + f * 20, y: o.y - 46, f, s, d: vx }); for (let i = 0; i < 3; i++) add("bud", 2.5, { x: o.x + f * (24 + landX(i * 2, s)) + vx * 0.06, s: s + i, d: 0.42 + 0.12 * i }); }
    if (!walk) { a.shed -= dt; if (a.shed <= 0) { a.shed = 0.085; add("drop", 0.62, { x: o.x - (Math.sign(vx) || f) * 17, y: o.y - 30 - 12 * rnd(a.feet, a.fx.length), vx: vx * 0.3, s: a.n % 9 }); } }
  }
  /* 跑起来追在后面的三只麻雀：世界坐标，有弹性地跟；一停就散 */
  const chase = mv && !walk && !air && !down && !hot && a.moving > 0.45;
  if (chase && !a.flock) { const d = Math.sign(vx) || f; a.flock = [0, 1, 2].map((i) => ({ x: o.x - d * (120 + 26 * i), y: o.y - 62 - 14 * i, vx, vy: 0, t: 0, m: d, z: 0.72 })); say("chirp"); }
  if (a.flock) {
    if (!mv || air || down || BUSY.has(o.st) || (walk && a.moving > 0.3)) { flee(a.flock.filter((b) => b.t > 0.2)); a.flock = null; }
    else a.flock.forEach((b, i) => { const d = Math.sign(vx) || f, u = (a.an * 0.9 + i * 0.37) % 1, dive = smooth(seg(u, 0.5, 0.68)) * (1 - smooth(seg(u, 0.76, 0.95))), tx = o.x - d * (47 + 21 * i + 5 * sin(a.an * 3 + i * 2)), ty = o.y - lerp(37 + 11 * (i % 2) + 4 * sin(a.an * 7 + i), 7, dive); b.t += dt; b.m = d; b.dive = dive; b.vx += ((tx - b.x) * 46 - (b.vx - vx) * 11) * dt; b.vy += ((ty - b.y) * 90 - b.vy * 15) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (abs(b.x - o.x) > 400) { b.x = tx - d * 60; b.y = ty; b.vx = vx; b.vy = 0; } });
  }
  /* 站着 */
  const calm = o.st === "idle" && !air && a.an - a.busy > 0.7, c0 = a.act, world = () => a.birds.map((b) => ({ x: o.x + f * b.x, y: o.y + b.y, m: b.x < 0 ? -f : f, z: b.z }));
  if (o.st !== "idle" || air) a.act = null; else if (c0 && (!calm || near < (c0.id === "nap" ? 220 : 170))) { c0.end = true; if (near < 220) c0.fast = true; } if (!calm || near < 190) a.at = max(a.at, a.an + 0.9);
  if (c0 && (c0.end || !a.act) && a.birds.length) { flee(world()); c0.fled = true; } if (!a.act || a.act.end) a.birds = [];
  if (!a.act && calm && near >= 190 && a.an >= a.at) { let i = (a.acts + 1) % ORDER.length; if (ORDER[i] === "nap" && near < 260) i = 0; a.acts = i; a.act = { id: ORDER[i], t: 0, w: 0 }; }
  const c = a.act, d = c && ACTS[c.id]; let sit = 0, cap = 0, lx = 0, ly = 0, mood = null, tilt = 0; a.bare = false;
  if (c) {
    const t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x, go = !(c.end || t > d.T - d.up), ease = (k, p, r = 0.05) => { const e = 1 - Math.exp(-dt / r); c[k] = c[k] ? [lerp(c[k][0], p[0], e), lerp(c[k][1], p[1], e)] : p; }; c.w = clamp(c.w + (go ? dt : -dt) / (!calm ? 0.14 : c.fast ? 0.26 : d.up), 0, 1); c.hold = d.hold; c.lean = d.lean; if (!c.hand) c.hand = d.hand; if (!c.off) c.off = d.off;
    if (go && d.hold === "back" && at(d.up * 0.55)) { say("plant"); add("dust", 0.5, { x: o.x - f * 15 }); }
    if (c.id === "whet") {
      const E = WHET, u = (t - E.s0) / E.each, on = u >= 0 && u < E.n, k = on ? u % 1 : 0, s = on ? (k < 0.68 ? smooth(k / 0.68) : 1 - smooth((k - 0.68) / 0.32)) : 0; c.rub = on ? s : 0; c.stone = t > E.s0 - 0.35 && t < E.test - 0.35 && go; c.thumb = t > E.test && t < E.ting + 0.45;
      for (let i = 0; i < E.n; i++) if (at(E.s0 + i * E.each) && go) { say("whet" + i % 2); add("filing", 0.5, { x: o.x + f * 26, y: o.y - 52, f, s: i }); } if (at(E.ting) && go) say("ting");
      ease("hand", t < E.test - 0.35 ? [22.5 + 1.2 * s, lerp(-44, -66, s)] : t < E.test - 0.05 ? [8, -42] : t < E.ting + 0.5 ? [22.5, -57 + 2 * sin((t - E.test) * 13) * (1 - seg(t, E.ting - 0.1, E.ting))] : [14, -44], on ? 0.022 : 0.06); ease("off", [14, -38]);
      c.ting = seg(t, E.ting, E.ting + 0.42); tilt = t < E.test - 0.3 ? 0.1 - 0.07 * s : t < E.ting ? 0.14 : t < E.ting + 0.6 ? -0.03 : 0.02; lx = 0.5; ly = t < E.test - 0.3 ? 0.4 - 0.7 * s : t < E.ting + 0.5 ? 0.3 : 0; mood = t > E.ting + 0.35 ? "smile" : t > E.ting ? "wow" : t > 0.7 ? "focus" : null; c.lean = t > E.ting + 0.5 ? 0 : 5; }
    else if (c.id === "eat") {
      const E = EAT, rub = bump(t, E.rub, E.rub + 0.15, E.open - 0.2, E.open - 0.05), z = sin(t * 17) * rub; a.bare = t > E.take && t < E.put && (go || c.w > 0.3); c.pour = bump(t, E.toss - 0.25, E.toss, E.toss + 0.12, E.toss + 0.4);
      ease("hand", t < E.take ? [20, -59] : t < E.open ? [18 + z * 2.2, -48 + z * 1.1] : t < E.toss - 0.25 ? [20, -52] : t < E.chew ? [13.5, -60] : t < E.reach ? [14, -41] : t < E.reach + 0.33 ? [3, -36] : t < E.put + 0.12 ? [20, -59.5] : [15, -44], t > E.rub && t < E.open ? 0.02 : 0.06); ease("off", t < E.take ? [12, -40] : t < E.open ? [17 - z * 2.2, -43 - z * 1.1] : t < E.chew ? [17, -45] : [9, -36], t > E.rub && t < E.open ? 0.02 : 0.07);
      if (go) { if (at(E.take)) say("pluck"); for (let i = 0; i < 7; i++) if (at(E.rub + 0.08 + i * 0.19)) { say("rub"); add("husk", 0.75, { x: o.x + f * (18 + i % 3), y: o.y - 43, vx: f * (i % 2 ? 9 : -5), vy: 4, s: i }); } if (at(E.blow + 0.18)) { say("blow"); for (let i = 0; i < 9; i++) add("husk", 0.85 + 0.05 * (i % 4), { x: o.x + f * 22, y: o.y - 55, vx: f * (26 + 9 * (i % 5)), vy: -26 + 8 * (i % 4), s: i }); } if (at(E.toss)) say("pop"); for (let i = 0; i < 6; i++) if (at(E.chew + 0.1 + i * 0.31)) say("munch"); if (at(E.gulp)) say("gulp"); if (at(E.put)) say("pluck"); }
      const chew = t > E.chew && t < E.gulp; c.chew = chew ? 1 : 0; tilt = t < E.take ? 0.02 : t < E.blow - 0.1 ? 0.18 : t < E.toss - 0.25 ? 0.1 : t < E.chew ? -0.3 : chew ? 0.03 + 0.035 * sin(t * 13) : t < E.gulp + 0.3 ? -0.1 : 0.02; lx = t < E.toss ? 0.4 : 0; ly = t > E.take && t < E.toss - 0.25 ? 0.9 : 0; mood = t < E.take ? null : t < E.open ? "focus" : t < E.blow + 0.6 && t > E.blow ? "blow" : t > E.toss - 0.25 && t < E.chew ? "open" : chew ? "chew" : t > E.gulp ? "smile" : t < E.blow ? "focus" : "smile"; }
    else if (c.id === "shoo") {
      const E = SHOO, wave = bump(t, E.up, E.up + 0.2, E.down - 0.15, E.down), w = sin((t - E.up) * 15); a.bare = t > E.up - 0.12 && t < E.down + 0.28 && go; ease("hand", t > E.up - 0.4 && t < E.up - 0.1 || t > E.down + 0.02 && t < E.down + 0.4 ? [20, -59] : wave > 0.02 ? [-3 - 4 * w, -73 + abs(w)] : t > E.give && t < E.give + 1 ? [14, -43] : [14, -46], wave > 0.3 ? 0.04 : 0.06); c.swat = w * wave; ease("off", [16.5, -37]); c.front = t > E.up - 0.3 && t < E.down + 0.5 || t > E.give - 0.1 && t < E.go ? 1 : 0;
      if (go) { if (at(0.3)) say("flap"); if (at(E.land)) say("chirp"); for (const s of [...E.peck, ...E.peck2]) if (at(s)) { say("peck"); add("crumb", 0.7, { x: o.x - f * 1, y: o.y - 88, f, s: a.n % 7 }); } for (const s of [E.up + 0.1, E.up + 0.52]) if (at(s)) say("swish"); if (at(E.away)) { say("flap"); say("chirp"); } if (at(E.back - 0.5)) say("flap"); if (at(E.give + 0.35)) say("sigh"); if (at(E.go)) { say("flap"); } }
      const mad = t > E.see + 0.25 && t < E.down - 0.05, give = t > E.give && t < E.go; tilt = t > E.see && t < E.down ? -0.16 + 0.03 * w * wave : give ? 0.1 * bump(t, E.give + 0.3, E.give + 0.55, E.give + 1, E.give + 1.4) - 0.06 : t > E.go ? -0.14 : 0; lx = t > E.see && t < E.down ? -0.2 : t > E.down && t < E.give ? 0.6 * sin((t - E.down) * 4) : give ? -0.1 : t > E.go ? 0.6 : 0; ly = (t > E.see && t < E.down) || (give && t < E.give + 0.5) || t > E.go ? -1 : 0; mood = mad ? "mad" : t > E.see && t <= E.see + 0.25 ? "wow" : t > E.down && t < E.give - 0.05 ? "smug" : give ? "tired" : t > E.go + 0.2 ? "smile" : null; }
    else {
      const E = NAP; sit = go && t > E.sit ? 1 : 0; cap = go ? smooth(seg(t, E.pull[0], E.pull[1])) * (1 - smooth(seg(t, E.lift[0], E.lift[1]))) : 0; const asleep = t > E.sleep && t < E.wake;
      if (go && at(E.put)) { c.sheaf = add("sheaf", 60, { x: o.x + f * SHEAF, f, end: 1e9 }); say("sheaf"); } if (c.sheaf) { const q = c.sheaf; q.end = go && t < d.T - d.up ? 1e9 : min(q.end, q.t); q.T = q.end < 1e9 ? q.end + 0.3 : q.t + 1; }
      if (go) { if (at(E.sit + 0.16)) say("sit"); if (at(E.pull[0])) say("tug"); for (let s = E.sleep + 0.6; s < E.wake - 0.9; s += 2.1) if (at(s)) say("snore"); E.land.forEach((s, i) => { if (at(s - 0.45)) say("flap"); if (at(s)) say("chirp"); }); NP.forEach((L, i) => { for (const s of L) if (at(s)) { if (!i) say("peck"); if (i < 2) add("crumb", 0.7, { x: o.x + f * (i ? -3 : -16), y: o.y - 66, f, s: a.n % 7 }); } }); if (at(E.wake)) { say("bubble"); say("chirp"); } if (at(E.lift[0]) && a.birds.length) { flee(world()); c.fled = true; a.birds = []; } if (at(E.lift[1] + 0.55)) say("yawn"); }
      const breath = asleep ? sin((t - E.sleep) * TAU / 2.1) : 0; c.breath = breath; c.zz = asleep ? bump(t, E.sleep, E.sleep + 0.5, E.wake - 0.05, E.wake) : 0; c.lean = -19 - 1.3 * breath;
      ease("hand", t < E.sit ? [14, -44] : t < E.grab - 0.25 ? [9, -28] : t < E.pull[1] + 0.15 ? [lerp(6, 4, cap), lerp(-53, -47, cap)] : t < E.lift[0] - 0.3 ? [4.5, -21.5 - 1.2 * breath] : t < E.lift[1] + 0.2 ? [5, -50 - 3 * (1 - cap)] : [7, -25], 0.07); ease("off", t < E.sit ? [-12, -30] : [3.5, -20 - 1.2 * breath], 0.08);
      tilt = asleep ? 0.24 + 0.03 * breath : t > E.lift[1] ? -0.04 - 0.2 * bump(t, E.lift[1] + 0.4, E.lift[1] + 0.7, E.lift[1] + 1.3, E.lift[1] + 1.6) : t > E.pull[0] ? 0.16 : 0.04; mood = t > E.lift[1] + 0.45 && t < E.lift[1] + 1.45 ? "yawn" : t > E.lift[0] && t < E.lift[1] + 0.45 ? "wow" : t >= E.lift[1] + 1.45 ? "smile" : asleep ? "sleep" : t > E.sit + 0.2 ? "tired" : null; ly = t > E.lift[0] ? -0.6 : 0; }
    if (!go && c.w <= 0) { a.act = null; a.at = a.an + 1.2 + 0.9 * abs(sin(a.an * 7.3)); }
  }
  if (!a.act) for (const q of a.fx) if (q.k === "sheaf" && q.end > q.t) { q.end = q.t; q.T = q.t + 0.3; } /* 一起身，麦捆就倒了 */
  to("sit", sit, sit ? 0.1 : 0.07); if (o.st !== "idle") a.sit = 0; if (o.st === "idle") to("cap", cap, 0.03); else a.cap = 0;
  to("top", c && c.id === "shoo" && !c.end && c.t < SHOO.go + 0.7 ? 25 : 0, 0.12); /* 竞技场头顶的血条、大招那行字让开一点，不然麻雀被挡住（fighter.js 的 topUp） */
  const w = c ? smooth(c.w) : 0; a.side = c && d.hold !== "front" ? smooth(seg(c.w, 0.15, 0.5)) : 0; to("headA", o.st === "idle" ? w * tilt : 0, 0.07); to("look", lx * w, 0.05); to("lookY", ly * w, 0.05); a.mood = w > 0.4 ? mood : null;
}
const SOW = 1.15, landX = (i, s) => 3 + 5.2 * i + 5 * rnd(i, s); /* 步子走到哪一刻松手；第 i 粒种子落多远 */
/* 撒种子的手：先缩回蓑衣里抓一把，再往前一扬。p 是步子。返回 [x, y]，holds.js 用 */
export function sowHand(p) { const u = ((p - SOW) / TAU) % 1, k = (u + 1) % 1, e = k < 0.3 ? 1 - smooth(k / 0.3) * 0.25 : k < 0.62 ? 0.75 * (1 - smooth((k - 0.3) / 0.32)) : k < 0.78 ? 0 : smooth((k - 0.78) / 0.22); return [lerp(7, 20, e), lerp(-34, -46, e) + 5 * (k < 0.3 ? smooth(k / 0.3) : 0)]; }

/* 身体姿势：坐下、走、跑（腿、身子高低、头）；跑起来蓑衣飘得更平。交给 rig.js 盖在原来的姿势上 */
export function harvestPose(o) {
  const a = o.harvest; if (!a || !o._har || o.ground === false) return null;
  if (o.st === "idle") { const s = smooth(a.sit), head = -a.lean * 0.45 + a.headA; if (s < 0.01) return a.headA ? { head } : null; const sw = a.act ? 0.05 * (a.act.breath || 0) : 0, cl = o.rig && o.rig.cloak; /* 一条腿伸直，一条腿支起来 */ return { ...(cl != null ? { cloak: lerp(cl, D + 0.8, s) } : null), head, fl1: lerp(D - 0.25, 0.14, s), fl2: lerp(D + 0.05, 0.2, s), bl1: lerp(D + 0.25, -0.72 + sw, s), bl2: lerp(D + 0.15, D - 0.1, s) }; }
  if (o.st !== "run") return null; const r = a.run, leg = (p) => { const th = D - 0.44 * sin(p); return [th, th + 0.08 + 0.66 * max(0, cos(p))]; }, big = (p) => { const th = D - 0.14 - 0.84 * sin(p); return [th, th + 0.2 + 1.22 * max(0, cos(p - 0.2))]; };
  const mix = (p) => { const u = leg(p), w = big(p); return [lerp(u[0], w[0], r), lerp(u[1], w[1], r)]; }, [fl1, fl2] = mix(a.step), [bl1, bl2] = mix(a.step + PI), low = 13 * max(sin(fl1) + sin(fl2), sin(bl1) + sin(bl2)), q = { fl1, fl2, bl1, bl2, y: 25.6 - low - r * 3 * smooth(seg(abs(sin(a.step)), 0.55, 1)), head: -a.lean * 0.45 + lerp(0.02 + 0.03 * sin(a.step), -0.02, r) }; /* 踩在地上的那只脚正好贴着地 */
  const cl = o.rig && o.rig.cloak; if (cl != null && r > 0.02 && (o.vx || 0) * (o.face || 1) > 0) q.cloak = cl + r * (0.34 + 0.1 * sin(a.an * 17)); return q;
}

/* ---------- 画 ---------- */
/* 来蹭饭的麻雀：又圆又胖，白脸蛋上一点黑，脖子上系着红布条。脚在 (0,0)，朝右。wing：0 收着，不然是翅膀举多高；peck 低头几成；fat 吃撑了几成 */
const birdPic = () => pic("wren", 30, 22, 5, (g) => { g.translate(15, 20); const E = (c, x, y, a, b, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); }; g.strokeStyle = DARK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, -2.4); g.lineTo(-1.4, 0); g.moveTo(2, -2.4); g.lineTo(2.2, 0); g.stroke();
  for (const [c, o] of [["#fff4dc", 1.9], [DARK, 1.1], ["#a9713c", 0]]) { g.fillStyle = g.strokeStyle = c; g.lineWidth = o * 2; g.beginPath(); g.moveTo(-4, -8.4); g.lineTo(-12.4, -9.6); g.lineTo(-11.8, -6.4); g.lineTo(-4, -4); g.closePath(); g.fill(); if (o) g.stroke(); E(c, 0, -6.6, 6.5 + o, 5.2 + o, 0.08); E(c, 4.2, -11, 4.2 + o, 4 + o); }
  E("#f3e2bf", 1.9, -5, 4.5, 3.3, 0.1); g.save(); g.beginPath(); g.arc(4.2, -11, 4.2, 0, TAU); g.clip(); g.fillStyle = "#7d3d20"; g.fillRect(-2, -16, 12, 4); g.restore(); E("#fff6e4", 5.2, -9.8, 2.2, 1.8); E(DARK, 4.7, -9.4, 0.9, 0.8); E("#150d08", 6.3, -11.6, 0.85, 0.95); E("#ffffff", 6.6, -11.95, 0.3, 0.3); g.fillStyle = "#4a3626"; g.beginPath(); g.moveTo(7.9, -11.7); g.lineTo(11.2, -10.3); g.lineTo(7.7, -9.3); g.fill();
  g.lineCap = "round"; g.strokeStyle = "#7a2414"; g.lineWidth = 3; g.beginPath(); g.moveTo(1, -8.8); g.quadraticCurveTo(4, -6.2, 7, -7.4); g.stroke(); g.strokeStyle = CLOTH; g.lineWidth = 1.9; g.stroke(); g.beginPath(); g.moveTo(1.6, -8.4); g.lineTo(-0.8, -5.4); g.stroke(); });
function bird(g, x, y, f, z, { wing = null, peck = 0, fat = 0, a = 1, grain = false, hue } = {}) { fade(g, a, () => { g.save(); g.translate(x, y); g.scale(f * z * (1 + 0.24 * fat), z * (1 + 0.12 * fat)); if (peck) { g.translate(1, -1); g.rotate(0.78 * peck); g.translate(-1, 1); } g.drawImage(birdPic(), -15, -20, 30, 22); if (grain) grains(g, "#f4b52e", [[12, -10, 0.2, 1.7]]);
  g.lineJoin = "round"; g.beginPath(); if (wing == null) { g.moveTo(1.6, -8.6); g.quadraticCurveTo(-3, -10.4, -8.6, -5.6); g.quadraticCurveTo(-3.6, -2.8, 0.6, -5.2); } else { g.moveTo(2.6, -8); g.quadraticCurveTo(-1, -9 - 10 * wing, -8, -8 - 13 * wing); g.quadraticCurveTo(-6, -7 - 4 * wing, -3.4, -5.4); } g.closePath(); g.strokeStyle = DARK; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "#7f4f29"; g.fill(); if (wing == null) { g.strokeStyle = "#fff0d0"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-0.6, -7.6); g.lineTo(-3, -5); g.stroke(); } g.restore(); }); void hue; }
/* 一捆麦子：中间扎着红布，靠着坐 */
const sheafPic = () => pic("sheaf", 62, 62, 3, (g) => { g.translate(31, 60); const P = straw(1); g.lineCap = "round"; for (const [c, w] of [["#5c3a14", 4.4], [P[2], 2.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = -5; i <= 5; i++) { g.moveTo(i * 2.5, 0); g.quadraticCurveTo(i * 0.9, -17, i * 2.1, -33); } g.stroke(); } g.strokeStyle = P[0]; g.lineWidth = 1.5; g.beginPath(); for (let i = -4; i <= 4; i++) { g.moveTo(i * 2.5 + 0.6, 0); g.quadraticCurveTo(i * 0.9 + 0.6, -17, i * 2.1 + 0.6, -33); } g.stroke();
  for (const [i, y, z] of [[-4.6, -30, 1], [4.6, -30, 1], [-3.2, -34, 1.05], [3.2, -34, 1.05], [-1.6, -36, 1.1], [1.6, -36, 1.1], [0, -37, 1.14]]) ear(g, i * 2.4, y, -PI / 2 + i * 0.17, z, P); g.strokeStyle = "#7a2414"; g.lineWidth = 7; g.beginPath(); g.moveTo(-6.4, -17.4); g.quadraticCurveTo(0, -15, 6.4, -17.4); g.stroke(); g.strokeStyle = CLOTH; g.lineWidth = 4.8; g.stroke(); g.strokeStyle = "#ff9a72"; g.lineWidth = 1; g.beginPath(); g.moveTo(-5.6, -18.6); g.quadraticCurveTo(0, -16.4, 5.6, -18.6); g.stroke(); });
function sheafFx(g, q) { const inn = min(1, q.t / 0.2), e = 1 - seg(q.t, q.end, q.end + 0.3), b = 1 - 0.1 * sin(PI * seg(q.t, 0.14, 0.34)); fade(g, e * seg(q.t, 0, 0.1), () => { g.save(); g.translate(q.x, q.gy + 1 - 30 * (1 - inn * inn)); g.rotate(-0.14 * q.f - 1.1 * q.f * (1 - e) * (1 - e)); g.scale(q.f * 0.98, 0.98 * b); g.drawImage(sheafPic(), -31, -60, 62, 62); g.restore(); }); }

/* 手边的东西，跟着人一起画。A 是 rig-looks.js 的（A.H 把头上的点换算过来）；fh 前手、bh 后手 */
export function harvestHold(g, a, A, fh, bh, skin) {
  const st = A.s.st; if (st === "run" && a.slow && a.run < 0.5) { const P = bh; grains(g, HULL, [[P[0] + 1, P[1] - 2.4, 0.4, 2], [P[0] - 1.4, P[1] - 2, -0.6, 2]]); grains(g, "#e9c878", [[P[0] + 1, P[1] - 2.4, 0.4, 1.3], [P[0] - 1.4, P[1] - 2, -0.6, 1.3]]); }
  const c = st === "idle" ? a.act : null; if (!c) return; const t = c.t, e = smooth(min(1, c.w * 1.4)), palm = (p, r = 3) => { g.fillStyle = skin; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill(); }, L = [], py = A.P.y || 0, put = (x, y, f, z, o) => { L.push([x, y, f, z, o]); };
  if (c.id === "whet") { if (c.w < 0.9) return;
    if (c.stone) { g.save(); g.translate(fh[0] + 1.8, fh[1] - 1); g.rotate(-1.35); for (const [q, w, h] of [["#2c2a33", 13.4, 6], ["#8d93a0", 11.4, 4]]) { g.fillStyle = q; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 1.6); g.fill(); } g.fillStyle = "#c3c9d4"; g.fillRect(-4.8, -1.8, 9.6, 1.3); g.restore(); }
    palm(fh, 3.3); if (c.thumb) { g.strokeStyle = "#8a5a3a"; g.lineCap = "round"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(fh[0] + 1, fh[1] - 1); g.lineTo(fh[0] + 4, fh[1] - 2.8); g.stroke(); g.strokeStyle = skin; g.lineWidth = 2.3; g.stroke(); }
    if (c.ting > 0 && c.ting < 1) { const k = c.ting, x = 27.4 - 2.4 * k, y = lerp(-41, -68, out(k)), r = 7.4 * sin(PI * k); shine(g, "#ffffff", x, y, r * 1.5, 0.75); g.fillStyle = "#ffffff"; g.beginPath(); for (let i = 0; i < 8; i++) { const b = i * PI / 4, R = i % 2 ? r * 0.2 : r; i ? g.lineTo(x + cos(b) * R, y + sin(b) * R) : g.moveTo(x + R, y); } g.closePath(); g.fill(); } return; }
  if (c.id === "eat") { const E = EAT, P = straw(0.8); if (a.bare && t < E.open) { /* 一根麦子夹在两只手中间搓 */ const k = seg(t, E.take, E.rub), x = lerp(fh[0], (fh[0] + bh[0]) / 2, k), y = lerp(fh[1], (fh[1] + bh[1]) / 2, k), r = lerp(-0.5, -1.1, k); g.strokeStyle = "#8a6420"; g.lineCap = "round"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - cos(r) * 7, y - sin(r) * 7); g.lineTo(x + cos(r) * 4, y + sin(r) * 4); g.stroke(); g.strokeStyle = "#e0bc58"; g.lineWidth = 1; g.stroke(); ear(g, x + cos(r) * 3, y + sin(r) * 3, r + 0.1 * sin(t * 17), lerp(0.62, 0.4, seg(t, E.rub, E.open)), P); palm(fh); }
    else if (t < E.take) return; else if (t < E.toss + 0.05) { /* 摊开手：一小把麦粒，混着壳，一吹壳就没了 */ const h = seg(t, E.blow + 0.18, E.blow + 0.4); palm(fh, 3.4); const q = []; for (let i = 0; i < 5; i++) q.push([fh[0] + [-3.6, 0, 3.6, -1.9, 1.8][i], fh[1] - [2.9, 3.2, 2.9, 5, 5.1][i], [0.3, -0.2, 0.1, -0.4, 0.5][i], 1.45]); grains(g, HULL, q.map(([x, y, r, s]) => [x, y, r, s + 0.7])); grains(g, "#f4b52e", q); fade(g, 1 - h, () => grains(g, "#fff3cf", q.map(([x, y, r]) => [x * 0.5 + fh[0] * 0.5 + 0.6, y - 2, r + 1.2, 1]))); }
    else if (t < E.toss + 0.25) { const k = seg(t, E.toss, E.toss + 0.25), m = A.H(11.6, -61), q = [0, 1, 2].map((i) => [lerp(fh[0], m[0], k), lerp(fh[1] - 2, m[1], k) - 6 * sin(PI * k) - i, i + t * 9, 1.6 * (1 - k * 0.5)]); grains(g, HULL, q.map(([x, y, r, s]) => [x, y, r, s + 0.7])); grains(g, "#f4b52e", q); }
    else if (t > E.reach + 0.28 && t < E.put) { const r = -0.3; g.strokeStyle = "#8a6420"; g.lineCap = "round"; g.lineWidth = 2; g.beginPath(); g.moveTo(fh[0] - 6, fh[1] + 2); g.lineTo(fh[0] + 4, fh[1] - 1.4); g.stroke(); g.strokeStyle = "#e0bc58"; g.lineWidth = 1; g.stroke(); ear(g, fh[0] + 4, fh[1] - 1.4, r, 0.55, P); palm(fh); } return; }
  if (c.id === "shoo" && !c.fled) { const E = SHOO, p = perch(A, a, 2), W = sin(A.an * 40);
    if (a.bare) { /* 拿嘴里那根麦子当掸子 */ const k = smooth(seg(t, E.up - 0.1, E.up + 0.15)) * (1 - smooth(seg(t, E.down - 0.05, E.down + 0.2))), w0 = c.swat || 0, r = lerp(-0.3, -PI / 2 - 0.3 - 0.62 * w0, k), x = fh[0], y = fh[1], n = lerp(9, 21, k); fade(g, k * 0.85, () => { g.strokeStyle = "#fff6dc"; g.lineCap = "round"; for (const [R, W1] of [[n + 13, 1.7], [n + 5, 1.1]]) { const v = cos((t - E.up) * 15) > 0 ? 1 : -1, q = 0.62 * (1 - w0 * w0); g.lineWidth = W1; if (q > 0.08) { g.beginPath(); g.arc(x, y, R, min(r, r + v * q), max(r, r + v * q)); g.stroke(); } } }); for (const [q, w] of [["#8a6420", 2.3], ["#e0bc58", 1.1]]) { g.strokeStyle = q; g.lineCap = "round"; g.lineWidth = w; g.beginPath(); g.moveTo(x - cos(r) * 4, y - sin(r) * 4); g.lineTo(x + cos(r) * n, y + sin(r) * n); g.stroke(); } ear(g, x + cos(r) * n, y + sin(r) * n, r - 0.25 * w0, lerp(0.6, 0.95, k), straw(0.8)); palm(fh, 3.3); }
    if (t < E.land) { const k = smooth(seg(t, 0.2, E.land)); if (k > 0) put(lerp(-100, p[0], k), lerp(-142, p[1], k) + 7 * sin(PI * k), 1, 0.84, { wing: W, a: min(1, k * 6) }); }
    else if (t < E.away) put(p[0], p[1] - 3 * abs(sin(PI * seg(t, E.up + 0.02, E.up + 0.2))), 1, 0.84, { peck: pecks(t, E.peck), wing: t > E.up + 0.05 ? 0.7 * W : null });
    else if (t < E.back) { /* 飞开，在脑后绕一圈，趁他不注意又回来 */ const u = seg(t, E.away, E.back), r = sin(PI * u), q = -PI * 0.5 - TAU * 0.8 * smooth(u); put(p[0] - 36 * r + 13 * cos(q * 1.5) * r, p[1] - 14 * r + 9 * sin(q * 2) * r, u < 0.45 ? -1 : 1, 0.84, { wing: W }); }
    else if (t < E.go) put(p[0], p[1], 1, 0.84, { peck: pecks(t, E.peck2), fat: 0.8 * seg(t, E.back + 0.4, E.peck2[5]) });
    else { const k = t - E.go; put(p[0] - 62 * k, p[1] - 30 * k - 26 * k * k, -1, 0.84, { wing: W, fat: 0.8, grain: true, a: 1 - seg(k, 0.6, 1) }); } }
  if (c.id === "nap") { const E = NAP; if (c.zz > 0) { const n = A.H(13.6, -63.6), r = (2.1 + 2.5 * (0.5 - 0.5 * (c.breath || 0))) * c.zz; g.fillStyle = "rgba(214,236,255,0.5)"; g.strokeStyle = "rgba(238,248,255,0.95)"; g.lineWidth = 0.9; g.beginPath(); g.arc(n[0] + r * 0.9, n[1] + 0.4, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(n[0] + r * 0.55, n[1] - r * 0.4, r * 0.2, 0, TAU); g.fill(); }
    if (!c.fled) for (let i = 0; i < 3; i++) { const s = E.land[i], k = smooth(seg(t, s - 0.75, s)); if (k <= 0) continue; const p = i < 2 ? perch(A, a, i) : [8.4, -19.6 - py - (c.breath || 0) * 0.5], on = t >= s, fc = i === 1 ? -1 : 1, al = t > E.wake; put(lerp(p[0] + (i === 1 ? 80 : i ? 92 : -84), p[0], k), lerp(p[1] - 74, p[1], k) + 6 * sin(PI * k), fc, 0.8, { wing: on ? null : sin(A.an * 40 + i), peck: on && !al ? pecks(t, NP[i]) : 0, fat: seg(t, s + 1, s + 5.5), a: min(1, k * 6) }); } }
  for (const b of L) { const o = b[4]; bird(g, b[0], b[1], b[2], b[3], { ...o, a: (o.a ?? 1) * e }); } a.birds = L.filter((b) => (b[4].a ?? 1) > 0.3).map((b) => ({ x: b[0], y: b[1] + py, z: b[3] }));
}
/* 跑起来追在后面的麻雀：画在人后面 */
export function flockFx(g, a, cam) { if (a.flock) a.flock.forEach((b, i) => bird(g, b.x - cam, b.y, b.m, b.z, { wing: b.dive > 0.7 ? 0.9 : sin(a.an * 38 + i * 2), peck: 0.45 * (b.dive || 0), grain: i === 0, a: seg(b.t, 0, 0.25) })); }
/* 散了：各飞各的，越飞越淡 */
function fleeFx(g, q, k) { const t = q.t, v = 76 + 26 * rnd(q.i, q.s), x = q.x + q.m * v * t, y = q.y - (58 + 24 * rnd(q.i, 3)) * t - 70 * t * t; bird(g, x, y, q.m, q.z, { wing: sin(t * 44 + q.i * 2), a: 1 - seg(k, 0.55, 1) }); }
/* 撒出去的一把种子：贴着身前低低的一道弧，落地就停 */
function seedFx(g, q, k) { const L = [], t = q.t; for (let i = 0; i < 6; i++) { const u = min(1, t / (0.34 + 0.02 * i)), x = q.x + q.f * (4 + landX(i, q.s)) * u + q.d * 0.06 * u, y = lerp(q.y - 1.5 * (i % 3), q.gy - 0.6, u * u) - 5 * sin(PI * u); L.push([x, y, i + 7 * u, 1.3]); } fade(g, 1 - seg(k, 0.72, 1), () => { grains(g, HULL, L.map(([x, y, r, s]) => [x, y, r, s + 0.6])); grains(g, "#e9c878", L); }); }
/* 刚冒头的小麦苗：两片叶子，只到脚踝 */
const budPic = () => pic("bud", 16, 14, 4, (g) => { g.translate(8, 13); g.lineCap = "round"; for (const [c, w] of [["#2c4f22", 3.3], ["#7fae52", 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, -5, -4.6, -7.4); g.moveTo(0, 0); g.quadraticCurveTo(0.2, -6, 3.8, -9.4); g.stroke(); } });
function budFx(g, q) { const t = q.t - q.d; if (t <= 0) return; const z = (0.72 + 0.26 * rnd(q.s, 2)) * out(seg(t, 0, 0.35)); fade(g, 0.92 * (1 - seg(q.t, q.T - 0.6, q.T)), () => g.drawImage(budPic(), q.x - 8 * z, q.gy + 1.4 - 13 * z, 16 * z, 14 * z)); }
/* 跑的时候从蓑衣里掉下来的麦粒：落地轻轻一蹦 */
function dropFx(g, q, k) { const L = []; for (let i = 0; i < 2; i++) { const t = max(0, q.t - 0.05 * i), T = 0.34, h = q.gy - q.y, y = t < T ? q.y + h * (t / T) ** 2 : q.gy - 5 * max(0, sin(PI * (t - T) / 0.16)) * (t < T + 0.16 ? 1 : 0); L.push([q.x + (q.vx + (i ? 24 : -18)) * min(t, T + 0.1), y - 1, q.s + t * 9, 1.8]); } fade(g, 1 - seg(k, 0.7, 1), () => { grains(g, HULL, L.map(([x, y, r, s]) => [x, y, r, s + 0.7])); grains(g, "#f4b52e", L); }); }
/* 麦壳：薄薄一片，飘着往下落 */
function huskFx(g, q, k) { const t = q.t, x = q.x + q.vx * (1 - Math.exp(-4 * t)) * 0.3 + 2 * sin(t * 9 + q.s), y = min(q.gy - 1, q.y + q.vy * t * (1 - k) + 34 * t * t + 6 * t); g.save(); g.translate(x, y); g.rotate(t * 5 + q.s); fade(g, 0.95 * (1 - seg(k, 0.6, 1)), () => { g.fillStyle = "#fff3cf"; g.beginPath(); g.ellipse(0, 0, 2.3, 0.5 + 0.7 * abs(sin(t * 8 + q.s)), 0, 0, TAU); g.fill(); }); g.restore(); }
/* 麻雀啄下来的渣 */
function crumbFx(g, q, k) { const L = []; for (let i = 0; i < 2; i++) { const t = q.t; L.push([q.x + q.f * (i ? 16 : -12) * t, min(q.gy - 1, q.y - 22 * t + 230 * t * t), q.s + i + t * 8, 1.35]); } fade(g, 1 - seg(k, 0.6, 1), () => { grains(g, HULL, L.map(([x, y, r, s]) => [x, y, r, s + 0.55])); grains(g, "#ffe486", L); }); }
/* 磨下来的石粉：灰的 */
function filingFx(g, q, k) { const t = q.t; fade(g, 0.8 * (1 - k), () => { g.fillStyle = "#c9ced8"; g.beginPath(); for (let i = 0; i < 4; i++) { const x = q.x - q.f * (2 + 8 * rnd(i, q.s)) * t * 2, y = q.y + 8 * (rnd(i, 4) - 0.5) + 14 * t + 120 * t * t, r = 0.9 * (1 - 0.5 * k); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); }); }
/* 镰刀柄插进地里：扬一点土 */
function dustFx(g, q, k) { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, u = out(k); shine(g, "#c8a878", q.x + s * (3 + (6 + 3 * i) * u), q.gy - 2 - 5 * u, 5 + 3 * u, 0.5 * (1 - k)); } }
export const MOVE_FX = { flee: fleeFx, seed: seedFx, bud: budFx, drop: dropFx, husk: huskFx, crumb: crumbFx, filing: filingFx, dust: dustFx, sheaf: sheafFx };
export const MOVE_LOW = ["sheaf", "bud", "dust", "drop"], MOVE_TOP = ["seed", "flee", "husk", "crumb", "filing"]; /* 人后面的、人前面的 */
