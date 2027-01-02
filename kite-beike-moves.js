/* 皮肤「纸鸢」（贝克，2027-01-02）站着、走路、跑步的小动作。只管画，不碰判定、移速、出招时间。
   记在 o.kitefx（a）里，kite-beike-fx.js 的 tick 每帧叫一次 kiteMoves；看它的有：holds.js 的 "beike-kite"（手和竹竿）、kitePose（腿和头）、kite-beike.js（表情、手边的东西 kiteHold）、kite-beike-fx.js（风筝往哪飞：a.line 放多长的线，a.fly 直接飞到哪）。
     站着：竹竿扛在肩上，燕子飘在背后。轮流：reel 转线轴，把线收回来又放出去 / bird 一只真燕子落在手里的线轴上，低头看着它，不敢动（别落到头顶，会被名字和大招那行字挡住） / mend 竹竿往身后一插，把风筝拽到手里补两笔颜色，吹干，再抛上天 / sit 站久了：坐下朝远处挥挥手，远远有一点灯光闪三下，算是答话。
     走：燕子跟在后面，一步一点头。跑：线越放越长，越飞越高（a.high）。
   出手、闪避、挨打、开大招的时候马上停；安稳 0.7 秒再开始。旁边 260 以内有对手就不坐下。
   别弄混的：风筝肚子上的灯亮 = 大招好了；金燕子 = 枪尖打中；天上的大风筝 = 大招还剩几秒。小动作里这三样都不碰。 */
import { glow, swallow, scrap, curl, fade, P2 } from "./kite-beike-fx.js?v=1798912574";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

/* ---------- 站着的小动作 ----------
   T 多长，up 伸手、收手要多久；plant 竹竿先插在身后，前手（hand）才空出来；off 后手。手的坐标跟 holds.js 一样，脚底是 0 */
const ACTS = {
  reel: { T: 4.6, up: 0.35, off: [19, -38], lean: -3, head: -0.2 },
  bird: { T: 5.2, up: 0.3, lean: 0, head: 0 },
  mend: { T: 7.2, up: 0.6, plant: true, hand: [24, -48], off: [17, -35], lean: 3, head: 0.16 },
  sit: { T: 11.6, up: 0.66, plant: true, hand: [16, -34], off: [-17, -24], lean: -8, head: -0.1 }
};
const ORDER = ["reel", "bird", "mend", "sit"];
export const LINE = 42; /* 平时放多长的线 */
export const moves0 = (an) => ({ run: 1, go: 0, step: 0, moving: 0, soft: 0, idle0: 0, back: false, act: null, acts: -1, at: an + 0.9, busy: -9, sit: 0, headA: 0, lean: 0, feet: 0, look: 0, lookY: 0, mood: null, line: LINE, fly: null, held: 0, crank: 0 });
const BUSY = new Set(["attack", "skill", "dodge", "hurt", "stun", "plunge", "aim", "ko", "dead", "chase"]);
/* mend 的时间表：拽下来、到手、点两笔、吹、抛 */
const FIX = { call: 0.7, got: 1.35, dab: [2.1, 2.75, 3.4], blow: 4.15, toss: 5.5 };
/* sit 的时间表：坐下、挥手、远处的灯闪三下 */
const SIT = { down: 0.6, wave: [3.1, 5.3], far: [6.1, 6.7, 7.3], nod: 8.1 };
/* 真燕子：飞来、落在头顶、叫两声、蹦一下、飞走。返回 [x, y, 几分收着翅膀]，头顶是 (2, -90) */
const BIRD = { land: 1.1, chirp: [1.7, 2.9], hop: 2.35, go: 3.8 };

