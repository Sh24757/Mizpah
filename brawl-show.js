/* 长夜乱斗的大厅、选角色、结算后面那张 3D 画面（2026-12-26）：一个台子，角色站在上面，后面一圈慢慢转的光。
   站在哪、画多大由页面上的框决定（brawl-menu.js 的 .bl-spot）：框的底边正中就是脚下，框多高就画多高。
   头像也在这里拍：face(角色, 皮肤, 底色)，拍过的留着，选角色、进场、结算都用。 */
import { Mesh, rgb, tone, mix, place } from "./brawl-gl.js?v=1798876846";
import { Figure, flagCuts } from "./brawl-men.js?v=1798876846";
import { props } from "./brawl-map.js?v=1798876846";
import { KITS } from "./brawl-kits.js?v=1798876846";
import { openStage, sizeStage } from "./brawl-view.js?v=1798876846";

const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, rand = (a, b) => a + Math.random() * (b - a), ink = (c, a = 1) => { const q = rgb(c); return [q[0], q[1], q[2], a]; };

/* 台子：one 一个人站，three 三个人站（中间那个大一点） */
let beds = null;
function bed(m, x, z, r) {
  const o = { m: place(x, z, 0, Math.PI / 2), seg: 40 }; m.lathe([[r - 9, -17], [r + 2, -13], [r + 3, -7], [r - 1, -5]], "#4b3d8c", o); m.lathe([[r - 1, -5.4], [r + 4, -4.6], [r + 4, -2.2], [r - 2, -1]], "#d8932a", { ...o, gloss: 0.6 });
  m.lathe([[r - 2, -1.2], [r - 5, 0], [r * 0.72, 0.1]], "#a99cd6", o); m.lathe([[r * 0.72, 0.1], [r * 0.68, 0.2]], "#7d6cc0", o); m.lathe([[r * 0.68, 0.2], [r * 0.3, 0.3], [0, 0.3]], "#b9aee0", o);
}
const bedOf = (n) => { if (!beds) { beds = {}; for (const [k, L] of [["one", [[0, 0, 62]]], ["three", [[-94, -8, 45], [94, -8, 45], [0, 10, 52]]], ["tri", [[-59, -44, 42], [59, -44, 42], [0, 26, 50]]]]) { const m = new Mesh(); for (const q of L) bed(m, ...q); beds[k] = m.pack(); } } return beds[n]; };
const SEAT = { one: [[0, 0]], three: [[0, 10], [-94, -8], [94, -8]], tri: [[0, 26], [-59, -44], [59, -44]] }; /* 第一个站中间；框不够宽就站成三角 */

const light = (G) => { G.sun = [1.08, 1.04, 0.98]; G.shade = [0.68, 0.66, 0.84]; };
/* 屏幕上的一点，往后推到很远的地方：画背景用 */
const far = (G, x, y, k = 2.5) => { const D = G.D * k, q = G.q * G.H / 2, X = (x - G.W / 2) / q * D, Y = (G.H / 2 - y) / q * D, e = G.eye, u = G.up, b = G.back; return [e[0] + X, e[2] + Y * u[2] - b[2] * D, e[1] + Y * u[1] - b[1] * D]; }, farPx = (G, k = 2.5) => G.D * k / (G.q * G.H / 2);
function sky(G, c0, c1) { const B = G.under, a = far(G, -2, -2), b = far(G, G.W + 2, -2), c = far(G, G.W + 2, G.H + 2), d = far(G, -2, G.H + 2), p = ink(c0), q = ink(c1); G.tri(a, b, c, p, B, p, q); G.tri(a, c, d, p, B, q, q); }

