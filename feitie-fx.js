/* 皮肤「飞帖」（闲材）：每帧看闲材在干什么，记在 o.ftfx 里。只管画，不改判定。
   形态：遁地、钻出来换成信使；焚卷后果断那几秒换成烧帖。
   两套走路：贴墙小步、回头看；第二套信纸铺开当滑板，跑起来信拽着人。
   跳：一封信折成纸鹤把人托上去；第二跳纸鹤再扇一下。 */
import { sfx } from "./sfx.js?v=1798876846";
import { newLife, life, runActs, swirl, dangle, tiptoe, startle, stride } from "./limited.js?v=1798876846";

const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) * (1 - k);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const fade = (g, a, fn) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); fn(); g.globalAlpha = A; };
const world = (g, cam, fn) => { g.save(); g.translate(-cam, 0); g.lineCap = g.lineJoin = "round"; fn(); g.restore(); };
const each = (g, a, ks) => { for (const q of a.fx) if (ks.includes(q.k)) DRAW[q.k](g, q, q.t / q.T); };

function crane(g, x, y, s, flap, burn) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = burn ? "#e8a060" : "#f3ead6";
  g.beginPath(); g.moveTo(0, -6); g.lineTo(10, 1); g.lineTo(0, 4); g.lineTo(-10, 1); g.closePath(); g.fill();
  g.fillStyle = burn ? "#a84828" : "#2f6a72";
  g.beginPath(); g.moveTo(-2, 0); g.lineTo(-16, -4 - flap * 6); g.lineTo(-8, 2); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(2, 0); g.lineTo(16, -4 - flap * 6); g.lineTo(8, 2); g.closePath(); g.fill();
  g.restore();
}

const DRAW = {
  fold: (g, q, k) => { swirl(g, ["#14343a", q.on ? "#b4332c" : "#1f4a52", "#f3ead6"], q.cx, q.cy, k, q.t, -1); },
  scrap: (g, q, k) => fade(g, (1 - k) * 2, () => { for (let i = 0; i < 8; i++) { const a = rnd(i, q.s); g.save(); g.translate(q.cx + (a - 0.5) * 42 * out(k), q.cy - 34 - 26 * rnd(i, 2) * k + 64 * k * k); g.rotate(a * 7); g.fillStyle = i % 2 ? "#f3ead6" : "#b4332c"; g.fillRect(-2.4, -1.6, 4.8, 3.2); g.restore(); } }),
  blaze: (g, q, k) => fade(g, (1 - k) * 1.6, () => { for (let i = 0; i < 14; i++) { const a = rnd(i, q.s), u = out(k); g.save(); g.translate(q.cx + (a - 0.5) * 150 * u, q.cy - 36 - 50 * rnd(i, 3) * u + 40 * k * k); g.rotate(a * 9 + k * 4); g.fillStyle = i % 3 ? "#e8a060" : i % 2 ? "#f3ead6" : "#b4332c"; g.fillRect(-3.2, -2.2, 6.4, 4.4); g.restore(); } g.save(); g.globalAlpha = (1 - k) * 0.55; g.strokeStyle = "#e8a060"; g.lineWidth = 3; g.beginPath(); g.ellipse(q.cx, q.cy - 28, 28 + 90 * k, 12 + 28 * k, 0, 0, TAU); g.stroke(); g.restore(); }),
  seal: (g, q, k) => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.globalAlpha = sin(PI * k); g.fillStyle = i % 2 ? "#f0d080" : "#b4332c"; g.beginPath(); g.arc(q.cx + Math.cos(a) * lerp(28, 6, out(k)), q.cy - 42 + Math.sin(a) * lerp(22, 5, out(k)), 2.2, 0, TAU); g.fill(); } g.globalAlpha = 1; },
  step: (g, q, k) => fade(g, (1 - k) * 1.4, () => { g.fillStyle = "#f3ead6"; g.fillRect(q.x - 4, q.gy - 3, 8 * (1 - k) + 2, 1.6); }),
  lift: (g, q, k) => { crane(g, q.cx, q.cy - 78 - 18 * out(k), 0.9 + 0.2 * (q.big || 0), sin(k * PI), false); },
  flock: (g, q, k) => { for (let i = 0; i < 7; i++) { const u = clamp(k * 1.2 - i * 0.06, 0, 1); if (u > 0) crane(g, q.cx - q.f * (8 + i * 18), q.gy - 52 - 78 * u - (i % 2) * 10, 1.35, sin(q.t * 8 + i), false); } }
};