/* n = R.st()：near 最近的对手多远、ult 城还在还剩几秒；add、say 是 tick 里的 */
export function kiteMoves(o, a, n, dt, down, add, say) {
  const f = o.face || 1, to = (k, v, r) => { a[k] += (v - a[k]) * (1 - Math.exp(-dt / r)); if (abs(a[k] - v) < 0.002) a[k] = v; }, air = o.ground === false, near = n.near ?? 9999;
  if (BUSY.has(o.st) || down || n.ult > 0) a.busy = a.an;
  /* 走、跑：推得轻、刚起步、倒着退都是走。忍斗里还有前后走（vz） */
  const vx = o.vx || 0, v = Math.hypot(vx, o.vz || 0), mv = o.st === "run" && v > 12, back = mv && vx * f < -12; a.back = back; a.moving = mv ? a.moving + dt : 0; if (mv && a.moving <= dt * 1.5) a.soft = a.idle0 > 0.2 ? 0.2 : 0; a.idle0 = o.st === "idle" && !air ? a.idle0 + dt : 0;
  const walk = mv && (back || v < 122 || a.moving < a.soft); if (mv) to("run", walk ? 0 : 1, 0.1); else if (o.st !== "run") a.run = o.st === "idle" ? 0 : 1; to("go", mv ? 1 : 0, mv ? 0.09 : 0.05);
  const p0 = a.step; if (mv) a.step += lerp(clamp(v * 0.1, 6, 10.6), 12.2, a.run) * dt * (back ? -1 : 1);
  if (mv && !air && !down && Math.floor(p0 / PI) !== Math.floor(a.step / PI)) { a.feet++; if (walk) { add("foot", 0.5, { x: o.x + f * (back ? -4 : 6), y: o.y + (a.feet % 2 ? 1.6 : 0), f, sm: 1 }); if (a.moving > 0.15) say("foot" + a.feet % 2); } else { add("foot", 0.5, { x: o.x - f * 6, f: Math.sign(vx) || f }); if (a.feet % 2) { add("bit", 1.1, { x: a.k.x, y: a.k.y + 12, vx: -vx * 0.12, m: a.feet }); } say("step" + a.feet % 2); } }
  /* 站着 */
  const calm = o.st === "idle" && !air && a.an - a.busy > 0.7; if (o.st !== "idle" || air) a.act = null; else if (!calm && a.act) a.act.end = true; if (!calm) a.at = a.an + 0.9;
  if (a.act && a.act.id === "sit" && near < 220) a.act.end = true;
  if (!a.act && calm && a.an >= a.at) { let i = (a.acts + 1) % ORDER.length; if (ORDER[i] === "sit" && near < 260) i = 0; a.acts = i; a.act = { id: ORDER[i], t: 0, w: 0 }; }
  const c = a.act, d = c && ACTS[c.id]; let sit = 0, lx = 0, ly = 0, mood = null, tilt = d ? d.head : 0, line = LINE + 7 * sin(a.an * 0.8); a.fly = null; a.held = 0;
  if (c) {
    const t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x, go = !(c.end || t > d.T - d.up), ease = (k, p, r = 0.05) => { const e = 1 - Math.exp(-dt / r); c[k] = c[k] ? [lerp(c[k][0], p[0], e), lerp(c[k][1], p[1], e)] : p; }; c.w = clamp(c.w + (go ? dt : -dt) / (calm ? d.up : 0.14), 0, 1); c.plant = !!d.plant; c.lean = d.lean; if (!c.hand && d.hand) c.hand = d.hand; if (!c.off && d.off) c.off = d.off;
    if (d.plant && go && at(d.up * 0.5)) { say("plant"); add("puff", 0.5, { x: o.x - f * 21 }); }
    if (c.id === "reel") { /* 先收（燕子贴近竿头），再放（一下蹿高），最后抖一下 */
      const pull = seg(t, 0.35, 0.5) * (1 - seg(t, 1.55, 1.7)), give = seg(t, 1.9, 2.0) * (1 - seg(t, 3.0, 3.2)), c0 = a.crank; a.crank += dt * (pull * 15 - give * 24); if (go && Math.floor(c0 / 1.6) !== Math.floor(a.crank / 1.6)) say(give > 0 ? "whirr" : "crank"); line = t < 1.75 ? lerp(LINE, 15, smooth(seg(t, 0.4, 1.6))) : lerp(15, 96, smooth(seg(t, 1.9, 3.1))) + (t > 3.4 ? -12 * sin(PI * seg(t, 3.4, 3.75)) : 0); if (t > 4) line = lerp(line, LINE, seg(t, 4, 4.5)); if (at(1.92) && go) say("loose"); if (at(3.42) && go) say("tug");
      ease("off", [19 + 3.2 * cos(a.crank) * max(pull, give), -38 + 3.2 * sin(a.crank) * max(pull, give) + 3 * sin(PI * seg(t, 3.4, 3.7))], 0.03); tilt = t < 1.7 ? 0.1 : lerp(0.1, -0.3, smooth(seg(t, 1.9, 2.5))); lx = t < 1.7 ? 0.4 : -0.2; ly = t < 1.7 ? 0.8 : -0.9; mood = t > 2.2 ? "smile" : t > 0.5 && t < 1.7 ? "focus" : null; }
    else if (c.id === "bird") { if (at(0.35)) say("wing"); for (const s of BIRD.chirp) if (at(s) && go) say("chirp"); if (at(BIRD.hop) && go) say("hop"); if (at(BIRD.go) && go) { say("wing"); } const on = t > BIRD.land && t < BIRD.go; tilt = on ? 0.15 + 0.02 * sin(t * 23) * seg(t, BIRD.land, BIRD.land + 0.1) * (1 - seg(t, BIRD.land + 0.1, BIRD.land + 0.5)) : t >= BIRD.go ? -0.2 : 0; lx = on ? 0.7 : t >= BIRD.go ? 0.8 : 0.6; ly = on ? 0.9 : t >= BIRD.go ? -0.5 : 0.1; mood = t > BIRD.land - 0.05 && t < 2 ? "wow" : t >= 2 && t < BIRD.go ? "hush" : t >= BIRD.go ? "smile" : null; }
    else if (c.id === "mend") {
      const E = FIX, hold = [21, -41]; if (at(E.call) && go) say("tug"); if (at(E.got) && go) say("catch");
      if (go && t < E.toss) { if (t > E.call) a.fly = t < E.got ? [hold[0], hold[1] - 30 * (1 - seg(t, E.call, E.got)), 150, 20, 0.3] : [hold[0], hold[1], 1500, 70, 0.32]; a.held = t > E.got ? 1 : 0; }
      let p = 0; E.dab.forEach((s, i) => { p = max(p, sin(PI * seg(t, s - 0.18, s + 0.2))); if (at(s) && go) { say("dab"); c.dabs = i + 1; } }); const paint = seg(t, E.got + 0.1, E.got + 0.4) * (1 - seg(t, E.blow - 0.3, E.blow)); ease("hand", t > E.toss ? [20, -62] : [lerp(23, 25.4, paint) - 2 * p, lerp(-40, -53 + 1.6 * sin(t * 9) * paint, paint) + 6.5 * p], 0.045); ease("off", t > E.toss ? [16, -57] : [17, -37], 0.05);
      if (at(E.blow + 0.25) && go) { say("blow"); add("puff", 0.5, { x: o.x + f * 20, y: o.y - 56, air: 1, f }); } if (at(E.toss) && go) { say("loose"); a.k.x = o.x + f * 20; a.k.y = o.y - 58; a.k.vx = f * 20; a.k.vy = -420; add("snap", 0.3, { x: o.x + f * 20, y: o.y - 60 }); }
      tilt = t < E.got ? -0.12 : t > E.toss ? -0.28 : 0.2 + 0.05 * sin(t * 2); lx = t > E.toss ? 0.1 : 0.5; ly = t > E.toss ? -0.9 : t > E.got ? 0.9 : -0.3; mood = t > E.toss + 0.1 ? "smile" : t > E.blow && t < E.blow + 0.8 ? "blow" : t > E.got + 0.3 ? "focus" : null; }
    else {
      const E = SIT; sit = go && t > E.down ? 1 : 0; if (at(E.down + 0.14) && go) say("sit"); line = lerp(LINE, 74, smooth(seg(t, 1, 2.6))); const wv = smooth(seg(t, E.wave[0] - 0.3, E.wave[0])) * (1 - smooth(seg(t, E.wave[1], E.wave[1] + 0.35))); ease("hand", [lerp(15, 15 + 6.5 * sin(t * 8.4), wv), lerp(-31, -68, wv)], 0.04); for (const s of [3.3, 4.05, 4.8]) if (at(s) && go) say("wave"); E.far.forEach((s, i) => { if (at(s) && go) say("far" + i); });
      const nod = t > E.nod ? 0.16 * abs(sin(PI * seg(t, E.nod, E.nod + 0.9) * 2)) : 0; tilt = wv > 0.3 ? -0.14 + 0.04 * sin(t * 8.4) : t > E.far[0] - 0.4 ? -0.04 + nod : -0.26 + 0.03 * sin(t * 1.5); lx = t > E.wave[0] - 0.5 ? 0.7 : -0.1; ly = t > E.wave[0] - 0.5 ? -0.1 : -0.8; c.lean = t > E.wave[0] - 0.3 && t < E.nod ? -3 : -8; mood = t > E.far[0] + 0.15 && t < E.far[2] + 0.2 ? "wow" : wv > 0.3 || t > E.far[2] ? "smile" : t > 1.4 && t < 2.5 ? "rest" : null; }
    if (!go && c.w <= 0) { a.act = null; a.at = a.an + 1.3 + 0.9 * abs(sin(a.an * 7.3)); }
  }
  to("line", line, 0.12); to("sit", sit, sit ? 0.1 : 0.07); if (o.st !== "idle") a.sit = 0;
  const w = c ? smooth(c.w) : 0; to("headA", o.st === "idle" ? w * tilt : 0, 0.07); to("look", lx * w, 0.05); to("lookY", ly * w, 0.05); a.mood = w > 0.4 ? mood : null;
}