/* ================= 头像 ================= */
const faces = new Map();
export function face(id, skin = "", bg = "#8f7bff", ready = false) { /* ready：只要拍过的，没拍过返回空 */
  const key = id + "|" + skin + "|" + bg, old = faces.get(key); if (old || ready) return old || ""; const G = openStage(null); if (!G || G.dead) return "";
  const W = G.W, H = G.H, sc = G.scale, S = 150, f = new Figure(id, skin); if (G.foggy) G.shroud(null); /* 争锋：打到一半拍头像，别把「看不见的地方」盖上来 */ G.scale = 1; G.resize(S, S, 1.6); G.look(0, 0, S * 60 / 66, { pitch: 0.12, z: 46, fov: 0.36 }); light(G); G.sky = [0, 0, 0]; G.time = 0;
  sky(G, mix(bg, "#ffffff", 0.34), tone(bg, 0.82)); for (let i = 0; i < 24; i++) f.step(1 / 30, { x: 0, y: 0, z: 0, ang: Math.PI / 2 + 0.38, vx: 0, vy: 0, look: 0.02 }); G.add(f.mesh, f.B, { shadow: false, line: 1.2 }); flagCuts(f, G, 3); G.render({});
  const c = document.createElement("canvas"); c.width = c.height = S * 1.6; c.getContext("2d").drawImage(G.cv, 0, 0); const url = c.toDataURL("image/png"); G.scale = sc; if (W) sizeStage(W, H); faces.set(key, url); return url;
}

