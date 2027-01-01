/* 皮肤「追星」（西蒙）站着、走路、跑步的小动作（2027-01-01，站长：「给追星补小动作」）。只管画，不碰判定、移速、出招时间。
   记在 o.starfx（a）里，star-ximeng-fx.js 的 tick 每帧叫一次 starMoves；看它的有：holds.js 的 "ximeng-star"（手和弓）、starPose（腿和头）、star-ximeng.js（表情、披风、弓弦、箭筒、手边的东西 starHold）。
     站着轮流：count 抬手一颗颗数星星，有一颗偷偷换了位置，数错了，挠挠头 / pluck 拨三下弓弦，掉几点星光 / palm 一颗小星星落到手心，看一会儿又抛回天上 / sit 站久了坐下，箭筒搁在腿边，抬头看流星，最大的那颗来了闭眼许个愿。
     走：一步踩亮一颗小星，用细线连着，走过就灭。跑：大步跨，披风拖出一小段星河。
     脚边的小星狼还是「大招好了」：站久了趴下打瞌睡，走、跑都跟着（在 star-ximeng-fx.js 里画）。
   出手、闪避、挨打、瞄准、放大招的时候马上停；安稳 0.7 秒再开始。旁边 260 以内有对手就不坐下。
   别弄混的：跳步、二段跳踩的星又大又亮、有一圈环；箭是横着飞的大流星。这里脚下的星又小又淡，天上的流星细细一道，在头顶上面斜着落。 */
import { glow, star, spike, link } from "./star-ximeng-fx.js?v=1798835444";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), pop = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };

/* ---------- 站着的小动作 ----------
   T 多长，up 伸手、收手要多久；pass：弓先换到后手，前手（hand）空出来；lean、head 身子和头往前低多少（负的是抬头）。手的坐标跟 holds.js 一样，脚底是 0 */
const ACTS = {
  count: { T: 3.5, up: 0.3, pass: true, hand: [16, -66], lean: -3, head: -0.2 },
  pluck: { T: 3.3, up: 0.34, lean: 1, head: 0.13 },
  palm: { T: 4.5, up: 0.34, pass: true, hand: [20, -46], lean: 0, head: 0.06 },
  sit: { T: 9.4, up: 0.42, pass: true, hand: [13, -38], lean: -7, head: -0.2 }
};
const ORDER = ["count", "pluck", "palm", "sit"];
export const moves0 = (an) => ({ run: 1, go: 0, step: 0, moving: 0, soft: 0, idle0: 0, act: null, acts: -1, at: an + 0.9, busy: -9, sit: 0, headA: 0, lean: 0, feet: 0, look: 0, lookY: 0, mood: null, vib: 0, pull: 0, seatX: 0, tread: null, doze: 0 });
const BUSY = new Set(["attack", "skill", "dodge", "hurt", "stun", "plunge", "aim", "ko", "dead", "chase"]);

/* 数的五颗星（人的坐标，朝右）。第二颗趁数到最后，偷偷溜到第四颗、第五颗中间 */
const SKY = [[29, -86], [39, -97], [51, -90], [62, -100], [74, -89]], HOP = [68, -77], COUNT = [0.42, 0.66, 0.9, 1.14, 1.42], SLIP = 1.5;
const skyAt = (i, t) => { const p = SKY[i]; if (i !== 1 || t < SLIP) return p; const k = smooth(seg(t, SLIP, SLIP + 0.34)); return [lerp(p[0], HOP[0], k), lerp(p[1], HOP[1], k) - 16 * sin(PI * k)]; };
const PLUCK = [0.62, 1.24, 1.86], LOW = 10; /* LOW：在弓把下面多远的地方拨 */
/* 掉到手心的小星：天上 → 手心（弹一下）→ 抛回去 */
const palmAt = (t) => { if (t < 0.95) { const k = seg(t, 0.15, 0.95); return [lerp(58, 20, k), lerp(-112, -53, k * k)]; } if (t < 3.06) return [20 + 0.8 * sin(t * 2.3), -53 - 7 * abs(sin(PI * seg(t, 0.95, 1.35))) * (1 - seg(t, 0.95, 1.4)) - 1.2 * sin(t * 3) * seg(t, 1.4, 1.8)]; const u = t - 3.06; return [20 + 26 * u, -54 - 108 * u + 42 * u * u]; };
const WISH = 4.3, METEOR = [[1.3, -60, -140, 0], [2.7, -20, -152, 0], [WISH, -70, -146, 1], [5.1, 10, -138, 0], [7.1, -44, -150, 0]];

