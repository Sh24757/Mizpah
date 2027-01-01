/* 皮肤「熔岩」（岩心）站着、走路、跑步的小动作（2027-01-01，站长：「给熔岩补小动作」）。只管画，不碰判定、移速、出招时间。
   记在 o.lavafx（a）里，lava-yanxin-fx.js 的 tick 每帧叫一次 lavaMoves；看它的有：holds.js 的 "yanxin-lava"（手和石剑）、lavaPose（腿和头）、lava-yanxin.js（表情、手边的东西 lavaHold）。
     站着轮流：yawn 伸个懒腰打哈欠，冒一口热气 / brush 石剑往地上一插，拍掉肩上的石渣 / beard 挠挠胡子，掉两颗火星 / sit 站久了：石剑插到身后，跺一脚，地上裂开一条小缝，盘腿坐下就着火烤红薯，掰开烫手，吹一吹咬一口。
     走：石剑扛在肩上，又沉又慢，一步一个暗红的脚印，慢慢冷成黑的。跑：石剑拖在身后，划出一溜火星，碎石跟着蹦。
   出手、闪避、挨打、强化、恒定的时候马上停；安稳 0.7 秒再开始。旁边 260 以内有对手就不坐下。
   别弄混的（这些有别的意思，小动作一概不碰）：身上裂缝亮多高 = 不动如岩；剑上亮的那段 = 强化还剩几秒；脚边的小石子往上浮 = 大招好了；绕身碎石 = 护盾；白汽从剑上冒 = 后摇。所以这里的碎石是冷的、贴着地蹦一下就落；脚印、地缝又小又暗，地缝只有十几步宽，强化炸开的那道是一整片亮的。 */
import { glow, rock, palOf } from "./lava-yanxin-fx.js?v=1798835444";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const rnd = (i, s = 0) => { const v = sin(i * 91.7 + s * 47.3 + 2.1) * 43758.5; return v - Math.floor(v); };

/* ---------- 站着的小动作 ----------
   T 多长，up 伸手、收手要多久；plant 石剑先插在哪（front 身前，back 身后），插好了前手（hand）才空出来；off 后手。手的坐标跟 holds.js 一样，脚底是 0 */
const ACTS = {
  yawn: { T: 3.3, up: 0.45, off: [-26, -52], lean: -4, head: -0.12 },
  brush: { T: 3.7, up: 0.62, plant: "front", hand: [-15, -60], lean: 0, head: 0.06 },
  beard: { T: 3.5, up: 0.62, plant: "front", hand: [12, -51], lean: 1, head: 0.05 },
  sit: { T: 13.2, up: 0.72, plant: "back", hand: [22, -26], off: [13, -27], lean: 7, head: 0.12 }
};
const ORDER = ["yawn", "brush", "beard", "sit"];
export const moves0 = (an) => ({ run: 1, go: 0, step: 0, moving: 0, soft: 0, idle0: 0, act: null, acts: -1, at: an + 0.9, busy: -9, sit: 0, stomp: 0, headA: 0, lean: 0, feet: 0, look: 0, lookY: 0, mood: null, seatX: 0 });
const BUSY = new Set(["attack", "skill", "dodge", "hurt", "stun", "plunge", "aim", "ko", "dead", "chase"]);

const PAT = [0.95, 1.45, 1.95], ITCH = [0.75, 2.7], DROPS = [1.25, 2.05]; /* 拍几下、挠到几时、哪两下掉火星 */
/* 烤红薯的时间表：跺脚、坐下、烤、掰开、烫手倒来倒去、吹、咬两口 */
const EAT = { stomp: 0.98, sit: 1.25, roast: 1.9, snap: 5.1, toss: 5.45, blow: 7.3, bite: [8.5, 10.1], done: 11.9 };
export const FIRE = 31; /* 地缝离人多远 */
/* 两半红薯：烫得在两只手之间倒来倒去。返回离手多高 */
const hop = (t, n) => { const u = (t - EAT.toss) / 0.42 + n * 0.5; return t > EAT.toss && t < EAT.blow - 0.1 ? abs(sin(PI * u)) * 13 * (1 - 0.35 * seg(t, EAT.toss + 0.8, EAT.blow)) : 0; };

