/* 「限定」皮肤共用的一份账（2027-01-02）。只算数，不画人、不出声，也不碰判定。
   「元宵」是第一款，同样的东西写在自己的 yuanxiao-feier-fx.js 里；后面的限定都用这里的。限定要有什么，见 开发说明.md「皮肤品质」。
   用法：皮肤自己的 tick 里留一份 a.L = newLife(o)，每帧叫一次 ev = life(a.L, o, s, dt, c)。
     s：跟别的皮肤一样从模式那边要来的 { near 最近的对手多远, boss 首领 { x } 没有就是 null }
     c：{ form 这一下重击要换成哪个样子（0 不换），keep 收招以后那个样子再留几秒，big 大招的样子开着没有，roam 这会儿能不能用第二套走路（皮肤自己的条件），brave 不怕首领 }
   L 里记着：
     low 0~2 残血到哪一档（慢慢变过去），cut 两处破口 { v 0 好的 / 1 破着 / 2 补好了, k 变成这样多久了 }
     lord 首领在场，jolt 首领刚出来吓的那一下（1 → 0），hide 躲着（0~1）
     form 重击换的样子，formAt 换了多久；big 大招的样子（0~1）
     走：mv 在走（0~1）、run 走 0 跑 1、step 步子（弧度）、walk 这会儿是走、back 倒着退、rush 走得多快（0~1）、walkT 走了多久、vf 朝前多快（-1~1）
     两套走路：set 0 第一套 / 1 第二套，led 换到第二套多少（0~1，中间是正在换）
     跳：air 在天上（0~1）、fall 0 往上 1 往下、tug 这一把多猛（1 → 0）、hang 身子荡到哪（弧度，正数 = 脚甩在后面）、touch 刚落地（1 → 0）、upDash 这次闪避是往上的
   ev 是这一帧刚发生的事：{ pull 跳起来 0.6 / 第二跳 1, land 落地, cut 第几处刚破, mend 第几处刚补好, lord 首领刚出来, form 刚换成哪个（0 = 换回来）, was 换之前是哪个, big 大招的样子 1 刚开 / -1 刚关, led 1 刚换到第二套 / -1 刚换回来 } */
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => k * k * (3 - 2 * k);
const LOW = [0.6, 0.3]; /* 血少于这两条线破两次；多补回 8% 才算补上，免得在边上来回跳 */
const BUSY = new Set(["attack", "skill", "hurt", "stun", "dodge", "plunge", "feign", "aim", "block", "chase", "hover", "ko", "dead"]);

export const newLife = (o) => ({ low: 0, cut: LOW.map((v) => ({ v: o.hp > 0 && o.hp < v * (o.max || 1) ? 1 : 0, k: 9 })), lord: false, jolt: 0, hide: 0, form: 0, formAt: 9, formT: 0, big: 0, bigOn: false,
  mv: 0, run: 1, step: 0, walk: false, back: false, rush: 0, walkT: 0, vf: 0, moving: 0, rest: 0, soft: 0, calm: 0, quiet: 9, set: 0, setT: 0, led: 0, ledT: 0,
  air: 0, fall: 0, tug: 0, hang: 0, hangV: 0, touch: 0, upDash: false, vy: o.vy || 0, jumps: o.jumps | 0, ground: o.ground, st: o.st, hp: o.hp });