/* n = R.st()：near 最近的对手多远；add、say 是 tick 里的 */
export function starMoves(o, a, n, dt, down, add, say) {
  const f = o.face || 1, to = (k, v, r) => { a[k] += (v - a[k]) * (1 - Math.exp(-dt / r)); if (abs(a[k] - v) < 0.002) a[k] = v; }, air = o.ground === false;
  if (BUSY.has(o.st) || n.aim || down) a.busy = a.an;
  /* 走、跑：推得轻、刚起步、倒着退都是走。忍斗里还有前后走（vz） */
  const vx = o.vx || 0, v = Math.hypot(vx, o.vz || 0), mv = o.st === "run" && v > 12, back = mv && vx * f < -12; a.moving = mv ? a.moving + dt : 0; if (mv && a.moving <= dt * 1.5) a.soft = a.idle0 > 0.2 ? 0.2 : 0; a.idle0 = o.st === "idle" && !air ? a.idle0 + dt : 0;
  const walk = mv && (back || v < 128 || a.moving < a.soft); if (mv) to("run", walk ? 0 : 1, 0.09); else if (o.st !== "run") a.run = o.st === "idle" ? 0 : 1; to("go", mv ? 1 : 0, mv ? 0.09 : 0.05);
  const p0 = a.step; if (mv) a.step += lerp(clamp(v * 0.1, 6.2, 11), 11.2, a.run) * dt * (back ? -1 : 1);
  if (mv && !air && !down && Math.floor(p0 / PI) !== Math.floor(a.step / PI)) {
    if (walk) { a.feet++; const p = a.tread, q = add("tread", 1.25, { x: o.x + f * (back ? -7 : 9), y: o.y + (a.feet % 2 ? 0.6 : -2.4), from: p && p.t < 0.8 && abs(p.x - o.x) < 90 ? p : null }); a.tread = q; if (a.moving > 0.3) say("tread" + (a.feet * 2 + (a.feet >> 1)) % 6); }
    else if (Math.floor(a.step / PI) % 2 === 0) say("flow");
  }
  /* 站着 */
  const calm = o.st === "idle" && !air && a.an - a.busy > 0.7; if (o.st !== "idle" || air) a.act = null; else if (!calm && a.act) a.act.end = true; if (!calm) a.at = a.an + 0.9;
  if (a.act && a.act.id === "sit" && n.near < 220) a.act.end = true;
  if (!a.act && calm && a.an >= a.at) { let i = (a.acts + 1) % ORDER.length; if (ORDER[i] === "sit" && n.near < 260) i = 0; a.acts = i; a.act = { id: ORDER[i], t: 0, w: 0 }; }
  const c = a.act, d = c && ACTS[c.id]; let sit = 0, lx = 0, ly = 0, mood = null, pull = 0, tilt = d ? d.head : 0; a.vib = max(0, a.vib - dt / 0.55);
  if (c) {
    const t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x, go = !(c.end || t > d.T - d.up), ease = (p, r = 0.05) => { const k = 1 - Math.exp(-dt / r); c.hand = c.hand ? [lerp(c.hand[0], p[0], k), lerp(c.hand[1], p[1], k)] : p; }; c.w = clamp(c.w + (go ? dt : -dt) / (calm ? d.up : 0.12), 0, 1); c.pass = !!d.pass; c.lean = d.lean;
    if (c.id === "count") {
      let i = -1; for (let k = 0; k < 5; k++) if (t >= COUNT[k] - 0.1) i = k; const q = skyAt(max(0, i), t), b = Math.atan2(q[1] + 51, q[0] - 2), tap = i >= 0 ? sin(PI * seg(t, COUNT[i] - 0.06, COUNT[i] + 0.12)) : 0, itch = seg(t, 2.02, 2.16);
      ease(itch > 0 ? [-11.4 + 1.7 * sin(t * 21), -68.4 + 1.5 * cos(t * 21)] : [2 + cos(b) * (18.5 + 2.6 * tap), -51 + sin(b) * (18.5 + 2.6 * tap)], itch > 0 ? 0.045 : 0.04); COUNT.forEach((s, k) => { if (at(s) && go) say("num" + k); }); if (at(SLIP + 0.1) && go) say("slip"); if ((at(2.2) || at(2.52)) && go) say("scratch");
      tilt = t < 1.84 ? -0.3 : lerp(-0.3, 0.1, smooth(seg(t, 1.9, 2.1))) + 0.05 * sin(t * 10) * itch; lx = t < 1.84 ? 0.5 : -0.5 * itch; ly = t < 1.84 ? -0.8 : 0.2; mood = t > 1.66 && t < 2.06 ? "wow" : t >= 2.06 ? "oops" : null;
    } else if (c.id === "pluck") { for (let i = 0; i < 3; i++) { const s = PLUCK[i], k = t < s ? smooth(seg(t, s - 0.24, s - 0.04)) : 1 - seg(t, s, s + 0.03); pull = max(pull, k * (4.4 + i * 0.5)); if (at(s) && go) { a.vib = 1; say("pluck" + i); for (let j = 0; j < (i > 1 ? 4 : 2); j++) add("drop", 0.95 + 0.14 * j, { x: o.x + f * (11 + 3 * j), y: o.y - 50 + 11 * j, vx: f * (-16 + 13 * j + 4 * i), m: j }); } } tilt = 0.13 + 0.03 * sin(t * 5); mood = t > 0.55 && t < 2.7 ? "rest" : t >= 2.7 ? "smile" : null; ly = 0.5; }
    else if (c.id === "palm") { const q = palmAt(t), push = t < 3.06 ? 5 * smooth(seg(t, 2.72, 2.98)) : 5 * (1 - seg(t, 3.06, 3.12)) - 9 * sin(PI * seg(t, 3.06, 3.6)); ease([20, -46 + push + 2 * sin(PI * seg(t, 0.95, 1.12))], 0.03); lx = clamp((q[0] - 9) / 26, -0.2, 0.7); ly = clamp((q[1] + 62) / 16, -0.9, 0.7); tilt = clamp((q[1] + 62) / 90, -0.26, 0.12); mood = t > 1.5 && t < 2.8 ? "smile" : t > 0.5 && t < 1.2 ? "wow" : t > 3.2 ? "smile" : null; if (at(0.2)) say("fall1"); if (at(0.95) && go) say("catch"); if (at(3.08) && go) { say("toss"); add("glint", 0.4, { x: o.x + f * 20, y: o.y - 54, r: 5 }); } if (at(3.86) && go) { say("gleam"); const e = palmAt(3.86); add("glint", 0.6, { x: o.x + f * e[0], y: o.y + e[1], r: 9 }); } }
    else { sit = go ? 1 : 0; if (at(0.2)) { a.seatX = o.x; say("sit"); } if (at(0.42)) say("quiver"); for (const m of METEOR) if (at(m[0]) && go) { add("meteor", m[3] ? 1.15 : 0.85, { x: o.x + f * m[1], y: o.y + m[2], f, big: m[3] }); say(m[3] ? "meteor2" : "meteor1"); }
      const near = METEOR.reduce((m, q) => (t > q[0] && t < q[0] + 0.9 ? (t - q[0]) / 0.9 : m), -1); tilt = -0.36 + (near >= 0 ? 0.07 * (near - 0.3) : 0.02 * sin(t * 1.7)); ease(t > WISH + 0.55 && t < 6.6 ? [9.5, -46] : [13, -38], 0.08); lx = 0.3 + (near >= 0 ? 0.8 * (near - 0.3) : 0); ly = -0.7; if (t > WISH + 0.5 && t < 6.7) { mood = "wish"; tilt = lerp(-0.36, 0.12, smooth(seg(t, WISH + 0.5, WISH + 0.85)) * (1 - smooth(seg(t, 6.4, 6.7)))); } else mood = t > WISH && t < WISH + 0.5 ? "wow" : t >= 6.7 ? "smile" : null; }
    if (!go && c.w <= 0) { a.act = null; a.at = a.an + 1.1 + 0.9 * abs(sin(a.an * 7.3)); }
  }
  a.pull = pull * (c ? smooth(c.w) : 0); to("sit", sit, sit ? 0.085 : 0.07); if (o.st !== "idle") a.sit = 0; if (abs(o.x - a.seatX) > 30) a.seatX = o.x;
  const w = c ? smooth(c.w) : 0; to("headA", o.st === "idle" ? w * tilt : 0, 0.07); to("look", lx * w, 0.05); to("lookY", ly * w, 0.05); a.mood = w > 0.5 ? mood : null;
  /* 小星狼：人站久了趴下打瞌睡，一动就醒 */
  a.doze = clamp(a.doze + (a.idle0 > 4.5 && calm && !a.pv ? dt / 0.25 : -dt / 0.12), 0, 1);
}

