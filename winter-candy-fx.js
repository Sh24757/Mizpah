/* 皮肤「糖霜」（喜灵）升限定（2027-01-02，站长：「我想把那个货郎和皮影戏变成限定的，还有糖霜和鹿铃」）：每帧看喜灵在干什么，记在 o.candyfx 里，姿势、特效、声音都从这里出。只管画，不改判定。
     形态：留杖 / 换位以后变成姜饼人（2.4 秒）；哄堂大笑变成雪人（4.6 秒），刚落地那会儿笑得肚子直抖。
     小动作：舔拐杖糖、摇一摇拆个惊喜盒、打喷嚏、堆个小雪人。
     两套走路轮着来：「蹦蹦跳」转着糖拐杖一蹦一蹦；「滚雪球」推着越滚越大的雪球，推到底就站到雪球上，拿拐杖当平衡杆。身边有人的时候只用第一套。
     跳：单独的一套，嘴里吹个泡泡糖把喜灵带起来；第二跳啪地破掉，再吹一个更大的。落地糊一脸，舔干净。旧的跳跃、空翻都不要。
     残血：礼物袋破个洞，礼物探出头来，走路还掉糖；再少，糖拐杖被啃掉一截，帽檐挂冰溜子，冻得直哆嗦。补回来，洞上贴一块糖霜星星，帽子贴张创可贴。
     首领来了：钻进礼物袋，只露帽子和眼睛，走路套着袋子一蹦一蹦。打光了：长出一棵圣诞树，灯一亮，举着手又跳又撒糖。
     大招好了：袋子上一串小彩灯亮起来（照得亮街）。
   画法在 winter-candy.js，样子在 winter-looks.js，闪避的雪橇还是 winter-sled.js。R 是模式那边给的：st() = { hv 留杖、换位一共几次, ul 大招几次, cane 拐杖插着没有, near 最近的对手多远, boss 首领 { x }, won 赢了 / 打光了 } */
import { sfx } from "./sfx.js?v=1798872440";
import { newLife, life, runActs, swirl, dangle, tiptoe, startle, stride } from "./limited.js?v=1798872440";
import { sledPose } from "./winter-sled.js?v=1798872440";
import { drawOrb } from "./xiling.js?v=1798872440";
import { CANDYC, snowball, mini, tree, glow, warmCandy, flake, sweet, gift } from "./winter-candy.js?v=1798872440";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), out = (k) => 1 - (1 - k) * (1 - k);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };
const fade = (g, a, fn) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); fn(); g.globalAlpha = A; };