export function life(L, o, s, dt, c = {}) {
  const ev = {}, f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, to = (n, v, r) => { L[n] += (v - L[n]) * (1 - Math.exp(-dt / r)); if (abs(L[n] - v) < 0.002) L[n] = v; }, hurt = o.hp < L.hp - 0.5;
  /* 残血 */
  const hk = clamp(o.hp / max(1, o.max || o.hp || 1), 0, 1); L.cut.forEach((q, i) => { q.k += dt; if (down) return; if (q.v !== 1 && hk < LOW[i]) { q.v = 1; q.k = 0; ev.cut = i; } else if (q.v === 1 && hk > LOW[i] + 0.08) { q.v = 2; q.k = 0; ev.mend = i; } }); to("low", L.cut[0].v === 1 ? (L.cut[1].v === 1 ? 2 : 1) : 0, 0.15);
  /* 首领：刚出来吓一跳，以后一直躲着 */
  const lord = s.boss && abs(s.boss.x - o.x) < 1100 ? s.boss : null; if (lord && !L.lord && !down) { L.jolt = 1; ev.lord = true; } L.lord = !!lord; L.jolt = max(0, L.jolt - dt / 0.62); to("hide", lord && !c.brave && !down ? 1 : 0, 0.1);
  /* 形态：重击换一个，收招以后再留一会儿；大招开着的时候换另一个，两个不叠在一起 */
  const big = !!c.big && !down, want = big || down ? 0 : c.form || 0; L.formAt += dt; if (want) { L.formT = c.keep || 1.8; if (L.form !== want) { ev.was = L.form; ev.form = L.form = want; L.formAt = 0; } } else if (L.form) { L.formT -= dt; if (L.formT <= 0 || big || down) { ev.was = L.form; ev.form = L.form = 0; L.formAt = 0; } }
  if (big !== L.bigOn) { L.bigOn = big; ev.big = big ? 1 : -1; } to("big", big ? 1 : 0, big ? 0.06 : 0.1);
  /* 走还是跑：推得轻（速度 128 以下）、刚起步、倒着退是走。周围太平的时候起步先走 1 秒，键盘、摇杆推到底也看得到走路 */
  const v = max(abs(o.vx || 0), o.belt ? abs(o.vz || 0) : 0), mv = o.st === "run" && v > 12, back = mv && (o.vx || 0) * f < 0, start = mv && !L.moving, near = s.near ?? 9999; L.vf = clamp((o.vx || 0) * f / 260, -1, 1);
  L.calm = near > 420 && !lord && !hurt && !BUSY.has(o.st) ? L.calm + dt : 0; L.quiet = BUSY.has(o.st) || hurt ? 0 : L.quiet + dt; if (start) L.soft = L.rest > 0.2 ? (L.calm > 0.8 ? 1.05 : 0.26) : 0; if (L.calm <= 0) L.soft = min(L.soft, 0.26);
  /* 第二套走路：每次重新起步换一套，一口气跑满 6 秒也换。身边有人、刚打过、首领在、换了形态、倒着退，都只用第一套 */
  const roam = near > (L.led > 0 ? 210 : 260) && L.quiet > 0.6 && !lord && !down && !back && !L.form && !big && c.roam !== false; if (start && L.rest > 0.12) { L.set = roam ? 1 - L.set : 0; L.setT = 0; } else if (mv) { L.setT += dt; if (L.setT > 6) { L.setT = 0; L.set = roam ? 1 - L.set : 0; } } if (!roam) L.set = 0;
  L.ledT = mv && L.set ? 0.5 : max(0, L.ledT - dt); const led0 = L.led, on = roam && L.ledT > 0 && (o.st === "run" || o.st === "idle") && o.ground !== false; L.led = clamp(L.led + (on ? dt / 0.34 : -dt / (o.st === "run" || o.st === "idle" ? 0.26 : 0.09)), 0, 1); if (led0 < 0.5 && L.led >= 0.5) ev.led = 1; else if (led0 >= 0.5 && L.led < 0.5) ev.led = -1;
  L.moving = mv ? L.moving + dt : 0; if (mv) L.rest = 0; else if (o.st === "idle" && o.ground !== false) L.rest += dt; L.back = back; L.walk = mv && (back || v < 128 || L.moving < L.soft); if (mv) to("run", L.walk ? 0 : 1, 0.09); else if (o.st === "dodge") L.run = 1; else if (o.st !== "run" && o.st !== "jump") L.run = 0; to("mv", mv ? 1 : 0, 0.06);
  L.rush = clamp((v - 128) / 90, 0, 1); if (mv) L.step += lerp(clamp(v * 0.13, 7.5, lerp(15, 23, L.rush)), 13, L.run) * dt * (back ? -1 : 1); L.walkT = mv && L.walk ? L.walkT + dt : 0;
  /* 跳：对面联机过来的没有跳了几次，看往上冲的速度 */
  const vy = o.vy || 0, more = (o.jumps | 0) > L.jumps; if (o.st !== "dodge") L.upDash = false; else if (L.st !== "dodge") L.upDash = vy < -150; const fly = o.ground === false && (o.st === "jump" || L.upDash) && !down, pull = fly && (more || (vy < L.vy - 260 && vy < -240)) ? ((o.jumps | 0) > 1 || (!more && !L.ground) ? 1 : 0.6) : 0, ds = min(dt, 0.05);
  if (pull) { ev.pull = pull; ev.first = !!L.ground; L.tug = pull; L.air = max(L.air, 0.62); L.fall = 0; L.hangV += 2.6 * pull * (L.vf < -0.2 ? -1 : 1); } L.vy = vy; L.tug = max(0, L.tug - dt / 0.46); to("air", fly ? 1 : 0, fly ? 0.04 : o.ground ? 0.085 : 0.05); to("fall", clamp(0.5 + vy / 460, 0, 1), 0.07);
  if (o.ground && !L.ground) { ev.land = true; if (L.air > 0.4) L.touch = 1; } L.touch = max(0, L.touch - dt / 0.3); const e = smooth(L.fall); L.hangV += (((fly ? lerp(0.1 + 0.24 * L.vf, -0.06 - 0.12 * L.vf, e) : 0) - L.hang) * 120 - L.hangV * 9) * ds; L.hang = clamp(L.hang + L.hangV * ds, -0.55, 0.62); if (!fly) L.hang *= 1 - min(1, dt * 14); if (!Number.isFinite(L.hang)) L.hang = L.hangV = 0;
  L.jumps = o.jumps | 0; L.ground = o.ground; L.st = o.st; L.hp = o.hp; return ev;
}

