/* 皮肤「锦鲤」（潮琳）站着、走路、跑步的小动作（2027-01-01，站长：「给锦鲤补小动作」）。只管画，不碰判定、移速、出招时间。
   记在 o.koifx（a）里，koi-chaolin-fx.js 的 tick 每帧叫一次 koiMoves；看它的有：holds.js 的 "chaolin-koi"（手和花枝）、koiPose（腿和头）、koi-chaolin.js（表情、头发、尾巴、手边的东西 koiHold）。
     站着轮流：swirl 手指画圈，带起一圈水珠 / preen 理理发间的荷花 / fly 蜻蜓停在花枝上，屏住气看，飞走了吹口气 / sit 站久了变出一片荷叶坐下，脚尖点水。
     走：一步一圈水纹，隔一步脚边开一朵小荷花，走过就谢。跑：贴着水面滑，左右脚换着蹬，两条尾鳍一左一右摆。
   出手、闪避、挨打、传送、瞄水潭、放大招的时候马上停；安稳 0.7 秒再开始。旁边 260 以内有对手就不坐下。
   别弄混的：能踩的水潭是又大又亮、有实边的池子。这里脚下的水纹、小荷花都又小又淡，没有实边。身边的小鱼 = 大招几格，头上那朵荷花 = 归潮，所以小动作里不加鱼，也不动那朵花开还是合。 */
import { pic, glow, lotus, pad } from "./koi-chaolin-fx.js?v=1798874049";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), pop = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; }, dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };

/* ---------- 站着的小动作 ----------
   T 多长，up 伸手、收手要多久；pass：花枝先换到后手，前手（hand）空出来；off 后手去哪；lean、head 身子和头往前低多少。手的坐标跟 holds.js 一样，脚底是 0 */
const ACTS = {
  swirl: { T: 3.5, up: 0.42, pass: true, hand: [20, -54], lean: 3, head: 0.05 },
  preen: { T: 2.9, up: 0.34, off: [-14.6, -69.4], lean: -5, head: -0.27 },
  fly: { T: 5.7, up: 0.3, lean: 0, head: 0.04 },
  sit: { T: 8.4, up: 0.42, pass: true, hand: [15, -33], lean: -4, head: 0.05 }
};
const ORDER = ["swirl", "preen", "fly", "sit"];
export const moves0 = (an) => ({ run: 1, mv: 0, step: 0, moving: 0, soft: 0, idle0: 0, act: null, acts: -1, at: an + 0.9, busy: -9, sit: 0, hush: 0, headA: 0, lean: 0, feet: 0, look: 0, lookY: 0, seat: 0, seatX: 0, wig: 0, puff: 9, tap: 9, lap: 0 });
const BUSY = new Set(["attack", "skill", "dodge", "hurt", "stun", "plunge", "aim", "ko", "dead", "chase"]);