/* ---------- 特效 ---------- q：x y 在哪，cx cy 跟着人走，f 朝哪，t 多久了，T 一共多久，s 乱数，gy 地面；k = t / T */
const bits = (g, q, n, cols, vx, vy, r, k) => { for (let i = 0; i < n; i++) { const a = rnd(i, q.s), b = rnd(i, q.s + 5), X = q.cx + (a - 0.5) * vx * out(k) * 2 + (q.push || 0) * out(k) * (0.4 + b), Y = min(q.gy - 2, q.cy - 46 - vy * b * k * 2.4 + 190 * k * k + (b - 0.5) * 44); g.save(); g.translate(X, Y); g.rotate(a * 7 + k * 9 * (b - 0.5)); g.fillStyle = cols[i % cols.length]; const z = r * (0.6 + 0.8 * b) * (1 - 0.5 * k); g.beginPath(); g.moveTo(-z, -z * 0.6); g.lineTo(z * 0.8, -z); g.lineTo(z, z * 0.7); g.lineTo(-z * 0.5, z); g.fill(); g.restore(); } };
const DRAW = {
  /* 变姜饼人：一圈糖霜旋上去，掉一地饼干渣；变回来只有渣 */
  crumb: (g, q, k) => { swirl(g, ["#5a2c12", q.on ? "#c07a3a" : "#c23f3f", "#fffaf0"], q.cx, q.cy, k, q.t, 1); fade(g, (1 - k) * 2, () => bits(g, q, q.on ? 14 : 9, ["#c07a3a", "#8c4f22", "#fffaf0", "#e0a25c"], 54, 60, 3.4, k)); },
  /* 变雪人：一大蓬雪裹上来；变回来雪壳碎开 */
  snow: (g, q, k) => { const e = 1 - k, u = out(k); glow(g, q.cx, q.cy - 46, 80, 0.5 * e); fade(g, e * 1.8, () => { for (let i = 0; i < 20; i++) { const a = i * TAU / 20 + q.s, r = (16 + 40 * rnd(i, q.s)) * u * (q.on ? 1 : 0.8); dot(g, i % 3 ? "#ffffff" : "#cfe6f8", q.cx + cos(a) * r, min(q.gy - 2, q.cy - 46 + sin(a) * r * 1.1 + 40 * k * k), (7.5 * e + 1) * (0.5 + 0.7 * rnd(i, 3))); } }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + q.s * 2; flake(g, q.cx + cos(a) * 58 * u, q.cy - 46 + sin(a) * 50 * u, 9 * e + 2, a + k * 3, e, "#ffffff", 1.8); } },
  /* 泡泡糖破了 */
  splat: (g, q, k) => { const e = 1 - k, u = out(k), r = q.r * (1 + 0.9 * u); fade(g, e * 1.4, () => { g.strokeStyle = "#f58abb"; g.lineWidth = 5 * e + 0.6; for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + q.s; g.beginPath(); g.arc(q.x, q.y, r, a, a + 0.5); g.stroke(); } for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.3, d = r * (0.8 + 0.7 * rnd(i, q.s)); dot(g, i % 3 ? "#f58abb" : "#ffe3ef", q.x + cos(a) * d, q.y + sin(a) * d + 30 * k * k, (1.6 + 2.6 * rnd(i, 4)) * e); } }); },
  /* 阿嚏：一股雪从嘴边喷出去，帽子上的雪抖下来 */
  achoo: (g, q, k) => { const e = 1 - k, u = out(k); fade(g, e * 1.6, () => { for (let i = 0; i < 16; i++) { const b = rnd(i, q.s), d = (14 + 66 * b) * u; dot(g, i % 3 ? "#ffffff" : "#bfe2fa", q.x + q.f * (14 + d), q.y - 52 + (rnd(i, 2) - 0.5) * (12 + d * 0.7) + 14 * k * k, (2 + 3.4 * rnd(i, 7)) * (0.4 + 0.6 * e)); } for (let i = 0; i < 9; i++) dot(g, "#ffffff", q.x - q.f * 4 + (rnd(i, 1) - 0.5) * (34 + 30 * u), min(q.gy - 2, q.y - 84 + 92 * k * k + 10 * rnd(i, 9)), 1.4 + 1.8 * rnd(i, 6)); }); },
  /* 撒糖：抛上去，落地弹一下 */
  toss: (g, q, k) => { const t = q.t, G = 620, a = (1 - k) * 4; for (let i = 0; i < (q.n || 6); i++) { const vx = q.f * (q.v || 0) + (rnd(i, q.s) - 0.5) * (q.w || 190), vy = -(q.up || 230) * (0.7 + 0.6 * rnd(i, q.s + 2)), fl = q.gy - 5 - (q.y + (q.dy ?? -66)); let h = vy * t + G * t * t / 2, x = vx * t; const tl = (-vy + Math.sqrt(vy * vy + 2 * G * max(1, fl))) / G; if (t > tl) { const r = t - tl, up = 90; h = min(fl, fl - up * r + G * r * r / 2); x = vx * (tl + min(r, 0.3) * 0.5); } const X = q.x + (q.dx || 0) * q.f + x, Y = q.y + (q.dy ?? -66) + h, rot = i + min(t, tl) * 8 * (i % 2 ? 1 : -1); if (i % 4 === 3) gift(g, X, Y, 4.6, rot * 0.5, min(1, a), i); else if (i % 4 === 1) { fade(g, min(1, a), () => { dot(g, "#3a1626", X, Y, 3.6); dot(g, CANDYC[i % 6], X, Y, 2.9); dot(g, "#ffffff", X - 0.9, Y - 1, 0.9); }); } else sweet(g, X, Y, 3.5, rot, min(1, a), i); } },
  /* 雪球散了 */
  burst: (g, q, k) => { const e = 1 - k, u = out(k); fade(g, e * 2, () => { for (let i = 0; i < 15; i++) { const b = rnd(i, q.s), a = -PI * (0.06 + 0.88 * b), d = (q.r * 0.5 + 44 * rnd(i, 4)) * u; dot(g, i % 4 ? "#ffffff" : "#c3daf0", q.x + q.f * 20 * u + cos(a) * d, min(q.gy - 2, q.gy - q.r + sin(a) * d * 0.9 + 70 * k * k), (q.r * 0.34 * e + 1.2) * (0.4 + 0.7 * rnd(i, 7))); } }); },
  /* 糖渣、碎片（刚破的那一下） */
  chip: (g, q, k) => fade(g, (1 - k) * 2, () => bits(g, q, 9, ["#e2403f", "#fffaf0", "#f0c95a", "#3f9a5f"], 60, 70, 3, k)),
  /* 补好了：几颗糖霜亮晶晶 */
  mend: (g, q, k) => { for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + q.s, r = lerp(40, 8, out(k)); flake(g, q.cx + cos(a) * r, q.cy - 44 + sin(a) * r, 5 * sin(PI * k) + 1, a + k * 4, sin(PI * k), i % 2 ? "#fff3c4" : "#ffffff", 1.6); } },
  /* 舔一口，亮一下 */
  yum: (g, q, k) => { for (let i = 0; i < 3; i++) { const u = clamp(k * 1.4 - i * 0.16, 0, 1); flake(g, q.cx + q.f * (20 + i * 7), q.cy - 70 - 15 * u - i * 5, 3.6 * sin(PI * u) + 0.4, u * 3, sin(PI * u), i % 2 ? "#ffffff" : "#ffe08a", 1.4); } },
  /* 脚后面扬起的雪 */
  puff: (g, q, k) => fade(g, (1 - k) * 1.4, () => { for (let i = 0; i < 5; i++) dot(g, i % 2 ? "#ffffff" : "#cfe3f4", q.x - q.f * (6 + 20 * rnd(i, q.s) * out(k)), q.gy - 2 - 11 * rnd(i, 3) * out(k), (3.6 - 2 * k) * (0.6 + 0.6 * rnd(i, 5))); }),
  /* 大笑，一个一个「哈」往外蹦 */
  ha: (g, q, k) => { g.save(); g.globalAlpha *= sin(PI * min(1, k * 1.1)); g.textAlign = "center"; g.font = "bold 17px 'Songti SC','Noto Serif SC',serif"; g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = "#a8262f"; g.fillStyle = "#ffffff"; g.translate(q.cx + q.f * (26 + 22 * out(k)) * (q.m || 1), q.cy - 84 - 24 * k); g.rotate(0.2 * (q.m || 1)); g.strokeText("哈", 0, 0); g.fillText("哈", 0, 0); g.restore(); }
};
const world = (g, cam, fn) => { g.save(); g.translate(-cam, 0); g.lineCap = g.lineJoin = "round"; fn(); g.restore(); };
const each = (g, a, ks) => { for (const q of a.fx) if (ks.includes(q.k)) DRAW[q.k](g, q, q.t / q.T); };