/* ---------- 站着的小动作 ----------
   一个一个轮着来，中间歇一下。皮肤自己写 ACTS = { 名字: { T 多久, hand(t) 前手去哪, off(t) 后手去哪, lean 身子歪多少, head 头低多少, happy 笑 } }，没写就不动；"won" 是打光了的那个，T 不写 = 一直做到完。
   calm 这会儿能不能做（站稳了、没在打）。返回正在做的那个：t 做了多久、w 0~1 伸过去收回来、at(x) 刚好走到第 x 秒、fresh 刚开始 */
export function runActs(a, o, dt, { ACTS, ORDER, calm, won = false, gap = 0.9 }) {
  const idle = o.st === "idle"; if (!calm) { if (a.act && !idle) a.act = null; else if (a.act) a.act.end = true; a.at = a.an + 1.1; } if (a.act && a.act.id === "won" && !won) a.act.end = true; let fresh = false;
  if (won && calm && !(a.act && a.act.id === "won")) { a.act = { id: "won", t: 0, w: 0 }; fresh = true; } else if (!a.act && calm && a.an >= (a.at || 0)) { a.acts = ((a.acts ?? -1) + 1) % ORDER.length; a.act = { id: ORDER[a.acts], t: 0, w: 0 }; fresh = true; }
  const c = a.act; if (!c) return null; const d = ACTS[c.id], t0 = c.t, T = d.T || 9999; c.t += dt; c.fresh = fresh; c.at = (x) => t0 < x && c.t >= x; const go = !c.end && c.t <= T - 0.28; c.w = clamp(c.w + (go ? dt : -dt) / 0.28, 0, 1); c.hand = d.hand ? d.hand(c.t) : null; c.off = d.off ? d.off(c.t) : null; c.lean = d.lean || 0; c.head = d.head || 0; c.happy = !!d.happy; if (!go && c.w <= 0) { a.act = null; a.at = a.an + gap + 0.3 * sin(a.an * 7) ** 2; } return c;
}