/* 忍斗里光往里、往外走的时候，状态还是站着（vx 是 0），人在滑：也算走路 */
export const paces = (o) => o.st === "idle" && o.ground !== false && abs(o.vz || 0) > 12;
/* n = R.st()：near 最近的对手多远、emp、con；add、say 是 tick 里的 */
export function lavaMoves(o, a, n, dt, down, add, say) {
  const f = o.face || 1, to = (k, v, r) => { a[k] += (v - a[k]) * (1 - Math.exp(-dt / r)); if (abs(a[k] - v) < 0.002) a[k] = v; }, air = o.ground === false, near = n.near ?? 9999;
  if (BUSY.has(o.st) || down || n.emp || n.con > 0) a.busy = a.an;
  /* 走、跑：推得轻、刚起步、倒着退都是走。忍斗里还有前后走（vz） */
  const vx = o.vx || 0, v = Math.hypot(vx, o.vz || 0), pace = paces(o), mv = (o.st === "run" || pace) && v > 12, back = mv && vx * f < -12; a.moving = mv ? a.moving + dt : 0; if (mv && a.moving <= dt * 1.5) a.soft = a.idle0 > 0.2 ? 0.2 : 0; a.idle0 = o.st === "idle" && !air && !pace ? a.idle0 + dt : 0;
  const walk = mv && (back || v < 105 || a.moving < a.soft); if (mv) to("run", walk ? 0 : 1, 0.1); else if (o.st !== "run") a.run = o.st === "idle" ? 0 : 1; to("go", mv ? 1 : 0, mv ? 0.09 : 0.05);
  const p0 = a.step; if (mv) a.step += lerp(clamp(v * 0.096, 5.2, 9.6), 11.4, a.run) * dt * (back ? -1 : 1);
  if (mv && !air && !down && Math.floor(p0 / PI) !== Math.floor(a.step / PI)) {
    a.feet++; if (walk) { add("foot", 1.7, { x: o.x + f * (back ? -4 : 9), y: o.y + (a.feet % 2 ? 2.4 : 0.2), f }); if (a.moving > 0.15) say("foot" + a.feet % 2); }
    else { add("hop", 0.52, { x: a.tip ? a.tip[0] : o.x - f * 34, dir: -(Math.sign(vx) || f) }); say("drag"); }
  }
  /* 站着 */
  const calm = o.st === "idle" && !air && !pace && a.an - a.busy > 0.7; if (o.st !== "idle" || air || pace) a.act = null; else if (!calm && a.act) a.act.end = true; if (!calm) a.at = a.an + 0.9;
  if (a.act && a.act.id === "sit" && near < 220) a.act.end = true;
  if (!a.act && calm && a.an >= a.at) { let i = (a.acts + 1) % ORDER.length; if (ORDER[i] === "sit" && near < 260) i = 0; a.acts = i; a.act = { id: ORDER[i], t: 0, w: 0, s: a.feet }; }
  const c = a.act, d = c && ACTS[c.id]; let sit = 0, stomp = 0, lx = 0, ly = 0, mood = null, tilt = d ? d.head : 0;
  if (c) {
    const t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x, go = !(c.end || t > d.T - d.up), ease = (k, p, r = 0.05) => { const e = 1 - Math.exp(-dt / r); c[k] = c[k] ? [lerp(c[k][0], p[0], e), lerp(c[k][1], p[1], e)] : p; }; c.w = clamp(c.w + (go ? dt : -dt) / (calm ? d.up : 0.14), 0, 1); c.plant = d.plant; c.lean = d.lean; if (!c.hand && d.hand) c.hand = d.hand; if (!c.off && d.off) c.off = d.off;
    if (d.plant && go && at(d.up * 0.5)) { say("plant"); add("thud", 0.45, { x: o.x + f * (d.plant === "back" ? -28 : 22) }); }
    if (c.id === "yawn") { const big = smooth(seg(t, 0.35, 0.9)) * (1 - smooth(seg(t, 1.9, 2.3))); ease("off", [lerp(-20, -31, big) + 0.9 * sin(t * 19) * big, lerp(-40, -58, big)], 0.06); c.lean = -4 - 3 * big; tilt = -0.12 - 0.24 * big; mood = t > 0.3 && t < 2.15 ? "yawn" : t < 2.9 ? "rest" : null; c.open = big; if (at(0.35) && go) say("yawn"); if (at(1.5) && go) { say("breath"); for (let i = 0; i < 5; i++) add("breath", 1.3, { x: o.x + f * 11, y: o.y - 62, f: f * (1.25 - 0.17 * i), d: i * 0.08, rise: 5 + 5 * (i % 3) }); } }
    else if (c.id === "brush") { let p = 0; for (const s of PAT) { p = max(p, sin(PI * seg(t, s - 0.16, s + 0.14))); if (at(s) && go) { say("pat"); c.pats = (c.pats || 0) + 1; for (let i = 0; i < 3; i++) add("crumb", 0.85, { x: o.x - f * (13 + 3 * i), y: o.y - 60, vx: -f * (26 + 22 * i + 9 * c.pats), vy: -52 - 16 * i, r: 2.2 + 0.7 * ((i + c.pats) % 3) }); } } ease("hand", [-16, -63 + 8 * p], 0.03); c.pat = PAT.filter((s) => t >= s).length; tilt = 0.06 + 0.05 * p; lx = -0.9 * (1 - seg(t, 2.3, 2.6)); ly = 0.5; mood = t > 2.35 && t < 3 ? "smile" : null; }
    else if (c.id === "beard") { const k = seg(t, ITCH[0], ITCH[0] + 0.1) * (1 - seg(t, ITCH[1] - 0.1, ITCH[1])); ease("hand", [12 + 1.7 * sin(t * 19) * k, -51 + 1.5 * cos(t * 19) * k], 0.025); DROPS.forEach((s, i) => { if (at(s) && go) { say("ember"); add("ember", 1.2, { x: o.x + f * (13 + i), y: o.y - 50, vx: f * (i ? -10 : 15), m: i }); } }); for (let s = 0.8; s < 2.6; s += 0.32) if (at(s) && go) say("scratch"); const wow = t > DROPS[1] + 0.35; tilt = lerp(0.04 + 0.05 * sin(t * 9.5) * k, 0.24, smooth(seg(t, 2.35, 2.55)) * (1 - seg(t, 2.95, 3.15))); ly = wow ? 0.9 : 0; lx = wow ? 0.3 : 0; mood = k > 0.5 && !wow ? "rest" : null; }
    else {
      const E = EAT; stomp = go ? smooth(seg(t, 0.62, 0.86)) * (1 - seg(t, 0.9, E.stomp)) : 0; sit = go && t > E.sit ? 1 : 0;
      if (at(E.stomp) && go) { a.seatX = o.x; c.fire = add("fire", 60, { x: o.x + f * FIRE, f, end: 1e9 }); add("thud", 0.5, { x: o.x + f * 16 }); say("stomp"); } if (at(E.sit + 0.16) && go) say("sit"); if (c.fire) { c.fire.T = c.fire.t + 1; c.fire.end = go && t < d.T - 1.1 ? 1e9 : min(c.fire.end, c.fire.t); if (c.fire.end < 1e9) c.fire.T = c.fire.end + 0.7; }
      for (let s = E.roast; s < E.done; s += 0.9) if (at(s) && go) say("fire");
      const near0 = [22, -26], up = smooth(seg(t, E.snap - 0.5, E.snap - 0.15)), blow = smooth(seg(t, E.blow, E.blow + 0.25)) * (1 - seg(t, E.done - 0.2, E.done)), h0 = hop(t, 0), h1 = hop(t, 1); let H = [lerp(near0[0], 22, up), lerp(near0[1] + 1.2 * sin(t * 2.2), -31, up)], B = [lerp(13, 16, up), lerp(-27, -29, up)];
      if (t > E.toss && t < E.blow) { H = [22, -31 + 3.2 * (1 - h0 / 13)]; B = [16, -28 + 3 * (1 - h1 / 13)]; } if (t >= E.blow) { let e = 0; for (const s of E.bite) e = max(e, smooth(seg(t, s - 0.25, s)) * (1 - smooth(seg(t, s + 0.16, s + 0.5)))); H = [lerp(22, lerp(20, 17, e), blow), lerp(-31, lerp(-37, -41, e), blow)]; c.near = e; }
      ease("hand", H, t > E.toss && t < E.blow ? 0.025 : 0.06); ease("off", B, 0.05);
      if (at(E.snap) && go) { say("snap"); for (let i = 0; i < 3; i++) add("breath", 0.9, { x: o.x + f * 22, y: o.y - 34, f: f * 0.2, d: i * 0.06, up: 1 }); } for (let i = 0; i < 8; i++) if (at(E.toss + 0.21 * (i + 1)) && go && t < E.blow) say("toss" + i % 2); for (const s of [E.blow + 0.3, E.blow + 0.72]) if (at(s) && go) { say("blow"); for (let i = 0; i < 2; i++) add("breath", 0.6, { x: o.x + f * 15, y: o.y - 40, f: f * 1.1, d: i * 0.05, sm: 1 }); } for (const s of E.bite) { if (at(s) && go) { say("bite"); c.ate = (c.ate || 0) + 1; } for (let i = 1; i < 5; i++) if (at(s + 0.1 + 0.24 * i) && go) say("chew"); }
      const chew = E.bite.some((s) => t > s + 0.16 && t < s + 1.25), hot = t > E.toss && t < E.blow - 0.1, sniff = smooth(seg(t, 3.4, 3.8)) * (1 - smooth(seg(t, 4.4, 4.7)));
      tilt = t < E.sit ? 0.22 * seg(t, 0.7, 0.9) : hot ? -0.04 + 0.05 * sin(t * 15) : t > E.blow && t < E.bite[0] - 0.2 ? 0.1 : chew ? 0.02 + 0.035 * sin(t * 13) : 0.16 + 0.1 * sniff; c.lean = 7 - (hot ? 6 : 0) + 3 * sniff; lx = 0.3; ly = t > E.stomp - 0.3 && !chew ? 0.9 : 0; mood = t < E.sit + 0.3 ? null : hot ? "hot" : t > E.blow && t < E.bite[0] - 0.15 ? "blow" : E.bite.some((s) => t > s - 0.25 && t <= s + 0.16) ? "bite" : chew ? "chew" : sniff > 0.4 || t > E.bite[1] + 1.25 ? "smile" : null; c.hot = hot; c.hop = [h0, h1];
    }
    if (!go && c.w <= 0) { a.act = null; a.at = a.an + 1.1 + 0.9 * abs(sin(a.an * 7.3)); }
  }
  if (!a.act) for (const q of a.fx) if (q.k === "fire" && q.end > q.t) { q.end = q.t; q.T = q.t + 0.7; } /* 一起身，地缝就冷了合上 */
  to("sit", sit, sit ? 0.1 : 0.07); if (o.st !== "idle" || pace) a.sit = 0; a.stomp = stomp;
  const w = c ? smooth(c.w) : 0; to("headA", o.st === "idle" && !pace ? w * tilt : 0, 0.07); to("look", lx * w, 0.05); to("lookY", ly * w, 0.05); a.mood = w > 0.4 ? mood : null;
}