/* ---------- 小动作 ---------- 手在哪写在 holds.js（拐杖要换拿法，不是挪一挪手就行） */
const ACTS = { lick: { T: 2.7, happy: true }, gift: { T: 3.2 }, sneeze: { T: 2.3 }, snowman: { T: 4.3 }, won: {} }, ORDER = ["lick", "gift", "sneeze", "snowman"];
export const SNEEZE = 1.36, POPPED = 1.3; /* 第几秒打出来、第几秒盒子弹开 */

/* ---------- 身体姿势 ---------- 交给 rig.js 盖在原来的姿势上；滑雪橇的时候用雪橇的 */
export function candyPose(o) {
  const sled = sledPose(o); if (sled) return sled; const a = o.candyfx; if (!a || !o._sled) return null; const L = a.L, air = o.ground === false, c = a.act, cold = L.low > 1.05 ? 0.9 * sin(a.an * 47) * min(1, L.low - 1) : 0;
  if (air && o.st === "jump") { const t = a.an * 15, e = smooth(L.fall), p = dangle(L, t); return { ...p, lean: -4 * PI / 180, head: lerp(-0.7, -0.36, e) - 0.5 * L.hang + 0.05 * sin(t * 0.8) }; } /* 叼着泡泡糖，仰着头，两条腿乱蹬 */
  if (!["idle", "run"].includes(o.st) || air) return null; if (o.st === "idle" && L.jolt > 0.01 && L.hide < 0.5) return startle(L); if (o.st === "idle" && L.touch > 0.01 && L.hide < 0.5) return tiptoe(L);
  if (L.hide > 0.5) { const h = L.mv * abs(sin(L.step * 0.5)), sit = 5.5 * smooth(L.hide); return { sx: 1, sy: 1, x: cold, y: sit - 19 * h, rot: 0.1 * sin(L.step * 0.5) * L.mv, fl1: D - 0.2, fl2: D + 0.25, bl1: D + 0.05, bl2: D + 0.3, head: L.mv > 0.3 ? -0.06 : 0.16 * sin(a.an * 1.9) }; } /* 套着袋子 */
  if (L.led > 0.5) { const r = L.run * L.mv, R = a.ball, up = smooth(r), push = stride(L, { big: [0.5, 0.5], knee: [0.7, 0.8], bob: [2, 2], lead: -0.22 }), ride = stride({ ...L, step: L.step * 1.25, run: 1 }, { big: [0.5, 0.62], knee: [0.8, 1.05], bob: [2, 2] }), q = {}; for (const n of ["fl1", "fl2", "bl1", "bl2"]) q[n] = lerp(push[n], ride[n], up); return { sx: 1, sy: 1, ...q, x: lerp(0, 3 * sin(a.an * 4.2), up), y: lerp(push.y + 6 * (1 - seg(R, 11, 22)), ride.y - 2 * R + 1, up) - 9 * sin(PI * up), rot: 0.09 * sin(a.an * 4.2) * up, head: lerp(0.02, -0.08, up) }; } /* 推着滚、站在上头 */
  const big = L.big > 0.5, mv = o.st === "run";
  if (big) { const s = sin(L.step), lol = a.lol; if (mv) return { sx: 1 + 0.05 * abs(cos(L.step)), sy: 1 - 0.06 * abs(cos(L.step)), y: 1 - 10 * abs(s), rot: 0.06 * s, fl1: D - 0.3 * s, fl2: D - 0.3 * s + 0.2, bl1: D + 0.3 * s, bl2: D + 0.3 * s + 0.2, head: 0.05 * s }; const j = sin(a.an * 34) * lol; return { sx: 1 + 0.03 * j, sy: 1 - 0.035 * j, y: 1 - 2.4 * abs(sin(a.an * 17)) * lol, rot: -0.1 * lol + 0.03 * sin(a.an * 2.2), fl1: D - 0.1, fl2: D, bl1: D + 0.1, bl2: D + 0.1, head: -0.2 * lol + 0.05 * sin(a.an * 17) * lol }; } /* 雪人：一蹦一蹦；笑得直抖 */
  if (L.form === 1) { if (mv) { const s = sin(L.step), B = lerp(0.42, 0.62, L.run); return { sx: 1, sy: 1, y: 1.4 - 2.6 * abs(cos(L.step)), rot: 0.13 * s, fl1: D - B * s, fl2: D - B * s, bl1: D + B * s, bl2: D + B * s, head: -0.09 * s }; } const w = sin(a.an * 5.4); return { sx: 1, sy: 1, rot: 0.07 * w, y: 1 - 1.4 * abs(w), fl1: D - 0.26, fl2: D - 0.2, bl1: D + 0.24, bl2: D + 0.28, head: -0.05 * w }; } /* 姜饼人：腿不会弯，僵着一摇一摆 */
  if (mv) { const s = sin(L.step), r = L.run, hop = abs(s), leg = (q) => { const v = sin(q), th = D - 0.34 * v - 0.55 * max(0, v), run = D - 0.84 * v; return [lerp(th, run, r), lerp(th + 0.14 + 1.15 * max(0, v), run + 0.25 + 1.3 * max(0, cos(q)), r)]; }, [fl1, fl2] = leg(L.step), [bl1, bl2] = leg(L.step + PI); return { sx: 1, sy: 1, x: cold, fl1, fl2, bl1, bl2, y: lerp(1 - 8 * hop, 1 - 3.4 * abs(cos(L.step)), r), rot: lerp(0.05, 0.03, r) * s, head: lerp(-0.06 + 0.1 * sin(L.step * 2), 0.03 * s, r) }; } /* 蹦蹦跳：一条腿抬高，另一条蹬地 */
  if (!c) return { sx: 1, sy: 1, x: cold }; const w = smooth(c.w), t = c.t;
  if (c.id === "lick") { const l = t < 0.35 || t > 2.2 ? 0 : sin((t - 0.35) * 7.4); return { sx: 1, sy: 1, x: cold, head: w * (0.02 - 0.17 * l), y: 1 - 1.2 * w * max(0, l) }; }
  if (c.id === "gift") { const u = t - POPPED, j = u > 0 ? Math.exp(-4 * u) : 0; return { sx: 1, sy: 1, x: cold, head: w * (t < POPPED ? 0.24 + 0.06 * sin(t * 30) * seg(t, 0.3, 0.5) : -0.34 * j + 0.07 * sin(t * 17) * seg(u, 0.4, 0.7)), y: 1 - 8 * sin(PI * seg(u, 0, 0.26)) - 1.6 * abs(sin(t * 8.5)) * seg(u, 0.5, 0.8), rot: -0.08 * j }; }
  if (c.id === "sneeze") { const i = 0.24 * smooth(seg(t, 0.25, 0.5)) + 0.3 * smooth(seg(t, 0.72, 1.18)), b = t > SNEEZE ? Math.exp(-4.6 * (t - SNEEZE)) : 0; return { sx: 1, sy: 1, x: cold, head: t < SNEEZE ? -i * w : 0.62 * b * w, lean: t < SNEEZE ? -0.16 * i * w : 0.5 * b, y: 1 - 2 * i * w - 7 * sin(PI * seg(t, SNEEZE, SNEEZE + 0.18)), fl1: D - 0.16 - 0.3 * b, fl2: D + 0.05 + 0.3 * b, bl1: D + 0.16 + 0.2 * b, bl2: D + 0.14 + 0.5 * b }; } /* 啊……啊……嚏 */
  if (c.id === "snowman") { const d = w * smooth(seg(t, 0.1, 0.4)) * (1 - smooth(seg(t, 2.7, 3))), j = t > 3 ? abs(sin((t - 3) * 9)) * w : 0; return { sx: 1, sy: 1, x: cold, lean: 0.5 * d + 0.07, head: 0.18 * d, y: 1 + 7 * d + 1.4 * sin(t * 15) * d - 6 * j, fl1: D - 0.62 * d - 0.14, fl2: D + 0.62 * d + 0.1, bl1: D - 0.2 * d + 0.14, bl2: D + 1.1 * d + 0.16 }; }
  if (c.id === "won") { const j = abs(sin(a.dance * 5.2)) * w; return { sx: 1, sy: 1, y: 1 - 13 * j, rot: 0.07 * sin(a.dance * 5.2) * w, fl1: D - 0.16 - 0.5 * j, fl2: D + 0.05 + 0.8 * j, bl1: D + 0.16 - 0.1 * j, bl2: D + 0.14 + 0.9 * j, head: -0.16 * w }; }
  return { sx: 1, sy: 1, x: cold };
}