const ACTS = {
  seal: { T: 2.5, head: 0.12, lean: 4 },
  peek: { T: 2.3, head: -0.18, lean: -3 },
  fold: { T: 2.8, head: 0.1 },
  listen: { T: 2.4, head: -0.08 },
  won: {}
}, ORDER = ["seal", "peek", "fold", "listen"];

export function feitiePose(o) {
  const a = o.ftfx; if (!a || !o._ft) return null; const L = a.L, air = o.ground === false, c = a.act;
  if (air && (o.st === "jump" || L.upDash)) { const p = dangle(L, a.an * 14); return { ...p, sx: 1, sy: 1, head: -0.4 - 0.3 * L.hang }; }
  if (!["idle", "run"].includes(o.st) || air) return null;
  if (o.st === "idle" && L.jolt > 0.01 && L.hide < 0.5) return startle(L);
  if (o.st === "idle" && L.touch > 0.01) return tiptoe(L);
  if (L.hide > 0.5) return { sx: 1, sy: 1, y: 16, head: 0.34, fl1: D - 0.02, fl2: D + 0.38, bl1: D + 0.18, bl2: D + 0.42 };
  if (L.led > 0.5) { const s = stride(L, { big: [0.36, 0.55], knee: [0.4, 0.7], bob: [1.2, 2] }); return { ...s, sx: 1, sy: 1, lean: 10 * L.run * PI / 180, head: -0.05 }; }
  if (L.big > 0.5) { const s = sin(L.step); return o.st === "run" ? { sx: 1, sy: 1, y: 1 - 3 * abs(s), fl1: D - 0.36 * s, fl2: D - 0.2 * s, bl1: D + 0.36 * s, bl2: D + 0.2 * s } : { sx: 1, sy: 1, y: 1 - abs(sin(a.an * 4)) }; }
  if (L.form === 1) return o.st === "run" ? { ...stride(L), sx: 1, sy: 1, head: 0.08 } : { sx: 1, sy: 1, y: 3, head: 0.1 };
  if (o.st === "run") return { ...stride(L, { big: [0.34, 0.7], knee: [0.55, 1.2], bob: [1.6, 3] }), sx: 1, sy: 1, head: L.walk && !L.back && Math.sin(L.step) > 0.72 ? 0.28 : 0 };
  if (!c) return { sx: 1, sy: 1 }; const w = smooth(c.w);
  if (c.id === "won") { const j = abs(sin(a.dance * 5)) * w; return { sx: 1, sy: 1, y: 1 - 9 * j, head: -0.12 * w }; }
  return { sx: 1, sy: 1, head: (c.head || 0) * w, lean: (c.lean || 0) * w * PI / 180 };
}

function tick(o, R) {
  let a = o.ftfx; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) a = o.ftfx = { an: o.anim, L: newLife(o), key: "", act: null, at: o.anim + 1, fx: [], n: 0, fly: 0.4, dance: 0, lit: 0 };
  const s = R.st(), dt = clamp(o.anim - a.an, 0, 0.1), f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y;
  a.an = o.anim; (o.rig || (o.rig = {})).ft = a;
  for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const add = (k, T, q) => { a.fx.push({ k, T, t: 0, x: o.x, y: o.y, cx: o.x, cy: o.y, f, gy, s: a.n++ % 97, ...q }); if (a.fx.length > 22) a.fx.shift(); };
  const say = (k) => (o.fx ? sfx.from(o) : sfx).feitie(k);
  const dive = (o.st === "burrow" || o.st === "emerge") && !down, ult = !!s.ult && !down;
  const L = a.L, ev = life(L, o, s, dt, { form: dive ? 1 : 0, keep: 2.1, big: ult, roam: o.st !== "burrow" });
  if (ev.cut != null) { add("scrap", 0.65); say("tear"); }
  if (ev.mend != null) { add("seal", 0.6); say("seal"); }
  if (ev.lord) say("hide");
  if (ev.form != null) { add("fold", 0.45, { on: ev.form }); say(ev.form ? "fold" : "open"); }
  if (ev.big) { add("fold", 0.5, { on: ev.big > 0 }); if (ev.big > 0) add("blaze", 0.55); say(ev.big > 0 ? "burn" : "open"); }
  if (ev.pull) { if (ev.first && o.rig) o.rig.sp = null; add("lift", 0.42, { big: ev.pull > 0.9 }); }
  if (L.mv > 0.5 && L.walk && Math.floor(L.step / PI) !== Math.floor((L.step - 8 * dt) / PI)) { add("step", 0.35); say(L.led > 0.5 ? "slide" : "step"); }
  a.fly += ((L.air > 0.2 ? 1 : 0.35 + 0.25 * L.mv) - a.fly) * (1 - Math.exp(-dt / 0.12));
  const calm = o.st === "idle" && o.ground !== false && !down && !L.lord && !L.form && L.big < 0.1 && L.quiet > 0.6;
  const c = runActs(a, o, dt, { ACTS, ORDER, calm: calm || (o.st === "idle" && !!s.won && !down), won: !!s.won });
  if (c) { if (c.id === "seal" && c.at(0.5)) say("seal"); if (c.id === "fold" && c.at(0.4)) say("fold"); if (c.id === "won" && c.fresh) say("flock"); }
  const won = !!c && c.id === "won"; a.dance = won ? a.dance + dt : 0;
  if (won && a.fx.every((q) => q.k !== "flock")) add("flock", 2.2);
  const lit = (o.en || 0) >= 100 && !down ? 1 : 0; if (lit && a.lit < 0.02) say("ready"); a.lit += (lit - a.lit) * (1 - Math.exp(-dt / 0.16));
  const key = L.hide > 0.5 ? "h" : L.led > 0.5 ? "l" : L.big > 0.5 ? "b" : L.form ? "f" : "";
  if (key !== a.key) { a.key = key; if (o.rig && (o.st === "idle" || o.st === "run")) o.rig.hs = null; }
  for (const q of a.fx) { q.cx = o.x; q.cy = o.y; } return a;
}