/* 蜻蜓在哪（人的坐标，朝右）：飞进来，停一停，再落到花上；走的时候从头顶绕过去 */
const TIP = [38, -76], ROAD = [[0, 96, -122], [0.42, 62, -92], [0.62, 60, -94], [0.95, 74, -108], [1.12, 73, -106], [1.55, TIP[0], TIP[1]]], AWAY = [[3.95, TIP[0], TIP[1]], [4.25, 46, -100], [4.45, 47, -102], [5.3, -40, -150]];
const along = (L, t) => { if (t <= L[0][0]) return [L[0][1], L[0][2]]; for (let i = 1; i < L.length; i++) if (t <= L[i][0]) { const k = smooth((t - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return [lerp(L[i - 1][1], L[i][1], k), lerp(L[i - 1][2], L[i][2], k)]; } const e = L[L.length - 1]; return [e[1], e[2]]; };
const flyAt = (t) => { const L = t < 3.95 ? ROAD : AWAY, p = along(L, t), q = along(L, t + 0.03), on = t > 1.55 && t < 3.95; return { x: p[0] + (on ? 0 : 1.2 * sin(t * 31)), y: p[1] + (on ? 0 : 1.2 * sin(t * 23)), dir: on ? -1 : q[0] > p[0] + 0.2 ? 1 : q[0] < p[0] - 0.2 ? -1 : t < 1.55 ? -1 : 1, on, a: min(1, t / 0.25) * (1 - seg(t, 5, 5.3)) }; };

/* n = R.st()：near 最近的对手多远，aim 正在瞄水潭；add、say 是 tick 里的 */
export function koiMoves(o, a, n, dt, down, add, say) {
  const f = o.face || 1, to = (k, v, r) => { a[k] += (v - a[k]) * (1 - Math.exp(-dt / r)); if (abs(a[k] - v) < 0.002) a[k] = v; }, air = o.ground === false;
  if (BUSY.has(o.st) || n.flow || n.shift > 0 || n.aim || down) a.busy = a.an;
  /* 走、跑：推得轻、刚起步、倒着退都是走。忍斗里还有前后走（vz） */
  const vx = o.vx || 0, v = Math.hypot(vx, o.vz || 0), mv = o.st === "run" && v > 12, back = mv && vx * f < -12; a.moving = mv ? a.moving + dt : 0; if (mv && a.moving <= dt * 1.5) a.soft = a.idle0 > 0.2 ? 0.24 : 0; a.idle0 = mv ? 0 : a.idle0 + dt;
  const walk = mv && (back || v < 128 || a.moving < a.soft); if (mv) to("run", walk ? 0 : 1, 0.09); else if (o.st !== "run") a.run = o.st === "idle" ? 0 : 1; to("mv", mv ? 1 : 0, 0.07);
  const p0 = a.step; if (mv) a.step += lerp(clamp(v * 0.105, 6.4, 12), 10.5, a.run) * dt * (back ? -1 : 1); else if (!mv && abs(a.step) > 1e4) a.step = 0;
  if (mv && !air && !down && Math.floor(p0 / PI) !== Math.floor(a.step / PI)) {
    if (walk) { a.feet++; add("wade", 0.66, { x: o.x + f * (back ? -7 : 8), y: o.y, R: 15 }); if (a.feet % 2 && a.moving > 0.3) add("bud", 1.5, { x: o.x + f * (back ? -2 : 3), y: o.y + 1, m: a.feet % 4 === 1 ? 1 : -1 }); if (a.moving > 0.3) say("foot"); }
    else if (Math.floor(a.step / PI) % 2 === 0) { add("wade", 0.6, { x: o.x - f * 12, y: o.y, R: 17, n: 4 }); say("glide"); }
  }
  /* 站着 */
  const calm = o.st === "idle" && !air && a.an - a.busy > 0.7; if (o.st !== "idle" || air) { if (a.act && a.act.id === "fly" && a.act.t > 0.3 && a.act.t < 5) flee(a, o, f, add); a.act = null; } else if (!calm && a.act) { if (!a.act.end && a.act.id === "fly" && a.act.t > 0.3 && a.act.t < 5) { flee(a, o, f, add); a.act.gone = true; } a.act.end = true; } if (!calm) a.at = a.an + 0.9;
  if (a.act && a.act.id === "sit" && n.near < 220) a.act.end = true;
  if (!a.act && calm && a.an >= a.at) { let i = (a.acts + 1) % ORDER.length; if (ORDER[i] === "sit" && n.near < 260) i = 0; a.acts = i; a.act = { id: ORDER[i], t: 0, w: 0 }; }
  const c = a.act, d = c && ACTS[c.id]; let sit = 0, hush = 0, lx = 0, ly = 0, mood = null; a.wig = max(0, a.wig - dt / 0.9); a.puff += dt; a.tap += dt;
  if (c) {
    const t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x, go = !(c.end || t > d.T - d.up); c.w = clamp(c.w + (go ? dt : -dt) / (calm ? d.up : 0.12), 0, 1); c.pass = !!d.pass; c.hand = d.hand || null; c.off = d.off || null; c.lean = d.lean; c.tilt = 0;
    if (c.id === "swirl") { const b = ringTurn(t), u = seg(t, 0.35, 0.6) * (1 - seg(t, 2.75, 2.95)); c.hand = [20 + 2.8 * cos(b) * u, -54 + 2.8 * sin(b) * u + (t > 2.75 ? -3 * sin(PI * seg(t, 2.75, 3.05)) : 0)]; lx = 0.5; ly = 0.2 * sin(b); mood = t > 2.7 ? "smile" : null; for (let i = 0; i < 6; i++) if (at(0.6 + i * 0.3) && go) say("bead" + i); if (at(2.8) && go) { say("pop"); add("burst", 0.7, { x: o.x + f * RING[0], y: o.y + RING[1], f }); c.spent = true; } }
    else if (c.id === "preen") { const u = seg(t, 0.45, 0.6); c.off = [d.off[0] + 1.3 * sin(t * 9) * u, d.off[1] + 1 * cos(t * 7) * u]; if (at(0.55) || at(1.35)) { a.wig = 1; say("petal"); } if (at(1.95)) { say("gleam"); add("twinkle", 0.6, { x: o.x - f * 16, y: o.y - 78 }); } mood = t > 0.5 && t < 2.3 ? "rest" : null; }
    else if (c.id === "fly") { const q = flyAt(t); hush = go && t > 1 && t < 4.05 ? 1 : 0; lx = clamp((q.x - 12) / 60, -0.6, 0.7); ly = clamp((q.y + 66) / 70, -0.6, 0.4); if (at(0.1) || at(4)) say("wing"); if (at(1.6)) say("petal"); if (t > 4.35 && t < 4.95) { c.lean = 6 * sin(PI * seg(t, 4.35, 4.95)); mood = "blow"; lx = ly = 0; } else mood = hush && t > 1.5 ? "hold" : null; if (at(4.42) && go) { a.puff = 0; say("puff"); } if (at(3.95)) a.bob = 1; }
    else { sit = go ? 1 : 0; if (at(0.2)) { a.seatX = o.x - f * 3; say("sit"); add("wade", 0.7, { x: a.seatX, y: o.y, R: 20 }); } const k = (t - 1.5) / 0.92; if (go && k > 0 && Math.floor(k) !== Math.floor((t0 - 1.5) / 0.92)) { const i = Math.floor(k); a.tap = 0; a.lap = i; add("wade", 0.8, { x: o.x + f * 18, y: o.y, R: i % 4 === 3 ? 17 : 12, n: i % 4 === 3 ? 4 : 0 }); say("tap" + [0, 2, 1, 3, 2, 4, 3, 5][i % 8]); } mood = t > 1.2 ? (t % 3.4 < 1.9 ? "rest" : "smile") : null; lx = 0.3; ly = 0.5; }
    if (!go && c.w <= 0) { a.act = null; a.at = a.an + 1.1 + 0.9 * abs(sin(a.an * 7.3)); }
  }
  a.bob = max(0, (a.bob || 0) - dt / 0.8); to("sit", sit, sit ? 0.085 : o.st === "idle" ? 0.07 : 0.015); if (o.st !== "idle") a.sit = 0; a.seat = clamp(a.seat + (sit && a.act && a.act.t > 0.2 ? dt / 0.34 : -dt / (o.st === "idle" ? 0.3 : 0.16)), 0, 1); to("hush", hush, hush ? 0.12 : 0.05);
  const w = c ? smooth(c.w) : 0; to("headA", o.st === "idle" ? w * (c ? d.head : 0) + (c && c.id === "sit" ? 0.045 * sin(c.t * 3.4) * w : 0) : 0, 0.07); to("look", lx * w, 0.06); to("lookY", ly * w, 0.06); a.mood = w > 0.5 ? mood : null;
}
const ringTurn = (t) => -2.2 + 5.4 * max(0, t - 0.35), RING = [30, -58];
const flee = (a, o, f, add) => { const q = flyAt(a.act.t); add("flee", 0.75, { x: o.x + f * q.x, y: o.y + q.y, f }); };

/* 身体姿势：坐下、走、跑（腿、身子高低、头）。交给 rig.js 盖在原来的姿势上 */
export function koiPose(o) {
  const a = o.koifx; if (!a || !o._koi || o.ground === false || a.now.flow || a.now.shift > 0) return null;
  if (o.st === "idle") { const s = smooth(a.sit); if (s < 0.01) return a.headA ? { head: -a.lean * 0.45 + a.headA } : null; const k = a.act && a.act.id === "sit" ? a.act.t : 0, dip = (u) => (u < 0.16 ? smooth(u / 0.16) : 1 - smooth(seg(u, 0.24, 0.8))), m = a.tap < 0.92 && k > 1.5 ? dip(a.tap / 0.92) : 0, odd = a.lap % 2, L = odd ? 0 : m, R = odd ? m : 0, sw = 0.05 * sin(k * 2.1);
    return { head: -a.lean * 0.45 + a.headA, fl1: lerp(D - 0.2, 0.3 + 0.52 * L, s), fl2: lerp(D + 0.05, D - 0.5 + sw + 0.46 * L, s), bl1: lerp(D + 0.2, 0.5 + 0.36 * R, s), bl2: lerp(D + 0.15, D - 0.16 - sw + 0.16 * R, s) }; }
  if (o.st !== "run") return null; const r = a.run, head = -a.lean * 0.45 + 0.03 * sin(a.step) * (1 - r);
  const leg = (p) => { const th = D - 0.4 * sin(p); return [th, th + 0.08 + 0.58 * max(0, cos(p))]; }, [f1, f2] = leg(a.step), [b1, b2] = leg(a.step + PI), y = 1.6 - abs(cos(a.step)) * 1.8; if (r <= 0) return { fl1: f1, fl2: f2, bl1: b1, bl2: b2, y, head };
  const u = clamp(0.5 + 1.1 * sin(a.step), 0, 1), e = smooth(u), F = [D - 0.86, D - 0.1], B = [D + 0.72, D + 1.28], g1 = lerp(F[0], B[0], e), g2 = lerp(F[1], B[1], e) + 0.5 * sin(PI * e), h1 = lerp(B[0], F[0], e), h2 = lerp(B[1], F[1], e) + 0.5 * sin(PI * e); /* 滑：一只脚在前，一只脚往后蹬，换过来 */
  return { fl1: lerp(f1, g1, r), fl2: lerp(f2, g2, r), bl1: lerp(b1, h1, r), bl2: lerp(b2, h2, r), y: lerp(y, 5 - 3.4 * sin(PI * e), r), head };
}
/* 两条尾鳍、长发摆多少：跑的时候像鱼尾巴 */
export const koiSway = (a, i) => (!a || !a.mv ? 0 : a.mv * sin(a.step + (i ? 2.1 : 0)) * lerp(0.09, i ? 0.34 : 0.42, a.run) * (i ? -1 : 1));

/* ---------- 画 ---------- */
/* 蜻蜓：身子中间是 (0, 0)，头朝右。翅膀两张图换着扇，不扇的时候平摊着 */
const flyPic = (P, n) => pic("fly" + P.id + n, 34, 26, 4, (g) => {
  g.translate(19, 15); const A = P.id === "a", body = A ? "#1f8fa6" : "#d8932a", lite = A ? "#8ff0ea" : "#ffe7a0", ink = A ? "#0c3a4d" : "#2a1712", wing = (x, a, l, w, o) => { g.save(); g.translate(x, -1.4); g.rotate(a); g.globalAlpha = o; g.fillStyle = A ? "#e6fffb" : "#fff0c8"; g.strokeStyle = ink; g.lineWidth = 0.55; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3, -w, l * 0.9, -w * 1.1, l, -w * 0.1); g.bezierCurveTo(l * 0.9, w * 0.6, l * 0.4, w * 0.5, 0, 0); g.fill(); g.globalAlpha = o * 0.8; g.stroke(); dot(g, ink, l * 0.84, -w * 0.5, 0.7); g.restore(); };
  const up = n === 0 ? [-2.0, -1.55] : n === 1 ? [-2.9, -0.5] : [-2.5, -2.05]; if (n < 2) { wing(1.4, up[0] + 0.25, 12, 2.5, 0.55); wing(2.2, up[1] + 0.25, 12.5, 2.5, 0.55); }
  for (const [c, w] of [[ink, 3], [body, 1.9], [lite, 0.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, -0.2 - (c === lite ? 0.4 : 0)); g.quadraticCurveTo(-8, -1, -15, 0.6); g.stroke(); } g.strokeStyle = ink; g.lineWidth = 0.6; g.beginPath(); for (const x of [-4, -7, -10, -12.6]) { g.moveTo(x, -1.6); g.lineTo(x, 0.9); } g.stroke();
  g.fillStyle = ink; g.beginPath(); g.ellipse(2, -0.2, 4.1, 2.9, 0, 0, TAU); g.fill(); g.fillStyle = body; g.beginPath(); g.ellipse(2, -0.3, 3.2, 2.1, 0, 0, TAU); g.fill(); g.strokeStyle = ink; g.lineWidth = 0.7; g.beginPath(); for (const x of [1, 2.6, 4]) { g.moveTo(x, 1.6); g.lineTo(x + 0.6, 4.2); } g.stroke(); dot(g, ink, 6.6, -0.5, 2.6); dot(g, A ? "#ff8a5c" : "#c8324a", 6.9, -0.8, 1.8); dot(g, "#ffffff", 7.3, -1.5, 0.6);
  wing(0.8, up[0], 12.5, 2.7, 0.9); wing(2.6, up[1], 13, 2.7, 0.9);
});
function dragonfly(g, P, x, y, dir, a, rest, al, t) { fade(g, al, () => { g.save(); g.translate(x, y); g.scale(dir, 1); if (a) g.rotate(a); const n = rest ? ((rest % 1.7) < 0.14 ? 0 : 2) : Math.floor(t * 29) % 2; g.drawImage(flyPic(P, n), -19, -15, 34, 26); g.restore(); }); }
/* 手边的东西，跟着人一起画（人的坐标，朝右）：一圈水珠、蜻蜓、吹的那口气。tip 花枝尖在哪 */
export function koiHold(g, a, fh, tip) {
  const P = a.P, c = a.act; if (c && c.id === "swirl") {
    const t = c.t, e = (1 - seg(t, 2.78, 2.86)) * (c.end ? c.w : 1), b = ringTurn(t), N = 10, grow = out(seg(t, 0.5, 1.9)), r = 7 + 6 * grow; if (e <= 0 || t < 0.45) return; const cx = RING[0], cy = RING[1];
    fade(g, e, () => { glow(g, P.water[1], cx, cy, 22, 0.36 * grow); g.lineCap = "round"; const sweep = min(5.6, 5.4 * (t - 0.45)); for (const [col, w, o] of [[P.water[0], 3, 0.55], [P.water[1], 1.3, 0.9]]) fade(g, o, () => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, b - sweep, b); g.stroke(); });
      for (let i = 0; i < N; i++) { const s0 = 0.5 + i * 0.15, k = seg(t, s0, s0 + 0.42); if (k <= 0) continue; const q = b - 0.1 - i * TAU / N, X = cx + cos(q) * r, Y = cy + sin(q) * r, gx = cx - 6 + (i * 37 % 15), u = smooth(k), x = lerp(gx, X, u), y = lerp(-2, Y, u), z = (i % 3 ? 1.7 : 2.4) * (0.6 + 0.4 * u); dot(g, P.water[2], x, y, z + 0.8); dot(g, P.water[0], x, y, z); dot(g, P.water[1], x - 0.3, y - 0.4, z * 0.66); dot(g, "#ffffff", x - 0.6, y - 0.8, z * 0.28); } }); return;
  }
  if (c && c.id === "fly" && !c.gone) { const q = flyAt(c.t), k = q.on ? 1 : c.t < 1.55 ? seg(c.t, 1.2, 1.55) : 1 - seg(c.t, 3.95, 4.15), x = lerp(q.x, tip[0], k), y = lerp(q.y, tip[1] - 3.4, k), sh = q.on ? 0 : 0.14 * sin(c.t * 9); dragonfly(g, P, x, y, q.dir, q.on ? -0.16 : sh, q.on ? c.t : 0, q.a * (c.end ? c.w : 1), c.t); }
  if (a.puff < 0.7) { const k = a.puff / 0.7, m = [14, -61]; fade(g, 1 - k * k, () => { g.lineCap = "round"; for (const [i, s] of [[0, -0.28], [1, 0], [2, 0.26]]) { const u = out(min(1, k * 1.15 + 0.04)), x = m[0] + 6 + 30 * u * (i === 1 ? 1 : 0.8), y = m[1] + s * 34 * u; g.strokeStyle = "#ffffff"; g.globalAlpha *= 0.9; g.lineWidth = 1.5 * (1 - 0.5 * k); g.beginPath(); g.moveTo(x - 8, y - s * 8); g.quadraticCurveTo(x, y, x + 3, y - 3); g.arc(x + 2.2, y - 3.2, 2.4 * (0.5 + 0.5 * u), 0.6, -2.4, true); g.stroke(); dot(g, P.water[1], x + 7 * u, y + 2 - 3 * k, 1.5 * (1 - k)); } }); }
}
/* 脚下一圈水纹：细细两圈，很淡，没有水面 */
function wadeFx(g, q, k, P) { for (const [d, c, w] of [[0, P.rim, 1.5], [0.28, P.water[1], 1.1]]) { const e = clamp(k * 1.28 - d, 0, 1); if (e > 0 && e < 1) fade(g, 0.78 * (1 - e), () => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(q.x, q.y, 3 + (q.R - 3) * out(e), (3 + (q.R - 3) * out(e)) * 0.22, 0, 0, TAU); g.stroke(); }); }
  if (q.n) fade(g, 0.7, () => { g.fillStyle = P.water[1]; g.beginPath(); for (let i = 0; i < q.n; i++) { const t = q.t, vx = (-26 - 15 * i) * q.f * (q.R > 16 ? 1 : 0.4) + (i % 2 ? 14 : -8), y = q.y - (64 + 22 * (i * 7 % 3)) * t + 330 * t * t, x = q.x + vx * t; if (y < q.y) { g.moveTo(x + 1.5, y); g.arc(x, y, 1.5 * (1 - 0.5 * k), 0, TAU); } } g.fill(); }); }
