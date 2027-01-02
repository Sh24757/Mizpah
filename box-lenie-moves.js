/* 皮肤「纸箱骑士」（乐尼，2027-01-02）站着、走路、跑步的小动作。只管画，不碰判定、移速、出招时间。
   记在 o.boxfx（a）里，box-lenie-fx.js 的 tick 每帧叫一次 boxMoves；看它的有：holds.js 的 "lenie-box"（手和剑）、boxPose（腿和头）、box-lenie.js（表情、头盔 a.helm、胸口的箱盖 a.flap、剑弯多少 a.bend、手边的东西 boxHold）。
     站着（跟塞连斯学的架势，剑端在身前，剑尖老在晃）。轮流：tape 胸口的箱盖「啪」地弹开，剑往地上一插，扯一截胶带粘回去，拍两下 / draw 剑竖在身前，拿蜡笔给剑上画一颗星星，吐着舌头，画完举起来看 / pose 头盔一拉、剑往天上一举，摆个骑士的样子，剑尖软软地弯下来，只好把它掰直 / guard 站久了：剑拄在身前，挺着胸站岗，站着站着睡着了，头盔滑下来磕到鼻子，吓醒，左右看看，装作没事。
     走路：挺着胸迈大步，剑扛在肩上，头盔一颠一颠。跑：头盔越滑越低，把眼睛挡住，伸着手摸着跑，再一把推上去；脚后面拖着一道蜡笔画的路，一弯一弯的。
   出手、闪避、挨打马上停，安稳 0.7 秒再开始。最近的对手不到 190 不做，不到 260 不打瞌睡。
   别弄混的：剑上的月亮 = 存了破魔斩；剑上的红叉 = 大招好了；脚下的黄圈 = 破魔斩还剩几秒。小动作画在剑上的是一颗小星星，靠近剑尖，一出手就没了。 */
import { stroke, arcPts, part, bit, bits, fade, crayon, P2 } from "./box-lenie-fx.js?v=1798874049";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

/* ---------- 站着的小动作 ----------
   T 多长，up 伸手、收手要多久；plant 剑先插在身后，前手才空出来；hand 前手，off 后手，w 剑朝哪（度）。坐标跟 holds.js 一样，脚底是 0 */
const ACTS = {
  tape: { T: 6.2, up: 0.5, plant: true, hand: [22, -44], off: [17, -38], lean: 3, head: 0.12 },
  draw: { T: 5.6, up: 0.4, hand: [20, -38], w: -74, off: [16, -56], lean: 2, head: 0.1 },
  pose: { T: 6.6, up: 0.35, hand: [18, -40], w: -70, off: [-13, -35], lean: 0, head: 0 },
  guard: { T: 12.4, up: 0.55, hand: [19, -44], w: 91, off: [18, -45], lean: -3, head: -0.06, pin: true }
};
const ORDER = ["tape", "draw", "pose", "guard"];
export const moves0 = (an) => ({ run: 1, go: 0, step: 0, moving: 0, soft: 0, idle0: 0, back: false, act: null, acts: -1, at: an + 0.9, busy: -9, headA: 0, lean: 0, feet: 0, look: 0, lookY: 0, mood: null, helm: 0, slide: 0, push: 0, flap: 0, bend: 0, star: 0, jolt: 0, far: 0, high: 0, blind: 0 });
const BUSY = new Set(["attack", "skill", "dodge", "hurt", "stun", "plunge", "aim", "hover", "ko", "dead"]);
/* 时间表 */
const TAPE = { open: 0.3, pull: [1.35, 2.35], cut: 2.55, stick: 3.25, pat: [3.75, 4.15], nod: 4.7 };
const DRAWT = { on: 0.9, off: 3.5, look: 3.8 };
const POSE = { shut: [0.35, 0.75], lift: [0.8, 1.15], flop: 2.0, peek: 2.55, low: 3.2, fix: [3.7, 4.7], up: 5.1 };
const GUARD = { sleepy: 2.6, nod: [3.4, 4.5, 5.6], drop: 6.6, wake: 8.5, look: [9, 9.7, 10.4] };