export function feitieBack(g, o, cam, R) { tick(o, R); }
export function feitieMound(g, x, y, an, face) {
  g.save(); const wob = Math.sin(an * 10) * 1.6;
  g.fillStyle = "#1d555c"; g.beginPath(); g.ellipse(x, y + 2, 34 + wob, 11, 0, Math.PI, 0); g.fill();
  g.fillStyle = "#14343a"; g.fillRect(x - 20, y - 16 - wob, 40, 18);
  g.fillStyle = "#f3ead6"; g.fillRect(x - 18, y - 14 - wob, 36, 15);
  g.fillStyle = "#e7d7b0"; g.beginPath(); g.moveTo(x - 18, y - 14 - wob); g.lineTo(x, y - 26 - wob); g.lineTo(x + 18, y - 14 - wob); g.closePath(); g.fill();
  g.strokeStyle = "#c8b48a"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 10, y - 8 - wob); g.lineTo(x + 10, y - 8 - wob); g.stroke();
  g.fillStyle = "#d4453a"; g.beginPath(); g.arc(x + face * 1.5, y - 6 - wob, 3.6, 0, Math.PI * 2); g.fill();
  g.restore();
}
export function feitieUnder(g, o, cam) {
  const a = o.ftfx; if (!a) return;
  world(g, cam, () => {
    each(g, a, ["step"]);
    if (o.st === "burrow" && o.t > 0.18) feitieMound(g, o.x, o.y, o.anim, o.face || 1);
    if (a.L.led > 0.35 && o.ground !== false && o.st !== "burrow") {
      g.save(); g.translate(o.x, o.y + 1); g.scale(o.face || 1, 1); g.globalAlpha = 0.92 * a.L.led;
      g.fillStyle = "#1a2428"; g.beginPath(); g.moveTo(-30, 3); g.lineTo(-18, -10); g.lineTo(32, -9); g.lineTo(22, 4); g.closePath(); g.fill();
      g.fillStyle = "#f6efd8"; g.beginPath(); g.moveTo(-28, 2); g.lineTo(-17, -9); g.lineTo(30, -8); g.lineTo(21, 3); g.closePath(); g.fill();
      g.fillStyle = "#d4453a"; g.beginPath(); g.arc(3, -3.6, 3.6, 0, Math.PI * 2); g.fill(); g.restore();
    }
  });
}
export function feitieOver(g, o, cam) { const a = o.ftfx; if (!a || !a.fx.length) return; world(g, cam, () => each(g, a, ["fold", "scrap", "seal", "lift", "flock", "blaze"])); }
export const feitieLight = (o) => { const a = o.ftfx; if (!a || !o._ft || !(o.hp > 0)) return []; return a.L.big > 0.2 ? [[o.x, o.y - 46, 160, "#e8a060", 0.42 * a.L.big]] : []; };
export const feitieTop = (o) => { const a = o.ftfx; if (!a) return 0; return max(22 * a.fly, 34 * a.L.air); };
export function feitieHit(o, x, y) { const a = o.ftfx; if (!a) return; a.fx.push({ k: "scrap", T: 0.4, t: 0, x, y, cx: x, cy: y, f: o.face || 1, gy: o.y, s: a.n++ % 97 }); }