/* 身体姿势：跺脚、盘腿坐、走、跑（腿、身子高低、头）。交给 rig.js 盖在原来的姿势上 */
export function lavaPose(o) {
  const a = o.lavafx; if (!a || !o._lava || o.ground === false) return null;
  const pace = paces(o); if (o.st === "idle" && !pace) { const s = smooth(a.sit), u = a.stomp, head = -a.lean * 0.45 + a.headA; if (s < 0.01 && u < 0.01) return a.headA ? { head } : null; /* 盘腿：大腿往前平放，小腿折回来 */
    const fl = [lerp(D - 0.6, -0.12, u), lerp(D + 0.1, D - 0.3, u)], q = { head, fl1: lerp(fl[0], 0.16, s), fl2: lerp(fl[1], PI + 0.06, s) }; if (s > 0.01) { q.bl1 = lerp(D + 0.6, 0.1, s); q.bl2 = lerp(D + 0.4, PI - 0.04, s); } return q; }
  if (o.st !== "run" && !pace) return null; const r = a.run, leg = (p) => { const th = D - 0.05 - 0.5 * sin(p); return [th, th + 0.1 + 0.66 * max(0, cos(p)) ** 1.5]; }, big = (p) => { const th = D - 0.14 - 0.78 * sin(p); return [th, th + 0.2 + 1.15 * max(0, cos(p - 0.2))]; };
  const mix = (p) => { const u = leg(p), w = big(p); return [lerp(u[0], w[0], r), lerp(u[1], w[1], r)]; }, [fl1, fl2] = mix(a.step), [bl1, bl2] = mix(a.step + PI);
  const low = 13 * max(sin(fl1) + sin(fl2), sin(bl1) + sin(bl2)), hit = (1 - abs(sin(a.step))) ** 2; /* 踩在地上的那只脚正好贴着地 */ return { fl1, fl2, bl1, bl2, y: 25.6 - low - r * 2.2 * smooth(seg(abs(sin(a.step)), 0.6, 1)), head: -a.lean * 0.45 + lerp(0.02 + 0.05 * hit, 0.04, r) };
}