/* 身体姿势：坐下、走、跑（腿、身子高低、头）。交给 rig.js 盖在原来的姿势上 */
export function starPose(o) {
  const a = o.starfx; if (!a || !o._star || o.ground === false) return null;
  if (o.st === "idle") { const s = smooth(a.sit), head = -a.lean * 0.45 + a.headA; if (s < 0.01) return a.headA ? { head } : null; const sw = a.act ? 0.07 * max(0, sin(a.act.t * 2.6)) : 0; /* 坐在地上：前腿曲着，后腿伸直，脚尖一点一点 */
    return { head, fl1: lerp(D - 0.2, -0.82, s), fl2: lerp(D + 0.05, D - 0.1, s), bl1: lerp(D + 0.2, 0.12, s), bl2: lerp(D + 0.15, 0.34 - sw, s) }; }
  if (o.st !== "run") return null; const r = a.run, leg = (p) => { const th = D - 0.42 * sin(p); return [th, th + 0.08 + 0.62 * max(0, cos(p))]; }, big = (p) => { const th = D - 0.16 - 0.92 * sin(p); return [th, th + 0.22 + 1.3 * max(0, cos(p - 0.25))]; }; /* 跑：大步跨，两脚都离地的时候身子往上一浮 */
  const mix = (p) => { const u = leg(p), w = big(p); return [lerp(u[0], w[0], r), lerp(u[1], w[1], r)]; }, [fl1, fl2] = mix(a.step), [bl1, bl2] = mix(a.step + PI);
  const low = 13 * max(sin(fl1) + sin(fl2), sin(bl1) + sin(bl2)); /* 踩在地上的那只脚正好贴着地 */ return { fl1, fl2, bl1, bl2, y: 25.6 - low - r * 3.6 * smooth(seg(abs(sin(a.step)), 0.55, 1)), head: -a.lean * 0.45 + lerp(-0.1 + 0.03 * sin(a.step), 0.02, r) };
}