/* 身体姿势：坐下、走、跑（腿、身子高低、头）；第三下被风筝拽着飞出去，腿拖在后面。交给 rig.js 盖在原来的姿势上 */
export function kitePose(o) {
  const a = o.kitefx; if (!a || !o._kite) return null;
  if (o.st === "attack" && (o.move === "l3" || o.move === "dash") && o.M && o.M.a1) { const k = smooth(seg(o.t, o.M.a0 - 0.03, o.M.a0 + 0.04)) * (1 - smooth(seg(o.t, o.M.a1 + 0.02, o.M.a1 + 0.12))); if (k < 0.02) return null; const w = 0.14 * sin(o.anim * 30), P = { fl1: D + 0.62 + w, fl2: D + 1.02, bl1: D + 0.9 - w, bl2: D + 1.36 }; return k > 0.97 ? { ...P, y: -3 } : null; }
  if (o.ground === false) return null;
  if (o.st === "idle") { const s = smooth(a.sit), head = -a.lean * 0.45 + a.headA; if (s < 0.01) return a.headA ? { head } : null; const sw = a.act ? 0.06 * sin(a.act.t * 2.2) : 0; /* 坐在地上：两条腿曲着，脚跟一点一点 */ return { head, fl1: lerp(D - 0.25, -0.5, s), fl2: lerp(D + 0.05, D - 0.42 + sw, s), bl1: lerp(D + 0.25, -0.86, s), bl2: lerp(D + 0.15, D + 0.02, s) }; }
  if (o.st !== "run") return null; const r = a.run, leg = (p) => { const th = D - 0.44 * sin(p); return [th, th + 0.08 + 0.66 * max(0, cos(p))]; }, big = (p) => { const th = D - 0.14 - 0.86 * sin(p); return [th, th + 0.2 + 1.24 * max(0, cos(p - 0.22))]; };
  const mix = (p) => { const u = leg(p), w = big(p); return [lerp(u[0], w[0], r), lerp(u[1], w[1], r)]; }, [fl1, fl2] = mix(a.step), [bl1, bl2] = mix(a.step + PI), low = 13 * max(sin(fl1) + sin(fl2), sin(bl1) + sin(bl2)); /* 踩在地上的那只脚正好贴着地 */
  return { fl1, fl2, bl1, bl2, y: 25.6 - low - r * 3.2 * smooth(seg(abs(sin(a.step)), 0.55, 1)), head: -a.lean * 0.45 + lerp(-0.03 + 0.03 * sin(a.step), -0.08 * a.high, r) };
}