/* ---------- 每帧看一眼在干什么 ---------- */
function tick(o, R) {
  let a = o.candyfx; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.candyfx = { an: o.anim, st: o.st, L: newLife(o), key: "", act: null, at: o.anim + 1.1, fx: [], n: 0, hv: null, ul: null, uT: 0, lol: 0, lolN: 0, blow: 0, big: 0, gum: 0, ball: 0, dist: 0, roll: 0, tree: 0, dance: 0, lit: 0, mini: null, hat: 0, drop: 1.2, cane: false, toss: 0, s: {} }; warmCandy(); }
  const s = R.st(), dt = clamp(o.anim - a.an, 0, 0.1), f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor(o.x, o.y); a.an = o.anim; a.s = s; (o.rig || (o.rig = {})).cd = a; /* holds.js 从这里看 */
  for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T); const add = (k, T, q) => { a.fx.push({ k, T, t: 0, x: o.x, y: o.y, cx: o.x, cy: o.y, f, gy, s: a.n++ % 97, ...q }); if (a.fx.length > 24) a.fx.shift(); }, say = (k) => (o.fx ? sfx.from(o) : sfx).candy(k);
  const hv = a.hv != null && s.hv > a.hv && !down, ul = a.ul != null && s.ul > a.ul && !down; a.hv = s.hv; a.ul = s.ul; a.uT = ul ? 4.6 : hv || down ? 0 : max(0, a.uT - dt); a.cane = !!s.cane;
  const L = a.L, ev = life(L, o, s, dt, { form: hv ? 1 : 0, keep: 2.4, big: a.uT > 0 }), act0 = a.act;
  if (ev.cut != null) { add("chip", 0.8); say(ev.cut ? "crack" : "rip"); } if (ev.mend != null) { add("mend", 0.7); say("ice"); } if (ev.lord) say("hide"); if (ev.form != null) { add("crumb", 0.5, { on: ev.form }); say(ev.form ? "bake" : "crunch"); } else if (hv) { L.formAt = 0; add("crumb", 0.5, { on: 1 }); say("bake"); } if (ev.big) { add("snow", 0.6, { on: ev.big > 0 }); say(ev.big > 0 ? "snowman" : "crunch"); }
  /* 雪人刚落地，笑两秒：肚子抖，「哈」一个一个往外蹦 */
  a.lol += ((a.uT > 2.6 ? 1 : 0) - a.lol) * (1 - Math.exp(-dt / 0.07)); if (a.uT > 2.6 && (a.lolN -= dt) <= 0) { a.lolN = 0.26; add("ha", 0.7, { m: a.n % 2 ? 1 : -1 }); }
  /* 泡泡糖：往上带着喜灵，往下掉慢慢瘪；第二跳啪地破掉，再吹一个更大的；落地、出招也会破 */
  const air = o.ground === false && o.st === "jump" && !down, pop = (say1) => { add("splat", 0.26, { x: o.x + f * (20 + 6 * a.blow), y: o.y - 74 - 20 * a.blow, r: (a.big ? 25 : 18) * a.blow }); say(say1); };
  if (ev.pull) { if (ev.first) o.rig.sp = null; if (ev.pull > 0.9) { if (a.blow > 0.3) pop("pop"); a.big = 1; a.blow = 0.2; } else { a.big = 0; a.blow = 0.06; } a.gum = 0; } if (air) a.blow += (lerp(1, 0.66 + 0.05 * sin(a.an * 31), smooth(L.fall)) - a.blow) * (1 - Math.exp(-dt / (a.blow < 0.8 ? 0.05 : 0.12))); else if (a.blow > 0.3) { pop("pop"); if (o.ground && !down) a.gum = 0.95; a.blow = 0; a.big = 0; } else a.blow = a.big = 0; a.gum = o.st === "idle" || o.st === "run" ? max(0, a.gum - dt) : 0;
  /* 雪球：推着走越滚越大，推到底站上去 */
  if (L.led > 0.01) { const v = (o.vx || 0) * f * dt; a.dist += abs(v); a.ball = 10 + 13 * (1 - Math.exp(-a.dist / 210)); a.roll += v / a.ball; if (L.mv > 0.4 && Math.floor(a.dist / 46) !== Math.floor((a.dist - abs(v)) / 46)) { add("puff", 0.45, { x: o.x + f * 6 }); say("roll"); } } else { a.dist = 0; a.ball = 10; }
  if (ev.led < 0) { const up = smooth(L.run * L.mv); add("burst", 0.5, { x: o.x + f * lerp(a.ball + 9, 0, up), r: a.ball }); say("crunch"); }
  if (L.hide > 0.5 && L.mv > 0.4 && Math.floor(L.step * 0.5 / PI) !== Math.floor((L.step * 0.5 - 7 * dt) / PI)) { add("puff", 0.4); say("hop"); } else if (L.led < 0.1 && L.hide < 0.5 && L.mv > 0.5 && L.walk && !L.form && L.big < 0.1 && L.walkT > 0.3 && Math.floor(L.step / PI) !== Math.floor((L.step - 8 * dt) / PI)) { add("puff", 0.4); say("skip"); }
  /* 袋子破了：走着走着掉颗糖 */
  a.drop -= dt * (L.mv > 0.4 ? 1 : 0.3); if (L.cut[0].v === 1 && a.drop <= 0 && !down && L.hide < 0.3) { a.drop = 1.5; add("toss", 1.3, { n: 1 + (a.n % 2), dx: -24, dy: -32, v: -50, w: 50, up: 70 }); }
  const calm = o.st === "idle" && o.ground !== false && !down && !s.cane && !L.lord && !L.form && L.big < 0.1 && L.led < 0.1 && L.quiet > 0.6 && a.gum <= 0, c = runActs(a, o, dt, { ACTS, ORDER, calm: calm || (o.st === "idle" && !!s.won && o.ground !== false && !down && L.quiet > 0.6), won: !!s.won });
  if (c) { if (c.id === "lick") { if (c.at(0.6) || c.at(1.45)) { say("lick"); add("yum", 0.7); } } else if (c.id === "gift") { if (c.at(0.35)) say("shake"); if (c.at(POPPED)) { say("boing"); add("toss", 0.9, { n: 5, dx: 20, dy: -58, v: 20, w: 150, up: 150 }); } if (c.at(POPPED + 0.5)) say("giggle"); } else if (c.id === "sneeze") { if (c.at(0.3) || c.at(0.78)) say("ah"); if (c.at(SNEEZE)) { say("achoo"); add("achoo", 0.7); a.hat = 1; } } else if (c.id === "snowman") { if (c.fresh) a.mini = { x: o.x + f * 31, y: gy, f: -f, b: 0, t: 0, melt: 0, hold: true }; for (const x of [0.5, 0.95, 1.4, 1.85]) if (c.at(x)) say("pat"); if (c.at(2.5)) say("tada"); if (a.mini) a.mini.b = max(a.mini.b, seg(c.t, 0.35, 2.6)); } else if (c.id === "won" && c.fresh) say("jingle"); }
  if (a.mini) { const m = a.mini; m.t += dt; if (m.hold && (!c || c.id !== "snowman")) { m.hold = false; m.t = 0; } if (!m.hold) { if (m.b < 0.9 || m.t > 5) m.melt += dt / 1.1; } if (m.melt >= 1) a.mini = null; }
  const won = !!c && c.id === "won"; a.tree = clamp(a.tree + (won ? dt / 1.3 : -dt / 0.4), 0, 1); a.dance = won ? a.dance + dt : 0; if (won && a.tree > 0.9) { a.toss -= dt; if (a.toss <= 0) { a.toss = 0.605; add("toss", 1.5, { n: 6, dx: 0, dy: -84, w: 230, up: 190 }); } } else a.toss = 0;
  a.hat = max(0, a.hat - dt / 0.5); { const l = (o.en || 0) >= 100 && !down && !(o.sealT > 0) ? 1 : 0; if (l && a.lit < 0.02) say("ready"); a.lit += (l - a.lit) * (1 - Math.exp(-dt / 0.18)); if (abs(a.lit - l) < 0.004) a.lit = l; }
  /* 换了拿法：手从现在的地方接着走 */
  const pose = L.hide > 0.5 ? "s" : L.led > 0.5 ? (L.run * L.mv > 0.5 ? "u" : "p") : L.big > 0.5 ? (a.lol > 0.5 ? "l" : "b") : L.form ? "g" : a.act && o.st === "idle" ? a.act.id : "", key = pose + (a.cane ? "-" : ""); if (key !== a.key) { a.key = key; if (o.st === "run" || o.st === "idle") o.rig.hs = null; } void act0;
  a.st = o.st; for (const q of a.fx) { q.cx = o.x; q.cy = o.y; } return a;
}