/* R：near 最近的对手多远，walk 这一帧走了多远；add、say 是 tick 里的 */
export function boxMoves(o, a, R, dt, down, add, say) {
  const f = o.face || 1, to = (k, v, r) => { a[k] += (v - a[k]) * (1 - Math.exp(-dt / r)); if (abs(a[k] - v) < 0.002) a[k] = v; }, air = o.ground === false, near = R.near;
  if (BUSY.has(o.st) || down) { a.busy = a.an; a.star = 0; for (const q of a.fx) if (q.k === "zed") q.t = q.T; }
  /* 走、跑：推得轻、刚起步、倒着退都是走。忍斗里还有往里往外走（vz） */
  const vx = o.vx || 0, v = Math.hypot(vx, o.vz || 0), mv = o.st === "run" && v > 12, back = mv && vx * f < -12; a.back = back; a.moving = mv ? a.moving + dt : 0; if (mv && a.moving <= dt * 1.5) a.soft = a.idle0 > 0.2 ? 0.2 : 0; a.idle0 = o.st === "idle" && !air ? a.idle0 + dt : 0;
  const walk = mv && (back || v < 122 || a.moving < a.soft); if (mv) to("run", walk ? 0 : 1, 0.1); else if (o.st !== "run") a.run = o.st === "idle" ? 0 : 1; to("go", mv ? 1 : 0, mv ? 0.09 : 0.05);
  const p0 = a.step; if (mv) a.step += lerp(clamp(v * 0.1, 6, 10.2), 12.2, a.run) * dt * (back ? -1 : 1);
  if (mv && !air && !down && Math.floor(p0 / PI) !== Math.floor(a.step / PI)) { a.feet++; if (walk) { add("foot", 1.1, { x: o.x + f * (back ? -4 : 5), y: o.y + (a.feet % 2 ? 2.4 : 0), f, c: a.feet }); a.jolt = max(a.jolt, 0.3); if (a.moving > 0.15) say("foot" + a.feet % 2); } else { a.jolt = max(a.jolt, 0.35); say("step" + a.feet % 2); } }
  /* 跑起来身后拖一道蜡笔路：每走几步记一个点 */
  const running = mv && a.run > 0.6 && !air; if (running) { a.far += R.walk; if (a.far > 7) { a.far = 0; let q = a.path; if (!q || q.t > 0.4 || q.end) q = a.path = add("road", 1e9, { L: [], s0: a.n }); q.L.push([o.x - f * 9, o.y + 1, a.an]); if (q.L.length > 30) q.L.shift(); q.t = 0; } } if (a.path) { const q = a.path; if (!running) q.end = true; q.an = a.an; q.t = running ? 0 : q.t; if (!q.L.length || a.an - q.L[q.L.length - 1][2] > 0.95) { q.T = 0; a.path = null; } }
  /* 头盔：平时推在头顶。跑起来一点点往下滑，盖住眼睛以后摸着跑一会儿，再推上去 */
  const run = mv && a.run > 0.6; a.slide = run ? a.slide + dt : 0; let helm = 0, hr = 0.09; a.push = 0;
  if (run) { const u = (a.slide + 0.35) % 2.7; helm = u < 0.9 ? 0.35 * smooth(u / 0.9) : u < 1.2 ? lerp(0.35, 1, smooth(seg(u, 0.9, 1.2))) : u < 2.1 ? 1 : 0; hr = 0.045; a.push = smooth(seg(u, 1.86, 2.04)) * (1 - smooth(seg(u, 2.3, 2.5))); if (u >= 2.1 && u - dt < 2.1) say("push"); if (u >= 1.16 && u - dt < 1.16) say("clunk"); a.blind = smooth(seg(u, 1.0, 1.2)) * (1 - smooth(seg(u, 1.84, 1.96))); } else a.blind = 0;
  a.jolt = max(0, a.jolt - dt * 4.5); if (o.st === "stun") { helm = 0.62; hr = 0.12; } if (down) { helm = 1; hr = 0.1; } if (o.st === "hurt") { helm = 0.3; hr = 0.05; }
  /* 站着 */
  const calm = o.st === "idle" && !air && a.an - a.busy > 0.7 && near >= 190; if (o.st !== "idle" || air) { a.act = null; } else if (!calm && a.act) a.act.end = true; if (!calm) a.at = a.an + 0.9;
  if (a.act && a.act.id === "guard" && near < 230) a.act.end = true;
  if (!a.act && calm && a.an >= a.at) { let i = (a.acts + 1) % ORDER.length; if (ORDER[i] === "guard" && near < 260) i = 0; a.acts = i; a.act = { id: ORDER[i], t: 0, w: 0 }; }
  const c = a.act, d = c && ACTS[c.id]; let lx = 0, ly = 0, mood = null, tilt = d ? d.head : 0, flap = 0, bend = 0, bs = 0.06;
  if (c) {
    const t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x, go = !(c.end || t > d.T - d.up), ease = (k, p, r = 0.05) => { const e = 1 - Math.exp(-dt / r); c[k] = c[k] ? [lerp(c[k][0], p[0], e), lerp(c[k][1], p[1], e)] : p; }, turn = (w, r = 0.06) => { c.wp = lerp(c.wp ?? d.w, w, 1 - Math.exp(-dt / r)); };
    c.w = clamp(c.w + (go ? dt : -dt) / (calm ? d.up : 0.14), 0, 1); c.plant = !!d.plant; c.pin = !!d.pin; c.lean = d.lean; c.hand ||= d.hand; c.off ||= d.off; if (c.wp == null) c.wp = d.w; c.two = c.id === "guard";
    if (d.plant && go && at(d.up * 0.5)) { say("plant"); add("puff", 0.5, { x: o.x - f * 20 }); }
    if (c.id === "tape") {
      const E = TAPE, pull = smooth(seg(t, E.pull[0], E.pull[1])), p = E.pat.reduce((m, s) => max(m, sin(PI * seg(t, s - 0.16, s + 0.16))), 0); if (at(E.open) && go) { say("flap"); a.jolt = 1; } for (const s of [1.4, 1.75, 2.1]) if (at(s) && go) say("rip"); if (at(E.cut) && go) say("snip"); if (at(E.stick) && go) { say("pat"); c.done = 1; add("puff", 0.3, { x: o.x + f * 9, y: o.y - 44, air: 1 }); } for (const s of E.pat) if (at(s) && go) say("pat");
      flap = go ? (t < E.open ? 0 : t < E.stick - 0.12 ? 1 : 0) : c.done ? 0 : a.flap * 0.9; bs = 0.04; ease("off", t < E.cut ? [18, -39] : t < E.stick ? [17, -41] : [15, -34]); ease("hand", t < E.pull[0] ? [22, -43] : t < E.cut + 0.12 ? [lerp(21, 25, pull), lerp(-43, -62, pull)] : t < E.stick - 0.1 ? [22, -57] : t < E.nod ? [14.5 + 5 * (1 - p), -44] : [18, -40], t > E.stick - 0.1 ? 0.035 : 0.05); c.pull = t < E.cut ? pull : 0; c.strip = t >= E.pull[0] && t < E.stick;
      tilt = t < E.open ? 0 : t < 1.1 ? 0.3 : t < E.cut ? 0.06 : t < E.nod ? 0.24 : -0.06 + 0.16 * abs(sin(PI * seg(t, E.nod, E.nod + 0.7) * 2)); lx = 0.3; ly = t < E.open ? 0 : t < E.nod ? 0.9 : 0; mood = t < E.open + 0.05 ? null : t < 1.15 ? "wow" : t < E.cut ? "tongue" : t < E.nod ? "focus" : "smile"; }
    else if (c.id === "draw") {
      const E = DRAWT, k = seg(t, E.on, E.off), busy = go && t > E.on && t < E.off; if (go) a.star = max(a.star, k); c.pen = t > 0.45 && t < E.off + 0.25; const j = busy ? 1 : 0; ease("off", t > E.off + 0.1 ? [12, -37] : [16.2 + j * 1.8 * sin(t * 15), -56.5 + j * 2.4 * cos(t * 11)], 0.035); if (busy && Math.floor(t0 / 0.24) !== Math.floor(t / 0.24)) say("rub"); if (at(E.off) && go) say("ting");
      ease("hand", t > E.look ? [21, -52] : d.hand, 0.1); turn(t > E.look ? -66 : d.w, 0.1); tilt = t > E.look ? -0.16 + 0.04 * sin(t * 5) : 0.12 + 0.03 * sin(t * 3); lx = 0.9; ly = t > E.look ? -0.8 : 0.1; mood = t > E.look ? "smile" : t > E.on - 0.1 ? "tongue" : null; }
    else if (c.id === "pose") {
      const E = POSE, up = smooth(seg(t, E.lift[0], E.lift[1])), low = smooth(seg(t, E.low, E.low + 0.35)) * (1 - smooth(seg(t, E.up, E.up + 0.35))), fx = seg(t, E.fix[0], E.fix[1]); if (at(E.shut[0]) && go) say("clunk"); if (at(E.lift[0]) && go) { say("hup"); } if (at(E.lift[1]) && go) add("puff", 0.5, { x: o.x + f * 8, y: o.y - 118, air: 2 }); if (at(E.flop) && go) say("flop"); if (at(E.peek) && go) say("push"); for (const s of [3.9, 4.3, 4.65]) if (at(s) && go) say("bendy");
      helm = go && t > E.shut[0] && t < E.peek ? 1 : go && t >= E.peek && t < E.low ? 0.3 : 0; hr = 0.06; bend = go ? (t < E.flop ? 0 : t < E.fix[0] ? 1 : (1 - fx) * (1 + 0.22 * sin(t * 26) * (1 - fx))) : a.bend * 0.8; bs = t < E.flop + 0.5 ? 0.13 : 0.05;
      ease("hand", low > 0.5 ? [-1, -38] : up > 0 && t < E.low ? [lerp(18, 8, up), lerp(-40, -72, up)] : [18, -42], 0.06); turn(low > 0.5 ? -46 : up > 0 && t < E.low ? lerp(-70, -86, up) : -62, 0.06); ease("off", low > 0.5 ? [15.5 + 1.6 * sin(t * 13) * (fx > 0 && fx < 1 ? 1 : 0), -58.5 + 1.4 * cos(t * 13)] : t > E.peek - 0.2 && t < E.peek + 0.5 ? [10.5, -67] : t < E.shut[1] && t > E.shut[0] - 0.15 ? [10.5, -67] : [-13, -35], 0.05); c.lean = t < E.flop ? -6 : 1;
      tilt = t < E.flop ? -0.2 * up : t < E.low ? -0.34 : low > 0.5 ? -0.1 : 0; lx = t < E.low ? 0.2 : 0.7; ly = t < E.low ? -1 : -0.3; mood = t < E.flop ? "shout" : t < E.peek ? null : t < E.low + 0.2 ? "pout" : t < E.fix[1] ? "tongue" : "smile"; }
    else {
      const E = GUARD, sl = seg(t, E.sleepy, E.drop), nod = E.nod.reduce((m, s, i) => m + (0.16 + 0.1 * i) * smooth(seg(t, s, s + 0.62)) * (1 - smooth(seg(t, s + 0.7, s + 0.86))), 0), zz = t > E.drop && t < E.wake, wk = t >= E.wake; if (at(0.42) && go) { say("plant"); add("puff", 0.5, { x: o.x + f * 20 }); } if (at(E.drop + 0.12) && go) { say("clunk"); a.jolt = 0.8; } for (const s of [6.95, 7.75]) if (at(s) && go) { say("snore"); } for (const s of [6.9, 7.3, 7.75, 8.15]) if (at(s) && go) add("zed", 1.3, { x: o.x + f * 24, y: o.y - 72, f }); if (at(E.wake) && go) { say("gasp"); a.jolt = 1.4; } if (at(E.wake + 0.3) && go) say("push");
      helm = go ? (t < E.sleepy ? 0 : zz ? 1 : wk ? 0 : 0.22 * sl) : 0; hr = zz ? 0.05 : 0.07; tilt = zz ? 0.5 + 0.035 * sin(t * 2.6) : wk ? (t < E.look[0] ? -0.16 : 0) : -0.06 + nod; c.lean = zz ? 5 : wk && t < E.look[0] ? -7 : -3 + 5 * sl; lx = wk ? (t < E.look[0] ? 0.4 : t < E.look[1] ? 1 : t < E.look[2] ? -1.1 : 0.2) : 0; ly = wk ? 0 : 0.5 * sl; mood = zz ? "doze" : wk ? (t < E.look[0] + 0.1 ? "wow" : t < E.look[2] ? "focus" : "smile") : t > E.sleepy ? "sleepy" : "stern"; c.sleep = zz ? 1 : 0; ease("off", wk && t > E.wake + 0.15 && t < E.wake + 0.62 ? [10.5, -67] : [18, -45], 0.05); c.free = wk && t < E.wake + 0.8; }
    if (!go && c.w <= 0) { a.act = null; a.at = a.an + 1.3 + 0.9 * abs(sin(a.an * 7.3)); }
  }
  to("helm", helm, hr); to("flap", flap, flap > a.flap ? 0.035 : bs); to("bend", bend, bs);
  const w = c ? smooth(c.w) : 0; to("high", c && c.id === "pose" && c.t > POSE.lift[0] - 0.1 && c.t < POSE.low + 0.2 && !c.end ? 1 : 0, 0.08); /* 剑举过头顶：血条先往上让 */ to("headA", o.st === "idle" ? w * tilt : 0, c && c.sleep ? 0.16 : 0.07); to("look", lx * w, 0.05); to("lookY", ly * w, 0.05); a.mood = w > 0.4 ? mood : run && a.blind > 0.5 ? "pout" : null;
}