/* ---------- 画 ---------- */
/* 手边的东西，跟着人一起画（人的坐标，朝右）：天上那五颗、手心那颗 */
export function starHold(g, a, P) {
  const c = a.act; if (!c) return; const t = c.t, e = c.end ? c.w : 1;
  if (c.id === "count") {
    const al = e * seg(t, 0.06, 0.3) * (1 - seg(t, 2.9, 3.3)); if (al <= 0) return; const p = SKY.map((_, i) => skyAt(i, t)), slip = t > SLIP, lit = COUNT.map((s) => t >= s), L = []; for (let i = 0; i < 5; i++) if (lit[i]) L.push(p[i]); if (!slip) link(g, P, L, al * 0.8, 0.9); else link(g, P, [p[0], p[2], p[3], p[4]], al * 0.8 * (1 - seg(t, SLIP, SLIP + 0.3)), 0.9);
    p.forEach((q, i) => { const k = seg(t, COUNT[i], COUNT[i] + 0.16), b = lit[i] ? pop(k) : 0, x = i === 1 && slip ? 1.4 * sin(t * 26) * (1 - seg(t, SLIP + 0.3, SLIP + 0.9)) : 0; star(g, P, q[0] + x, q[1], lerp(3.2, 6.6, b) * (1 + 0.12 * sin(a.an * 5 + i * 2)), al * lerp(0.6, 1, b), i === 1 && slip ? 0.3 * sin(t * 20) * (1 - seg(t, SLIP + 0.3, SLIP + 0.9)) : 0); });
  } else if (c.id === "palm" && t > 0.12 && t < 3.86) { const q = palmAt(t), r = 5.8 * (1 + 0.09 * sin(a.an * 6)); glow(g, P.star[0], q[0], q[1], 15, 0.42 * e); if (t < 0.95 || t > 3.06) { const p = palmAt(t - 0.07), s = palmAt(t - 0.15); for (const [u, z, o] of [[s, 2.6, 0.35], [p, 3.8, 0.6]]) star(g, P, u[0], u[1], z, o * e); } star(g, P, q[0], q[1], r, e, t > 3.06 ? t * 7 : 0.16 * sin(t * 2.1)); }
}
/* 走路踩亮的一颗：又小又淡，贴着地，没有环；跟上一颗用细线连着 */
function treadFx(g, q, k, P) { const e = min(1, q.t / 0.1) * (1 - smooth(seg(k, 0.45, 1))), p = q.from; if (p && p.t < p.T) { const u = min(1, q.t / 0.12); fade(g, 0.7 * e, () => { g.strokeStyle = P.tail[1]; g.lineWidth = 1.1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(lerp(p.x, q.x, u), lerp(p.y, q.y, u)); g.stroke(); }); } g.save(); g.translate(q.x, q.y); g.scale(1, 0.62); glow(g, P.tail[0], 0, 0, 13, 0.5 * e); star(g, P, 0, 0, 7.2 * pop(min(1, q.t / 0.14)), 0.88 * e); g.restore(); }
/* 弓弦上掉下来的星光：慢慢飘，落到地上一闪 */
function dropFx(g, q, k, P) { const t = q.t, y = q.y + 20 * t + 52 * t * t, x = q.x + q.vx * t + 2.4 * sin(t * 7 + q.m * 2); if (y >= q.gy - 2) { const e = 1 - seg(k, 0.8, 1); star(g, P, x, q.gy - 2, 3.4 * e, 0.7 * e); return; } star(g, P, x, y, (4.6 - 0.6 * (q.m % 2)) * min(1, t / 0.06) * (1 - 0.4 * k), 1 - smooth(seg(k, 0.6, 1)), t * 3 * (q.m % 2 ? 1 : -1)); }
function glintFx(g, q, k, P) { const r = q.r * sin(PI * min(1, k * 1.05)); star(g, P, q.x, q.y, r, 1 - k * k, k); fade(g, 0.8 * (1 - k), () => { g.fillStyle = P.star[1]; for (let i = 0; i < 5; i++) { const b = i * TAU / 5 + 0.3; spike(g, q.x + cos(b) * q.r * 2 * out(k), q.y + sin(b) * q.r * 2 * out(k), 1.9 * (1 - k)); g.fill(); } }); }
/* 天边的流星：细细一道斜着划下来，后面一串小点。big：许愿的那颗，长一点、亮一点 */
function meteorFx(g, q, k, P) { const u = out(k) * 0.5 + k * 0.5, L = q.big ? 62 : 38, dx = 0.94 * q.f, dy = 0.34, R = q.big ? 170 : 120, x = q.x + dx * R * u, y = q.y + dy * R * u, l = L * min(1, k * 4) * (1 - 0.5 * seg(k, 0.6, 1)), e = min(1, k * 8) * (1 - smooth(seg(k, 0.55, 1))); fade(g, (q.big ? 0.95 : 0.7) * e, () => { g.lineCap = "round"; for (const [c, w, o] of [[P.tail[0], q.big ? 3 : 2, 0.5], [P.tail[1], q.big ? 1.6 : 1.1, 1]]) { const G = g.createLinearGradient(x - dx * l, y - dy * l, x, y); G.addColorStop(0, c + "00"); G.addColorStop(1, c); g.strokeStyle = G; g.lineWidth = w; g.globalAlpha *= o; g.beginPath(); g.moveTo(x - dx * l, y - dy * l); g.lineTo(x, y); g.stroke(); g.globalAlpha /= o; } star(g, P, x, y, q.big ? 5.4 : 3.4, 1); }); }
export const MOVE_FX = { tread: treadFx, drop: dropFx, glint: glintFx, meteor: meteorFx };