/* ---------- 画 ---------- */
/* 红薯。half：1 前一半、-1 后一半，掰开的那面是黄的；ate 咬了几口 */
const SKIN = ["#8d3f55", "#b5657a", "#5f2639"], MEAT = ["#f6a92c", "#ffd772", "#d97a1c"], INK = "#1f1015";
function yam(g, x, y, rot, half = 0, ate = 0, s = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = "round"; g.beginPath(); if (!half) { g.moveTo(-9, 0.6); g.quadraticCurveTo(-5, -5.4, 2, -4.8); g.quadraticCurveTo(7, -4, 9, -0.4); g.quadraticCurveTo(5, 4.8, -1, 4.6); g.quadraticCurveTo(-6, 4.4, -9, 0.6); } else { const k = 1 - 0.32 * ate; g.moveTo(6.6, 0.3); g.quadraticCurveTo(3, 4.9, -2.6 * k - 0.6, 4.4); g.lineTo(-3.4 * k, 1.4); g.lineTo(-2.4 * k, -1.2); g.lineTo(-3 * k, -4.6); g.quadraticCurveTo(4, -5, 6.6, 0.3); } g.closePath();
  g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); g.fillStyle = SKIN[0]; g.fill(); g.save(); g.clip(); g.fillStyle = SKIN[1]; g.fillRect(-10, -6, 20, 3.4); g.fillStyle = SKIN[2]; g.fillRect(-10, 2.6, 20, 4); if (half) { g.fillStyle = MEAT[0]; g.beginPath(); g.moveTo(-8, -7); g.lineTo(0.9, -7); g.quadraticCurveTo(2.7, 0, 0.7, 7); g.lineTo(-8, 7); g.closePath(); g.fill(); g.fillStyle = MEAT[1]; g.beginPath(); g.ellipse(-1.5, 0, 1.5, 3.1, 0, 0, TAU); g.fill(); } g.restore(); if (!half) { g.strokeStyle = SKIN[2]; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-4, -2); g.lineTo(-2, -1.2); g.moveTo(2, 1.2); g.lineTo(4.4, 1.6); g.stroke(); } g.restore();
}
/* 手边的东西，跟着人一起画：fh 前手、bh 后手 */
/* 盘着的腿：叠在下摆前面，不然全被衣服盖住，看着像蹲着。gy 地面在人的坐标里多高 */
function crossed(g, P, e, gy) { const y = gy - 4.6, K = [18.6, y - 0.6]; fade(g, smooth(seg(e, 0.55, 0.95)), () => { g.lineCap = g.lineJoin = "round"; for (const [L, c, w] of [[[[-7, y + 0.6], [6, y + 0.4]], P.rock[3], 8.4], [[[2, y - 3.4], K, [5, y + 1]], P.cloth, 7.8]]) { g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = P.line; g.lineWidth = w + 2.2; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.strokeStyle = P.line; g.lineWidth = 10.6; g.beginPath(); g.moveTo(4.4, y + 0.6); g.lineTo(-1.6, y); g.stroke(); g.strokeStyle = P.rock[2]; g.lineWidth = 8.4; g.stroke(); g.strokeStyle = P.gold[2]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(7.2, y - 3.2); g.lineTo(6.6, y + 4.4); g.stroke(); }); }
export function lavaHold(g, a, P, fh, bh, py = 0) {
  const c = a && a.act; if (!c) return;
  if (c.id === "brush") { for (let i = c.pat || 0; i < 3; i++) for (let j = 0; j < 2; j++) rock(g, P, -8.4 - 3.4 * i + 1.6 * j, -59.6 + 1.5 * i - 2.6 * j, 2.3 - 0.4 * j, i * 2 + j, seg(c.t, 0.05, 0.3), i + j, false); return; } /* 肩上积的石渣，拍一下少一撮 */
  if (c.id !== "sit") return; const E = EAT, t = c.t, e = smooth(a.sit); crossed(g, P, a.sit, 0.6 - py); if (t < E.roast - 0.35 || e < 0.4) return;
  if (t < E.snap) { /* 串在一根石签子上烤，慢慢转 */ const u = smooth(seg(t, E.snap - 0.5, E.snap - 0.15)), k = smooth(seg(t, E.roast - 0.35, E.roast)) * e, x = lerp(fh[0] + 9.5, fh[0] + 1, u), y = lerp(fh[1] + 5, fh[1] - 2, u); fade(g, k, () => { fade(g, 1 - u, () => { for (const [q, w] of [[P.line, 3.4], [P.rock[1], 1.6]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(fh[0] - 3, fh[1] - 1.8); g.lineTo(x + 10, y + 3.8); g.stroke(); } g.fillStyle = "#e6b388"; }); yam(g, x, y, 0.34 + 0.12 * sin(t * 2.4)); }); for (let i = 0; i < 2; i++) { const v = (t * 0.55 + i * 0.5) % 1; glow(g, P.smoke, x + 3 * sin(v * 6 + i * 2), y - 6 - 17 * v, 3.4 + 3 * v, 0.42 * k * sin(PI * v) * seg(t, 2.6, 3.4)); } return; }
  if (t > E.done) return; const h = c.hop || [0, 0], n = c.ate || 0, cold = seg(t, E.blow, E.done); fade(g, e, () => { yam(g, bh[0] + 1, bh[1] - 4 - h[1], -0.5 - h[1] * 0.06, -1, 0, 0.95); if (n < 2) yam(g, fh[0] + 0.6, fh[1] - 3.6 - h[0], 0.25 + h[0] * 0.07, 1, n); });
  for (let i = 0; i < 3; i++) { const v = (t * 0.8 + i / 3) % 1, p = i % 2 ? bh : fh; glow(g, P.smoke, p[0] + 2.4 * sin(v * 6 + i * 2), p[1] - 9 - h[i % 2] - 15 * v, 3 + 3 * v, 0.5 * (1 - 0.7 * cold) * e * sin(PI * v)); }
}
/* 走路的脚印：一小块暗红的鞋底，慢慢冷成黑的 */
function footFx(g, q, k, P) { const hot = (1 - smooth(seg(k, 0.06, 0.6))) * 0.85, e = min(1, q.t / 0.06) * (1 - smooth(seg(k, 0.68, 1))); g.save(); g.translate(q.x, q.y); g.scale(q.f, 1); const sole = (s) => { g.beginPath(); g.ellipse(2.4, 0, 6.2 * s, 2.1 * s, 0, 0, TAU); g.ellipse(-5.6, 0, 2.9 * s, 1.7 * s, 0, 0, TAU); g.fill(); }; fade(g, e * 0.9, () => { g.fillStyle = P.line; sole(1.15); g.fillStyle = P.lava[3]; fade(g, 0.25 + 0.75 * hot, () => sole(0.9)); fade(g, hot * 0.62, () => { g.fillStyle = P.lava[0]; sole(0.56); }); }); g.restore(); }
/* 跑起来跟着蹦的碎石：冷的，贴着地蹦两下 */
function hopFx(g, q, k, P) { for (let i = 0; i < 3; i++) { const u = q.t / (0.4 + 0.05 * i), h = u < 0.62 ? sin(PI * u / 0.62) * (8 + 3 * i) : u < 1 ? sin(PI * (u - 0.62) / 0.38) * 2.6 : 0; rock(g, P, q.x + q.dir * (4 + 16 * min(u, 1) * (0.5 + 0.4 * i)), q.gy - 1 - h, 2.1 + 0.8 * rnd(i, q.s), q.t * (9 - 5 * i), 1 - seg(k, 0.72, 1), i + q.s, false); } }
/* 拍下来的石渣 */
function crumbFx(g, q, k, P) { const t = q.t, y = q.y + q.vy * t + 300 * t * t, land = y >= q.gy - 1; rock(g, P, q.x + q.vx * min(t, 0.62), min(y, q.gy - 1), q.r, land ? 1 : t * 9, 1 - seg(k, 0.75, 1), q.s, false); }
/* 一颗火星掉下来，落地一闪就灭 */
function emberFx(g, q, k, P) { const t = q.t, x = q.x + q.vx * min(t, 0.6) + 1.6 * sin(t * 9), y = min(q.gy + 1, q.y + 26 * t + 92 * t * t), land = y >= q.gy, e = land ? 1 - seg(k, 0.68, 1) : 1; glow(g, P.lava[0], x, y, land ? 7 : 6, 0.7 * e, land ? 0.4 : 1); g.fillStyle = P.lava[1]; fade(g, e, () => { g.beginPath(); g.arc(x, y, land ? 1.1 : 1.7, 0, TAU); g.fill(); g.fillStyle = P.lava[2]; g.beginPath(); g.arc(x, y, 0.8, 0, TAU); g.fill(); }); }
/* 一口热气：从嘴边往前飘，带一点红 */
function breathFx(g, q, k, P) { const t = q.t - q.d; if (t <= 0) return; const u = clamp(t / (q.T - q.d), 0, 1), s = q.sm ? 0.5 : 1, x = q.x + q.f * (q.up ? 4 : 30) * out(u) * (q.sm ? 0.5 : 1), y = q.y - (q.up ? 24 : q.rise || 9) * u * s + 2 * sin(u * 6 + q.d * 30), r = (2.8 + 4.6 * out(u)) * s; fade(g, sin(PI * min(1, u * 0.9 + 0.1)), () => { glow(g, P.lava[1], x, y, r * 1.5, 0.4 * (1 - u)); glow(g, P.smoke, x, y, r * 1.35, 0.7); fade(g, 0.28 * (1 - u), () => { g.fillStyle = P.smoke; g.beginPath(); g.arc(x, y, r * 0.5, 0, TAU); g.fill(); }); }); }
/* 剑插进地里、跺脚：扬一点土 */
function thudFx(g, q, k, P) { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, u = out(k); glow(g, P.rock[1], q.x + s * (4 + (7 + 3 * i) * u), q.gy - 2 - 5 * u, 5 + 3 * u, 0.5 * (1 - k), 0.7); } for (let i = 0; i < 2; i++) rock(g, P, q.x + (i ? 1 : -1) * (5 + 13 * k), q.gy - 1 - 9 * sin(PI * min(1, k * 1.3)) , 1.7, k * 6, 1 - k, i, false); }
/* 烤红薯的小地缝：又短又暗，里面几点小火苗 */
const CRACK = [[-9, 0.5], [-5, -1.1], [-1.5, 1], [3, -0.8], [8.5, 0.6]];
function fireFx(g, q, k, P) {
  const open = out(min(1, q.t / 0.16)), e = 1 - seg(q.t, q.end, q.end + 0.6), y = q.gy + 2.4, L = CRACK.map(([x, d]) => [q.x + x * open * q.f, y + d]), draw = (c, w, a) => fade(g, a, () => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); });
  glow(g, P.glow, q.x, y - 3, 17, 0.34 * e, 0.5); draw(P.line, 4.4, min(1, e * 2)); draw(P.lava[3], 2.5, min(1, e * 2)); draw(P.lava[0], 1.5, 0.85 * e);
  for (let i = 0; i < 3; i++) { const x = q.x + (i - 1) * 4.6 * q.f, h = (i === 1 ? 8 : 5.4) * (0.78 + 0.22 * sin(q.t * (11 + 3 * i) + i * 2)) * e * seg(q.t, 0.1, 0.4), w = 1.9 + (i === 1 ? 0.5 : 0), s = 1.1 * sin(q.t * 9 + i); if (h < 1) continue; for (const [c, m] of [[P.lava[0], 1], [P.lava[1], 0.55]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w * m, y); g.quadraticCurveTo(x - w * m, y - h * m * 0.5, x + s * m, y - h * m); g.quadraticCurveTo(x + w * m, y - h * m * 0.5, x + w * m, y); g.fill(); } }
}
export const MOVE_FX = { foot: footFx, hop: hopFx, crumb: crumbFx, ember: emberFx, breath: breathFx, thud: thudFx, fire: fireFx };

/* 跑：剑尖后面一溜火星，贴着地 */
export function dragFx(g, a, o, P) {
  const k = a.go * a.run; if (k < 0.3 || (o.st !== "run" && !paces(o)) || o.ground === false || !a.tip || a.tip[1] < a.gy - 12) return; const s = -(Math.sign(o.vx || 0) || o.face || 1); g.save(); g.lineCap = "round"; for (let i = 0; i < 7; i++) { const u = (a.an * (2.7 + 0.23 * i) + i / 7) % 1, r = 20 + 9 * (i % 3), x = a.tip[0] + s * (3 + r * u), y = a.gy - 1 - sin(PI * u) * (4 + 3.4 * ((i * 2) % 3)), d = 3.4 * (1 - 0.5 * u); g.globalAlpha = k * (1 - u * u); g.strokeStyle = i % 3 ? P.lava[1] : P.lava[2]; g.lineWidth = i % 3 ? 1.5 : 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * d, y + (0.5 - u) * 2.6); g.stroke(); } g.restore();
}