/* 身体姿势：站岗时两脚并拢，走路迈大步，跑。交给 rig.js 盖在原来的姿势上 */
export function boxPose(o) {
  const a = o.boxfx; if (!a || !o._box || o.ground === false) return null;
  if (o.st === "idle") { const c = a.act, head = -a.lean * 0.45 + a.headA; if (!c || !(a.headA || c.id === "guard")) return a.headA ? { head } : null; if (c.id !== "guard") return { head }; const s = smooth(c.w); return s < 0.02 ? { head } : { head }; }
  if (o.st !== "run") return null; const r = a.run, leg = (p) => { const th = D - 0.06 - 0.6 * sin(p); return [th, th + 0.04 + 0.9 * max(0, cos(p)) ** 1.5]; }, big = (p) => { const th = D - 0.16 - 0.9 * sin(p); return [th, th + 0.2 + 1.26 * max(0, cos(p - 0.22))]; };
  const mix = (p) => { const u = leg(p), w = big(p); return [lerp(u[0], w[0], r), lerp(u[1], w[1], r)]; }, [fl1, fl2] = mix(a.step), [bl1, bl2] = mix(a.step + PI), low = 13 * max(sin(fl1) + sin(fl2), sin(bl1) + sin(bl2)); /* 踩在地上的那只脚正好贴着地 */
  return { fl1, fl2, bl1, bl2, y: 25.6 - low - r * 3.2 * smooth(seg(abs(sin(a.step)), 0.55, 1)), head: -a.lean * 0.45 + lerp(-0.07 + 0.04 * sin(a.step * 2), 0.02 + 0.07 * sin(a.step) * a.blind - 0.14 * a.blind, r) };
}