/* ---------- 几样大家都要的画法 ---------- */
/* 换形态那一下：一圈布从下往上旋。cols [边, 布, 亮边]，k 0~1，dir 往哪边转 */
export function swirl(g, cols, x, y, k, t, dir = 1) { const u = 1 - (1 - min(1, k * 1.25)) ** 2; for (let i = 0; i < 3; i++) { const v = clamp(u * 1.35 - i * 0.16, 0, 1), Y = y - 4 - 74 * v, r = (26 + 8 * sin(PI * v)) * (1 - 0.25 * i), a = t * 15 * dir + i * 2.1; if (v <= 0 || v >= 1) continue; const A = g.globalAlpha; g.globalAlpha = A * min(1, (1 - k) * 1.6); for (const [c, w] of [[cols[0], 10], [cols[1], 7.4], [cols[2], 1.8]]) { g.strokeStyle = c; g.lineWidth = w * (1 - 0.5 * v); g.beginPath(); g.ellipse(x, Y, r, r * 0.3, 0, a, a + 3.5); g.stroke(); } g.globalAlpha = A; } }
/* 在天上乱蹬的两条腿、往下落伸脚去够。t 走得多快自己给 */
export function kick(L, t, D = PI / 2) { const e = smooth(L.fall), s = smooth(min(1, L.tug * 1.5)), k = lerp(0.78, 0.42, e), leg = (q) => { const th = D + 0.3 - k * sin(q); return [th, th + 0.2 + 1.05 * max(0, cos(q))]; }, [f1, f2] = leg(t), [b1, b2] = leg(t + PI), mix = (v, str, reach) => lerp(lerp(v, reach, e * 0.72), str, s); return { fl1: mix(f1, D + 0.3, D - 0.62), fl2: mix(f2, D + 0.5, D - 0.2), bl1: mix(b1, D + 0.52, D + 0.12), bl2: mix(b2, D + 0.92, D + 0.5) }; }
/* 落地脚尖一点 */
export function tiptoe(L, head = 0, D = PI / 2) { const u = sin(PI * min(1, (1 - L.touch) * 1.25)); return { sx: 1, sy: 1, head: head + 0.16 * u, fl1: D - 0.16 - 0.42 * u, fl2: D + 0.05 + 0.5 * u, bl1: D + 0.16 - 0.05 * u, bl2: D + 0.14 + 0.72 * u, y: 1.6 + 2.6 * u }; }
/* 首领一出来吓得蹦起来 */
export function startle(L, head = 0, D = PI / 2) { const u = sin(PI * min(1, (1 - L.jolt) * 1.7)); return { head: head - 0.1 * u, fl1: D - 0.16 - 0.5 * u, fl2: D + 0.05 + 0.75 * u, bl1: D + 0.16 - 0.25 * u, bl2: D + 0.14 + 0.85 * u, y: 1.6 - 8 * u }; }
/* 走、跑的步子。big、knee 走和跑各一个 [走, 跑] */
export function stride(L, { big = [0.42, 0.8], knee = [0.6, 1.25], bob = [2, 3], sit = 1, D = PI / 2, lead = 0 } = {}) { const B = lerp(big[0] + 0.16 * L.rush, big[1], L.run), K = lerp(knee[0], knee[1], L.run), leg = (p) => { const th = D - lead - B * sin(p); return [th, th + lerp(0.1, 0.25, L.run) + K * max(0, cos(p))]; }, [fl1, fl2] = leg(L.step), [bl1, bl2] = leg(L.step + PI); return { sx: 1, sy: 1, fl1, fl2, bl1, bl2, y: 1 + sit * (1 - L.run) - abs(cos(L.step)) * lerp(bob[0], bob[1], L.run) }; }
/* 手抓着头顶上的东西吊着：绕着胸口荡，头抬起来看 */
export const dangle = (L, t, D) => { const s = smooth(min(1, L.tug * 1.5)), e = smooth(L.fall); return { x: 0, y: 0, rot: L.hang, sx: 1 - 0.07 * s, sy: 1 + 0.1 * s, ...kick(L, t, D), head: lerp(-0.34, 0.04, e) - 0.6 * L.hang }; };
/* 前手这会儿在哪（画面坐标，身子荡歪之前）。A 是 rig-looks.js 每层都给的那个 */
export const frontHand = (A) => { const P = A.P, s = A.T(2, -51), a = P.fa1 + P.lean, b = P.fa2 + P.lean; return [s[0] + cos(a) * 11 + cos(b) * 11, s[1] + sin(a) * 11 + sin(b) * 11]; };
/* 身子荡歪了（A.P.rot），把画笔转回横平竖直：绳子、头顶上的东西要直着画。p 绕哪一点转；返回要不要 restore */
export const upright = (g, A, p) => { g.save(); g.translate(p[0], p[1]); if (A.P.rot) g.rotate(-A.P.rot); };
/* 身上一点 p 在世界里离脚底多远（算上荡歪、抬高），光、火星从那儿出 */
export const outAt = (A, p) => { const r = A.P.rot || 0, c = cos(r), s = sin(r), Y = p[1] + 40; return [p[0] * c - Y * s + (A.P.x || 0), p[0] * s + Y * c - 40 + (A.P.y || 0)]; };
void TAU;