/* ---------- 给两边模式叫的 ---------- */
/* 所有人后面：圣诞树 */
export function candyBack(g, o, cam, R) { const a = tick(o, R); if (a.tree > 0.01) world(g, cam, () => tree(g, o.x - (o.face || 1) * 74, R.floor(o.x, o.y) + 1, a.tree, a.an)); }
/* 人后面：推着的雪球（站上去的时候）、堆好的小雪人 */
export function candyUnder(g, o, cam) { const a = o.candyfx; if (!a) return; world(g, cam, () => { each(g, a, ["puff"]); if (a.mini) mini(g, a.mini.x, a.mini.y, a.mini.f, a.mini.b, a.an, a.act && a.act.id === "snowman" && a.act.t < 2.7 ? 0 : 1, smooth(min(1, a.mini.melt))); }); }
/* 人前面 */
export function candyOver(g, o, cam) { const a = o.candyfx; if (!a || !a.fx.length) return; world(g, cam, () => each(g, a, ["crumb", "snow", "burst", "toss", "chip", "mend", "splat", "achoo", "yum", "ha"])); }
/* 灯照亮街（lights.js 的 mine）：大招好了袋子上的彩灯，打光了的圣诞树 */
export const candyLight = (o) => { const a = o.candyfx; if (!a || !o._sled || !(o.hp > 0)) return []; const L = []; if (a.lit > 0.02) L.push([o.x - 18 * (o.face || 1), o.y - 40, 190, "#ffd98a", 0.44 * a.lit]); if (a.tree > 0.5) L.push([o.x - 74 * (o.face || 1), o.y - 70, 330, "#ffe3a0", 0.7 * (a.tree - 0.5) * 2]); return L; };
/* 竞技场头顶的血条、名字要往上让多少：泡泡糖、站在雪球上、雪人的礼帽 */
export const candyTop = (o) => { const a = o.candyfx; if (!a) return 0; const L = a.L; return max(a.blow * (a.big ? 52 : 38), L.led > 0.5 ? 2 * a.ball * smooth(L.run * L.mv) : 0, 12 * L.big); };
/* 笑脸铃铛：惊喜盒里弹出来的那颗 */
export const jack = drawOrb;
void snowball;