/* ================= 台子上的画面 ================= */
export function makeShow(canvas) {
  const G = openStage(canvas), P = props(); let raf = 0, last = 0, W = 0, H = 0, spot = null, list = [], tint = ["#8f7bff", "#3c2a8a"], now = tint.map(rgb), mode = "", turn = 0, t = 0, idle = 5, jobs = [];
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h && (w !== W || h !== H || G.W !== w || G.H !== h)) { W = w; H = h; sizeStage(W, H); } };
  /* 换人、换颜色。o：{ spot 哪个框, list: [{ id, skin, win, sad }], tint: [上面, 下面], mode 旁边摆什么 } */
  function set(o) { if (o.spot) spot = o.spot; if (o.tint) tint = o.tint; if (o.mode !== undefined) mode = o.mode; if (o.list) { turn = 0; idle = rand(4, 7); list = o.list.map((q, i) => { const same = list[i] && list[i].id === q.id && list[i].skin === q.skin; return { ...q, fig: same ? list[i].fig : new Figure(q.id, q.skin), act: null, pop: same ? 1 : 0, n: 0 }; }); } }
  /* 摆一下出招的动作给人看 */
  function flourish(i = 0, n = null) { const q = list[i]; if (!q || q.act) return; const K = KITS[q.id], k = n ?? [0, 1, 2, "sup"][q.n++ % 4]; if (k === "sup") { const [T, a, b] = K.supT; q.act = { n: "sup", T: T * 1.5, A: a / T, B: b / T, k: 0 }; } else { const m = K.time({ k: {}, char: { id: q.id }, K }, k); q.act = { n: k, T: m.t * 1.35, A: m.a0 / m.t, B: m.a1 / m.t, k: 0 }; } }
  function draw(dt) {
    const r = spot.getBoundingClientRect(), o = canvas.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return; t += dt; G.time = t; const n = list.length, seat = n < 2 ? "one" : r.width / r.height > 1.9 ? "three" : "tri", k = seat === "one" ? Math.min(r.height / 106, r.width / 128) : seat === "tri" ? Math.min(r.height / 132, r.width / 206) : Math.min(r.height / 112, r.width / 286), foot = r.bottom - o.top - (seat === "tri" ? 22 : 17) * k - Math.max(0, r.height - (seat === "tri" ? 140 : 114) * k) * 0.42, /* 框比人高很多（手机竖屏）：往上挪一点 */ cx = r.left - o.left + r.width / 2, p = 0.17;
    G.look(-(cx - W / 2) / k, 0, 60 * k, { pitch: p, z: (foot - H / 2) / (k * cos(p)), fov: 0.42 }); light(G); now = now.map((c, i) => mix(c, tint[i], Math.min(1, dt * 6))); G.sky = now[1].map((v) => v / 255);
    /* 背景：上亮下深，光从角色背后一道一道转出去，底下一片圆点 */
    const B = G.under, u = farPx(G), my = foot - 48 * k, C = far(G, cx, my), R = Math.hypot(W, H) * u; sky(G, now[0], now[1]); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.07, w = 0.13, q = (b) => { const x = cos(b) * R, y = sin(b) * R; return [C[0] + x, C[1] + y * G.up[2], C[2] + y * G.up[1]]; }; G.tri(C, q(a - w), q(a + w), [255, 255, 255, 0.2], B, [255, 255, 255, 0.05], [255, 255, 255, 0.05]); }
    G.puff(C[0], C[1], C[2], 74 * k * u, [255, 255, 255, 0.42], 0, B); const st = Math.max(26, Math.min(W, H) / 17); for (let y = H * 0.6, j = 0; y < H + st; y += st * 0.86, j++) for (let x = (j % 2) * st / 2; x < W + st; x += st) { const s = (y / H - 0.58) * st * 0.95, q = far(G, x, y, 2.45); if (s > 0.6) G.puff(q[0], q[1], q[2], s * u, [...tone(now[1], 0.72), 0.34], 0.9, B); }
    /* 旁边摆的东西：看这会儿选的是哪种玩法 */
    if (n === 1 && mode) { const z = 3 * sin(t * 2.4); if (mode === "solo") { G.add(P.crate, place(-47, -30, 0, Math.PI / 2 + 0.35, 0.66)); G.add(P.light, place(47, -26, 6 + z, t * 1.4, 1.1)); } else if (mode === "mine") for (const [x, y, s, a] of [[-50, -22, 1.5, 0], [46, -34, 1.25, 1], [54, 4, 0.95, 2]]) G.add(P.gem, place(x, y, 3 + 3 * sin(t * 2.4 + a), t * 1.1 + a, s)); else if (mode === "ball") G.add(P.ball, place(48, 6, 14 + Math.abs(sin(t * 2.6)) * 16, t * 1.4, 0.95)); else G.add(P.safe0, place(-46, -34, 0, Math.PI / 2, 0.62)); }
    list.forEach((q, i) => {
      const [x, y] = SEAT[seat][i] || [0, 0]; q.pop += (1 - q.pop) * Math.min(1, dt * 11); if (q.act && (q.act.k += dt / q.act.T) >= 1) q.act = null;
      q.fig.step(dt, { x, y, z: 0, ang: Math.PI / 2 + (n > 1 ? -x * 0.0026 : 0.22) + (i ? 0 : turn), vx: 0, vy: 0, act: q.act, hold: q.win ? "win" : null, look: q.sad ? -0.34 : 0.04, scale: (n > 1 ? (i ? 0.98 : 1.1) : 1.12) * (0.82 + 0.18 * q.pop), squash: 1 + 0.1 * sin(q.pop * Math.PI) }); G.add(q.fig.mesh, q.fig.B, { flash: q.pop < 0.9 ? [1, 1, 1, 0.8 * (1 - q.pop)] : null, line: 1.15 }); flagCuts(q.fig, G, q.win ? 5 : 3); /* 霍纳的旗 */
    });
    if (n && !list[0].win && !list[0].sad && (idle -= dt) <= 0) { idle = rand(6, 11); flourish(); }
    for (let i = 0; i < 16; i++) { const a = i * 2.4, q = (t * (0.1 + (i % 5) * 0.022) + i * 0.137) % 1, d = 44 + (i * 37) % 70; G.puff(cos(a) * d * (n > 1 ? 1.7 : 1), sin(a) * 40 - 10, q * 124, 1.5 + (i % 3) * 0.7, [255, 246, 200, 0.9 * sin(q * Math.PI)], 0.2, G.glow); }
    G.render({ ground: n ? bedOf(seat) : null });
  }
  const work = () => { while (jobs.length) { const [el, fn] = jobs.shift(); if (el.isConnected) { fn(); return; } } }; /* 拍头像慢，一帧拍一个；页面已经换掉的就不拍了 */
  function loop(ms) { raf = requestAnimationFrame(loop); const dt = Math.max(0, Math.min(0.05, (ms - last) / 1000 || 0)); last = ms; size(); work(); if (spot && spot.isConnected && W) draw(dt); }
  return {
    G, set, flourish, spin(d) { turn += d; idle = 5; }, start() { if (raf) return; if (G.foggy) G.shroud(null); last = performance.now(); raf = requestAnimationFrame(loop); }, stop() { cancelAnimationFrame(raf); raf = 0; },
    later(el, fn) { jobs.push([el, fn]); }, get busy() { return jobs.length > 0; }, work, step(dt) { size(); draw(dt); }
  };
}