/* 脚边的小荷花：冒出来、开、走过就合上沉下去。比水潭边上的小一多半 */
function budFx(g, q, k, P) { const up = pop(seg(k, 0, 0.2)), o = smooth(seg(k, 0.08, 0.32)) * (1 - smooth(seg(k, 0.5, 0.82))), e = 1 - smooth(seg(k, 0.68, 1)), x = q.x + q.m * 3, y = q.y + 3 * seg(k, 0.7, 1); fade(g, 0.72 * e * min(1, k * 12), () => { pad(g, P, x + q.m * 3.4, y, 5.6 * up, q.m > 0 ? 0.4 : 2.4, 0.3); lotus(g, P, x, y, 0.27 * up, o, q.m * 0.1 + 0.5 * q.m * seg(k, 0.6, 1)); }); }
/* 那圈水珠一弹，散开 */
function burstFx(g, q, k, P) { for (const [c, z] of [[P.water[2], 1.4], [P.water[0], 1], [P.water[1], 0.6]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.3, v = 34 + 26 * (i * 7 % 4) / 3, t = q.t, x = q.x + cos(a) * (13 + v * t), y = q.y + sin(a) * (13 + v * t) + 190 * t * t, r = (i % 3 ? 1.7 : 2.4) * z * (1 - 0.7 * k); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); } fade(g, 0.8 * (1 - k), () => { g.strokeStyle = P.rim; g.lineWidth = 1.6 * (1 - k); g.beginPath(); g.arc(q.x, q.y, 13 + 15 * out(k), 0, TAU); g.stroke(); }); }
function twinkleFx(g, q, k, P) { g.fillStyle = P.spark; g.beginPath(); for (const [x, y, r, d] of [[0, 0, 6, 0], [-8, 6, 3.6, 0.2], [7, -7, 3.2, 0.3]]) { const R = r * sin(PI * clamp(k * 1.4 - d, 0, 1)), X = q.x + x, Y = q.y + y; if (R < 0.4) continue; g.moveTo(X, Y - R); g.quadraticCurveTo(X, Y, X + R, Y); g.quadraticCurveTo(X, Y, X, Y + R); g.quadraticCurveTo(X, Y, X - R, Y); g.quadraticCurveTo(X, Y, X, Y - R); } g.fill(); }
/* 蜻蜓受惊飞走 */
function fleeFx(g, q, k, P) { dragonfly(g, P, q.x + q.f * (26 * k + 70 * k * k), q.y - 74 * k - 30 * k * k, q.f, -0.4, 0, 1 - seg(k, 0.6, 1), q.t); }
export const MOVE_FX = { wade: wadeFx, bud: budFx, burst: burstFx, twinkle: twinkleFx, flee: fleeFx };