/* ---------- 画：手边的东西，跟着人一起（人的坐标，朝右） ---------- */
/* 胶带卷 */
function roll(g, P, x, y, r, an) { g.fillStyle = P.line; g.beginPath(); g.arc(x, y, r + 1.3, 0, TAU); g.fill(); g.fillStyle = P.tape2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r - 1.6, an, an + 1.6); g.stroke(); g.fillStyle = P.card[2]; g.beginPath(); g.arc(x, y, r * 0.55, 0, TAU); g.fill(); g.fillStyle = P.line; g.beginPath(); g.arc(x, y, r * 0.36, 0, TAU); g.fill(); }
/* 一支蜡笔，尖朝 ang */
function pen(g, P, x, y, ang, col) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = P.line; g.fillRect(-9.5, -2.9, 15, 5.8); g.beginPath(); g.moveTo(5, -2.9); g.lineTo(11, 0); g.lineTo(5, 2.9); g.fill(); g.fillStyle = col; g.fillRect(-8.5, -1.9, 13.4, 3.8); g.beginPath(); g.moveTo(5, -1.7); g.lineTo(9.4, 0); g.lineTo(5, 1.7); g.fill(); g.fillStyle = "#fffaf0"; g.fillRect(-5.6, -1.9, 7, 3.8); g.fillStyle = col; g.fillRect(-3, -1.9, 1.6, 3.8); g.restore(); }
/* A 是 rig-looks.js 的；fh 前手、bh 后手 */
export function boxHold(g, a, P, A, fh, bh) {
  const k0 = A.s.st === "run" ? max(a.blind || 0, a.push || 0) * a.run : a.act && A.s.st === "idle" && (a.act.id === "pose" ? (a.act.t > POSE.peek - 0.3 && a.act.t < POSE.peek + 0.45) || (a.act.t > POSE.shut[0] - 0.1 && a.act.t < POSE.shut[1]) : a.act.id === "guard" && a.act.t > GUARD.wake + 0.12 && a.act.t < GUARD.wake + 0.66) ? 1 : 0;
  const q = A.T(10.5, -51); if (k0 > 0.3 && bh[0] > q[0] - 2) { for (const [c, w] of [[P.line, 8.4], [P.pj[0], 6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(bh[0], bh[1]); g.stroke(); } const b = Math.atan2(bh[1] - q[1], bh[0] - q[0]), n = [-sin(b) * 2.7, cos(b) * 2.7]; g.strokeStyle = P.pj[1]; g.lineWidth = 1.3; g.beginPath(); for (const u of [0.35, 0.7]) { const x = lerp(q[0], bh[0], u), y = lerp(q[1], bh[1], u); g.moveTo(x - n[0], y - n[1]); g.lineTo(x + n[0], y + n[1]); } g.stroke(); g.fillStyle = P.line; g.beginPath(); g.arc(bh[0], bh[1], 4.4, 0, TAU); g.fill(); g.fillStyle = A.C.skin; g.beginPath(); g.arc(bh[0], bh[1], 3.3, 0, TAU); g.fill(); } /* 去推、去拉头盔的那只手，伸到脸前面来 */
  const c = A.s.st === "idle" ? a.act : null; if (!c) return; const t = c.t, e = smooth(min(1, c.w * 1.4));
  if (c.id === "tape") { if (c.w < 0.35) return; const X = bh[0] + 2, Y = bh[1] - 2; if (t < TAPE.stick + 0.15 || c.end) roll(g, P, X, Y, 6, c.pull * 9); if (c.strip && !c.end) { g.lineCap = "butt"; const q = t < TAPE.cut ? [[X + 5.4, Y - 2], [fh[0], fh[1]]] : [[fh[0] - 1, fh[1]], [fh[0] + 5 + 2 * sin(t * 12), fh[1] + 15]]; for (const [col, w] of [[P.line, 6.4], [P.tape2, 4.4], ["rgba(255,255,255,0.55)", 1.2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...q[0]); g.lineTo(...q[1]); g.stroke(); } g.lineCap = "round"; g.fillStyle = A.C.skin; g.beginPath(); g.arc(fh[0], fh[1], 3, 0, TAU); g.fill(); } }
  else if (c.id === "draw") { if (c.pen && c.w > 0.5) { g.fillStyle = A.C.skin; g.beginPath(); g.arc(bh[0], bh[1], 3, 0, TAU); g.fill(); pen(g, P, bh[0] + 3, bh[1] - 2.4, -0.62, P.r); } }
  else if (c.id === "guard" && c.sleep) { const k = 0.5 + 0.5 * sin(t * 2.6), q = A.H(13, -57.5), r = 2.2 + 4.4 * k; fade(g, 0.85 * e, () => { g.fillStyle = "rgba(190,232,255,0.5)"; g.strokeStyle = "#e9f7ff"; g.lineWidth = 1.2; g.beginPath(); g.arc(q[0] + r, q[1], r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(q[0] + r * 1.35, q[1] - r * 0.4, max(0.5, r * 0.2), 0, TAU); g.fill(); }); } /* 鼻涕泡 */
}
/* 走路：一步一个蜡笔脚印，颜色轮着来 */
function footFx(g, q, k, P) { const c = [P.r, P.y, P.b, P.g][q.c % 4], a = 0.95 * (1 - seg(k, 0.45, 1)); stroke(g, P, c, 4, [[q.x - q.f * 3, q.y + 2], [q.x + q.f * 3, q.y + 1.6]], a, { s: q.c, j: 1, edge: 0.45 }); stroke(g, P, c, 3.4, [[q.x - q.f * 8, q.y + 2], [q.x - q.f * 7, q.y + 1.8]], a, { s: q.c + 3, j: 0.8, edge: 0.45 }); }
/* 跑起来的那道蜡笔路：一弯一弯的，越往后越淡。分三段画，前面浓后面淡 */
function roadFx(g, q, k, P) { const n = q.L.length; if (n < 3) return; const L = q.L.map(([x, y, t], i) => { const b = (i + q.s0 + (q.cut || 0)) * 0.9; return [x + 11 * cos(b), y - 6 + 6 * sin(b), t]; }); const m = 3; for (let j = 0; j < m; j++) { const a = Math.floor(n * j / m), b = Math.min(n, Math.floor(n * (j + 1) / m) + 1), age = q.an - q.L[Math.min(n - 1, b - 1)][2], A = clamp(1 - age / 0.95, 0, 1) * (0.55 + 0.45 * (j + 1) / m); if (b - a > 1) stroke(g, P, P.g, 4, L.slice(a, b), A, { j: 1, edge: 0.45, twice: false }); } }
/* air 1 一小圈短线（粘牢了） / 2 举剑那一下的闪光 / 没写：剑插进地里的纸屑 */
function puffFx(g, q, k, P) { if (q.air) { const n = q.air === 2 ? 8 : 5, r0 = (q.air === 2 ? 9 : 7) + 8 * out(k), l = (q.air === 2 ? 9 : 5) * (1 - k); for (let i = 0; i < n; i++) { const b = i * TAU / n + 0.3; stroke(g, P, i % 2 ? P.y : P.w, 2.8, [[q.x + cos(b) * r0, q.y + sin(b) * r0], [q.x + cos(b) * (r0 + l), q.y + sin(b) * (r0 + l)]], 1 - k, { s: i, j: 0.8 }); } return; } for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const d = 7 + 9 * out(k) + 5 * i; stroke(g, P, P.w, 2.6, [[q.x + s * d, q.gy - 2 - 4 * i], [q.x + s * (d + 6 * (1 - k)), q.gy - 5 - 6 * i]], 0.9 * (1 - k), { s: i + s, j: 0.8 }); } }
/* 打瞌睡冒出来的 z：三笔画的 */
function zedFx(g, q, k, P) { const s = 4 + 5 * k, x = q.x + q.f * (4 + 20 * k) + 4 * sin(k * 7), y = q.y - 26 * k; stroke(g, P, P.w, 3, [[x - s, y - s], [x + s, y - s], [x + s, y - s], [x - s, y + s], [x - s, y + s], [x + s, y + s]], min(1, k * 6) * (1 - seg(k, 0.6, 1)), { j: 0.8, s: q.s, twice: false }); }
export const MOVE_FX = { foot: footFx, road: roadFx, puff: puffFx, zed: zedFx };