/* ---------- 画：手边的东西，跟着人一起（人的坐标，朝右） ---------- */
/* 线轴：竹子的，缠着线。rot 转到哪 */
export function spool(g, P, x, y, rot, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.35); g.fillStyle = P.line; g.fillRect(-7.6, -6, 15.2, 12); g.fillStyle = P.cream[2]; g.fillRect(-4.6, -4.8, 9.2, 9.6); g.fillStyle = P.cream[0]; for (let i = 0; i < 3; i++) g.fillRect(-4.6, -4.2 + 3.1 * i + (rot * 0.9 % 1), 9.2, 1.7); for (const k of [-1, 1]) { g.fillStyle = P.bam[2]; g.fillRect(k * 5.6 - 1.5, -5.6, 3, 11.2); g.fillStyle = P.bam[0]; g.fillRect(k * 5.6 - 1.5, -5.6, 1.7, 11.2); } g.fillStyle = P.red[0]; g.beginPath(); g.arc(7.4 + 1.2, 3.4 * sin(rot), 1.8, 0, TAU); g.fill(); g.restore(); }
/* 一只真燕子，朝右。fold 收着翅膀几成，an 扇翅膀 */
function bird(g, P, x, y, fold, an, face, s = 1, a = 1) { fade(g, a, () => { g.save(); g.translate(x, y); g.scale(face * s, s); g.lineJoin = g.lineCap = "round"; const B = "M8 -5.4Q6.4 -8.8 2.8 -8Q-1 -7.6 -4 -4L-12.4 -1.4L-6.6 -0.9L-11 2.2L-3.4 0.4Q2 1.6 5 -1.6Q6.4 -3 8 -5.4Z"; g.strokeStyle = "#e9f2ff"; g.lineWidth = 2.2; g.stroke(P2(B)); g.fillStyle = "#26334e"; g.fill(P2(B)); g.fillStyle = "#fff8ea"; g.fill(P2("M4.6 -3.6Q3.6 0.6 -2.6 0.1Q0 -2.6 4.6 -3.6Z")); g.fillStyle = "#c8482e"; g.beginPath(); g.arc(5, -4.6, 1.5, 0, TAU); g.fill(); g.fillStyle = "#0e1120"; g.fill(P2("M7.4 -6.6L10.6 -5.6L7.6 -4.9Z")); g.beginPath(); g.fillStyle = "#ffffff"; g.arc(4.7, -6.5, 0.75, 0, TAU); g.fill(); g.fillStyle = "#3d5078"; if (fold > 0.5) g.fill(P2("M1.4 -5.6Q-4 -4.6 -11 1.4Q-4 0.6 0.6 -1.4Z")); else { const w = sin(an * 34); g.beginPath(); g.moveTo(2.4, -5); g.quadraticCurveTo(-1, -6 - 11 * w, -7, -5 - 15 * w); g.quadraticCurveTo(-3.6, -3 - 5 * w, -2.4, -3); g.closePath(); g.strokeStyle = "#e9f2ff"; g.lineWidth = 1.4; g.stroke(); g.fill(); } g.restore(); }); }
/* A 是 rig-looks.js 的（A.H 把头上的点换算过来）；fh 前手、bh 后手 */
export function kiteHold(g, a, P, A, fh, bh) {
  const st = A.s.st, c = st === "idle" ? a.act : null, mend = c && c.id === "mend", sitting = c && c.id === "sit";
  if ((st === "idle" || (st === "run" && a.run < 0.5)) && !(mend && c.w > 0.5) && !(sitting && c.w > 0.5)) spool(g, P, bh[0] + 1, bh[1] + 0.6, a.crank);
  if (!c) return; const t = c.t, e = smooth(min(1, c.w * 1.4));
  if (mend) { if (a.held) { swallow(g, P, bh[0] + 5, bh[1] - 5.5, 17.5, { rot: 0.3 + 0.03 * sin(t * 3), lit: a.ready }); for (let i = 0; i < (c.dabs || 0); i++) { const p = [[10.4, -12], [-1.4, -14.6], [15, -7.4]][i]; g.fillStyle = [P.red, P.gold, P.red][i][1]; g.beginPath(); g.arc(bh[0] + p[0], bh[1] + p[1], 1.6, 0, TAU); g.fill(); } }
    if (t > FIX.got && t < FIX.blow + 0.1) { g.save(); g.translate(fh[0], fh[1]); g.rotate(0.55); g.lineCap = "round"; for (const [q, w] of [[P.line, 3.4], [P.bam[1], 1.7]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 5); g.stroke(); } g.fillStyle = P.line; g.beginPath(); g.moveTo(-2.4, 4.4); g.lineTo(2.4, 4.4); g.lineTo(0, 11); g.fill(); g.fillStyle = P.red[0]; g.beginPath(); g.moveTo(-1.2, 6); g.lineTo(1.2, 6); g.lineTo(0, 9.8); g.fill(); g.restore(); } return; }
  if (c.id === "bird") { const B = BIRD, H = [bh[0] + 11, bh[1] - 9], hop = 5 * abs(sin(PI * seg(t, B.hop, B.hop + 0.24))); if (c.end && t < B.go) { const k = 1 - c.w; bird(g, P, H[0] + 60 * k, H[1] - 30 * k, 0, A.an, 1, 1, c.w); return; } if (t < B.land) { const k = smooth(seg(t, 0.15, B.land)); if (k > 0) bird(g, P, lerp(96, H[0], k), lerp(-92, H[1], k) - 8 * sin(PI * k), k > 0.96 ? 1 : 0, A.an, -1, 1, min(1, k * 5)); } else if (t < B.go) bird(g, P, H[0], H[1] - hop, 1, A.an, t > B.hop + 0.12 ? 1 : -1); else { const k = t - B.go; bird(g, P, H[0] + 96 * k, H[1] - 50 * k - 16 * k * k, 0, A.an, 1, 1, 1 - seg(k, 0.55, 0.9)); }
    for (const s of B.chirp) { const k = seg(t, s, s + 0.4); if (k > 0 && k < 1 && !c.end) fade(g, 1 - k, () => { g.strokeStyle = "#fff3d0"; g.lineWidth = 1.5; for (const i of [-0.5, 0, 0.5]) { const b = -0.5 + i, r = 13 + 5 * out(k); g.beginPath(); g.moveTo(H[0] + cos(b) * r, H[1] - 5 + sin(b) * r); g.lineTo(H[0] + cos(b) * (r + 4), H[1] - 5 + sin(b) * (r + 4)); g.stroke(); } }); } return; }
  if (sitting) for (const s of SIT.far) { const k = seg(t, s, s + 0.42), b = sin(PI * k) * e; if (b > 0) { const x = 104, y = -58; glow(g, "#ffd88a", x, y, 15, 0.7 * b); g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(x, y, 1.9 * b, 0, TAU); g.fill(); } } /* 远处的人看见了，拿灯回三下 */
}
/* 脚步：一小口尘土，跑起来往后卷 */
function footFx(g, q, k, P) { if (q.sm) { for (const s of [-1, 1]) { fade(g, 0.4 * (1 - k), () => { g.fillStyle = P.cream[2]; g.beginPath(); g.ellipse(q.x + s * (4 + 6 * k), q.y - 1 - 2 * k, 2.6 + 1.6 * k, 1.5, 0, 0, TAU); g.fill(); }); } return; } curl(g, P, q.x, q.gy - 2, 10 + 10 * k, 3.4, -q.f, min(1, k * 2), 0.55 * (1 - seg(k, 0.4, 1)), 1.6); }
/* 风筝尾巴上掉下来的一片纸 */
function bitFx(g, q, k, P) { const t = q.t; scrap(g, P, q.x + q.vx * t + 7 * sin(t * 5 + q.m), q.y + 46 * t, 2.1, t * 5 + q.m, [P.red, P.gold, P.jade][q.m % 3], 0.9 * (1 - seg(k, 0.6, 1))); }
/* 竿子插进地里的土、吹的一口气 */
function puffFx(g, q, k, P) { if (q.air) { curl(g, P, q.x, q.y, 12, 3.6, q.f, min(1, k * 2), 0.8 * (1 - seg(k, 0.5, 1)), 1.6); return; } for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; glow(g, P.cream[2], q.x + s * (4 + (6 + 3 * i) * out(k)), q.gy - 2 - 5 * k, 5 + 3 * k, 0.5 * (1 - k), 0.7); } }
export const MOVE_FX = { foot: footFx, bit: bitFx, puff: puffFx };