/* 坐的那片大荷叶（人后面）：从水里冒出来，一根杆子托着 */
export function koiSeat(g, a, o) { const s = a.seat; if (s <= 0) return; const P = a.P, u = pop(s), f = o.face || 1, x = a.seatX, y = o.y, h = 20.5 * u - 1.6 * smooth(a.sit) + 0.5 * sin(a.an * 2.2), r = 35 * u; fade(g, min(1, s * 3), () => {
    g.lineCap = "round"; for (const [c, w] of [[P.leaf[2], 4.6], [P.leaf[0], 2.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - f * 5, y + 1); g.quadraticCurveTo(x - f * 7, y - h * 0.5, x, y - h); g.stroke(); }
    g.fillStyle = P.leaf[2]; g.beginPath(); g.ellipse(x, y - h + 2.4, r * 1.02, r * 0.23, 0, 0, TAU); g.fill(); pad(g, P, x, y - h, r, f > 0 ? 2.5 : 0.7, 0.23); }); }
/* 跑起来身后两道细水痕 */
export function koiWake(g, a, o) { const k = a.mv * a.run; if (k < 0.05 || o.ground === false || o.st !== "run") return; const P = a.P, f = (o.vx || 0) < 0 ? -1 : 1, y = o.y; for (const [d, L, c, w] of [[-1.6, 34, P.rim, 1.5], [1.8, 42, P.water[1], 1.3]]) fade(g, 0.5 * k, () => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 6; i++) { const u = i / 6, X = o.x - f * (2 + L * u), Y = y + d * (0.3 + u) + 0.9 * sin(u * 7 + a.step * 1.6) * u; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }); }
export const warmMoves = (P) => { for (let i = 0; i < 3; i++) flyPic(P, i); };