/* 跑起来身后一小段星河：从披风角往后拖，越远越细越淡，里面漂着几点小星 */
export function starRiver(g, a, o, P) {
  const k = a.go * a.run; if (k < 0.05 || o.ground === false || o.st !== "run") return; const f = (o.vx || 0) < 0 ? -1 : 1, x0 = o.x - f * 20, y0 = o.y - 27, L = 74 * k, at = (u, s) => [x0 - f * L * u, y0 + 13 * u + (3.4 + 5 * u) * sin(u * 5.2 - a.an * 9) * u + s * 8.5 * (1 - u) ** 0.8 * (0.5 + min(1, u * 5) * 0.5)];
  const band = (z) => { g.beginPath(); for (let i = 0; i <= 8; i++) { const p = at(i / 8, -z); i ? g.lineTo(...p) : g.moveTo(...p); } for (let i = 8; i >= 0; i--) g.lineTo(...at(i / 8, z)); g.closePath(); g.fill(); }, G = g.createLinearGradient(x0, 0, x0 - f * L, 0); G.addColorStop(0, P.tail[0]); G.addColorStop(0.5, P.tail[0] + "99"); G.addColorStop(1, P.tail[0] + "00"); g.fillStyle = G; fade(g, 0.2 * k, () => band(1)); fade(g, 0.24 * k, () => band(0.5));
  for (let i = 0; i < 7; i++) { const u = (a.an * 1.7 + i / 7) % 1, p = at(u, ((i * 37) % 11) / 5.5 - 1); star(g, P, p[0], p[1], (i % 3 ? 2.5 : 3.8) * (1 - 0.5 * u), 0.85 * k * sin(PI * min(1, u * 1.1))); }
}
/* 小星狼打瞌睡：头上飘两颗越来越大的小星，当「呼……」 */
export function dozeFx(g, a, P, x, y, f) { const e = a.doze; if (e <= 0) return; for (let i = 0; i < 2; i++) { const u = (a.an * 0.42 + i * 0.5) % 1; star(g, P, x + f * (17 + 7 * u + 2 * sin(u * 7)), y - 20 - 17 * u, 1.6 + 2.2 * u, 0.85 * e * sin(PI * u)); } }
