/* 不死长夜的灯光（2027-01-01，站长看了 Godot 的 2D 灯光以后要的；没用 Godot，自己写的）。说明在 开发说明.md「灯光」。
   以前的灯只是画一圈光晕，人站过去不会变亮。现在每一帧先把附近的灯收齐，再做三件事：
   ① 光图：一张很小的图（一格 = 6 个单位），底色是夜里的暗，灯往上加亮，最后盖在整个画面上（overlay：中间灰 = 不变，暗的压暗，亮的照亮）；
   ② 墙上的影子：人和怪挡在灯前面，影子落在房子上，火一晃影子也晃；天上没有；
   ③ 地上的影子：落在石板路上，往灯的反方向倒，离灯越远拖得越长。
   只管画面：不碰血、不碰怪怎么走，也不用 Math.random，开着关着打出来的结果一样。
   只在老街区用（S.big）。剧情关卡、地宫、新分城有自己的光，不动。 */
const KEY = "msj_light", Q = 6, QS = 3, EDGE = 24, /* 光图一格 6 个单位；墙上的影子要看得出人形，一格 3 个 */ TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let on = true;
const read = () => { try { on = localStorage.getItem(KEY) !== "off"; } catch (_) { on = true; } };
read();
export const lightsOn = () => on;
export function setLights(v) { on = !!v; try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch (_) {} }
export const reloadLights = read;

/* 三个街区没有灯的地方有多暗（上面、下面），路灯什么颜色。128 = 跟以前一样亮 */
const DARK = [["#6a7190", "#3f4768"], ["#76647c", "#4f3c58"], ["#61747c", "#38525a"]], POST = ["#88ebed", "#ffaf74", "#cde591"];

const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const dots = new Map();
/* 一团光：中间亮，往外越来越淡。每种颜色画一次存着 */
export function dot(col) {
  let c = dots.get(col); if (c) return c; if (dots.size > 90) dots.clear();
  c = canvas(64, 64); const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32), rgb = col.slice(0, 7), a = (v) => rgb + Math.round(v * 255).toString(16).padStart(2, "0");
  q.addColorStop(0, a(1)); q.addColorStop(0.18, a(0.8)); q.addColorStop(0.4, a(0.42)); q.addColorStop(0.65, a(0.15)); q.addColorStop(0.85, a(0.035)); q.addColorStop(1, a(0));
  g.fillStyle = q; g.fillRect(0, 0, 64, 64); dots.set(col, c); return c;
}
/* 一条颜色：左边暗、中间透明、右边是灯的颜色 */
const strips = new Map();
function strip(col) { let c = strips.get(col); if (c) return c; if (strips.size > 60) strips.clear(); c = canvas(64, 1); const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, "#06041280"); q.addColorStop(0.12, "#06041280"); q.addColorStop(0.42, "#06041200"); q.addColorStop(0.58, col + "00"); q.addColorStop(0.88, col + "80"); q.addColorStop(1, col + "80"); g.fillStyle = q; g.fillRect(0, 0, 64, 1); strips.set(col, c); return c; }
const hex = (c) => (typeof c === "string" && /^#[0-9a-f]{6}/i.test(c) ? c.slice(0, 7) : null);
/* 会发光的怪：多大、什么颜色、多亮 */
const SHINE = { torcher: [150, "#ff9a4c", 0.55], lantern: [260, "#bcd2ff", 0.7], wisp: [130, "#a8ffd0", 0.5], frostling: [130, "#9fe0ff", 0.4], boss: [300, "#8a6cff", 0.7] };

/* A：game.js 递过来的工具。R：{ col 角色的光、haz 地上的火、items(add, cam, W) 街上的东西、lamps(g) 房子自己的灯、walls(g) 房子的样子、floor(x, y) 脚下的地、mine() 皮肤自己带的灯：[[x, y, 照多远, 颜色, 多亮, 影子多实], …] } */
export function lightKit(A, R) {
  const S = () => A.S(); let lm = null, lg, sm, sg, mm, mg, list = [], cast = [], flashes = [], live = false, low = false, W = 0, H = 0, cam = 0, up = 0, ground = 0, who = [], turn = 0;
  /* 光图、墙上的影子隔一帧轮着重算（省一半力气）：没重算的那一帧，照镜头挪了多少把旧的挪过去贴。镜头一下子跳远了就马上重算 */
  const LM = { cam: 0, up: 0, ok: false }, SM = { cam: 0, up: 0, ok: false, n: 0, box: null }, stale = (q) => !q.ok || Math.abs(q.cam - cam) > EDGE - 8 || Math.abs(q.up - up) > EDGE - 8;
  const wob = (k, t) => 0.9 + 0.07 * Math.sin(t * 11 + k) + 0.05 * Math.sin(t * 23.7 + k * 2.3); /* 火苗一晃一晃 */
  /* 加一盏灯。c 颜色，a 多亮（1 左右），throws：挡在它前面的人会不会拖影子（数字越大影子越实） */
  function add(x, y, r, c, a, throws = 0) { c = hex(c); if (!c || a <= 0.02 || x + r < cam - EDGE || x - r > cam + W + EDGE) return; const q = { x, y, r, c, a, throws }; list.push(q); if (throws) cast.push(q); }
  /* 闪一下：爆炸、大招、大一点的火花 */
  function flash(x, y, r, c, life = 0.3, a = 1, throws = 0) { if (!on || flashes.length > 24 || !hex(c)) return; flashes.push({ x, y, r, c, life, a, throws, t: S() ? S().time : 0 }); }

  /* 每帧画之前：把这一屏的灯收齐。返回这一帧有没有灯光 */
  function gather(w, h, c, camY, G) {
    const s = S(); live = on && !low && !!s && !!s.big; if (!live) return false;
    W = w; H = h; cam = c; up = camY; ground = G; list = []; cast = []; const t = s.time, P = s.p, k = POST[s.district] || POST[0];
    for (let x = Math.ceil((cam - 220) / 310) * 310; x < cam + W + 220; x += 310) add(x, G - 49, 190, k, 0.4 + 0.02 * Math.sin(t * 4 + x), 0.9); /* 路边一盏一盏的小灯（vistas.js 的 paving） */
    if (R.items) R.items(add, t, wob);
    for (const f of s.foes) { if (f.st === "dead" || f.under) continue; const q = SHINE[f.type]; if (q) add(f.x, f.y - f.h * 0.6, q[0], q[1], q[2] * (f.type === "torcher" ? wob(f.x0 || 3, t) : 1), f.type === "lantern" ? 0.6 : 0); else if (f.ax2 && f.ax2.blaze) add(f.x, f.y - f.h * 0.5, 150, "#ff9a5c", 0.55 * wob(5, t)); else if (f.kind === "weiyuan") add(f.x, f.y - f.h * 0.5, 420, "#b06cff", 0.7); }
    for (const q of (s.shots || []).slice(0, 14)) add(q.x, q.y, 90, q.col || "#ffcf9a", 0.45);
    for (const q of R.haz ? R.haz() : []) if (q.k === "fire") add(q.x, q.y - 20, 110 + (q.r || 40) * 1.3, "#ff8a3c", 0.75 * wob(q.x, t) * clamp(q.life, 0, 1), 0.6);
    const col = R.col(); let n = 0;
    for (const a of s.arrows) if (n++ < 8) add(a.x, a.y, a.big ? 190 : 90, a.col || col, a.big ? 0.8 : 0.4);
    for (const a of s.waves.slice(0, 6)) add(a.x, a.y, 150 + 40 * (a.big || 1), col, 0.6);
    n = 0; for (const q of s.parts) { if (q.slash) { if (n++ < 6) add(q.x + q.face * 40, q.y, 190, q.col, 0.5 * q.life / 0.16); } else if (q.ring) { if (n++ < 6) add(q.x, q.y - 20, 250, q.col, 0.6 * q.life / 0.35); } else if (q.blast) add(q.x, q.y, q.r * 2.6, q.col, 1.25 * q.life / 0.34, 1); }
    for (const q of flashes) { const u = (t - q.t) / q.life; if (u >= 0 && u < 1) add(q.x, q.y, q.r * (0.7 + 0.3 * Math.sqrt(u)), q.c, q.a * (1 - u) * (1 - u * 0.4), q.throws); } flashes = flashes.filter((q) => t >= q.t && t - q.t < q.life);
    if (P && P.hp > 0) { add(P.x, P.y - 48, 300, "#aab2dc", 0.26); if (P.st === "skill") add(P.x, P.y - 56, 460, col, 0.5 + 0.08 * Math.sin(t * 30), 0.9); else if (P.buffT > 0) add(P.x, P.y - 50, 230, col, 0.3); } /* 人自己身边总是看得清 */
    if (P && R.mine) for (const q of R.mine()) add(q[0], q[1], q[2], q[3], q[4], q[5] || 0);
    who = bodies(); turn++; return true;
  }

  /* 谁会挡光：人和怪（在屏幕附近的） */
  function bodies() { const s = S(), L = []; const put = (f, w, h, fly) => { if (f.x > cam - 120 && f.x < cam + W + 120) L.push({ x: f.x, y: f.y, w, h, fly, face: f.face || 1, step: Math.abs(f.vx || 0) > 20 ? Math.sin((f.wob || f.anim || 0) * 8) : 0 }); }; if (s.p.hp > 0 && !s.p.hidden) put(s.p, 30, 92, !s.p.ground); for (const f of s.foes) if (f.st !== "dead" && !f.under && !(f.riseT > 0)) put(f, f.w, f.h, f.fly || !f.ground); return L; }

  /* ③ 地上的影子，在人和怪前面画（踩在自己影子上）。街面那片石板是斜着往下看的：影子整个人形落在石板上，往灯的反方向倒；
     站在屋檐、木板上的没有那么宽的地，只在脚边拖一条 */
  function floorShadows(ctx) {
    if (!live || !cast.length) return; const L = who, many = L.length > 20; ctx.save(); ctx.fillStyle = "#05040f";
    for (const b of L) {
      const fy = R.floor(b.x, b.y), lift = fy - b.y; if (lift > 190) continue;
      let A1 = null, a1 = 0.05, B1 = null, b1 = 0.07; for (const q of cast) { const d = Math.hypot(q.x - b.x, q.y - b.y + b.h * 0.5) / (q.r * 1.3); if (d >= 1) continue; const a = q.a * q.throws * (1 - d); if (a > a1) { B1 = A1; b1 = A1 ? a1 : 0.07; A1 = q; a1 = a; } else if (a > b1) { B1 = q; b1 = a; } }
      const one = (q, a) => {
        const dx = b.x - q.x, hl = Math.max(30, fy - q.y), fade = 1 - lift / 190, x = b.x - cam; a = clamp(a * 0.85, 0, 0.5) * fade;
        if (fy >= ground - 1) { const k = clamp(dx / (hl + 26), -1.7, 1.7); ctx.save(); ctx.transform(1, 0, -k, -0.34, x + lift * k * 0.5, fy + 3); ctx.globalAlpha = a; shape(ctx, { x: 0, y: 0, w: b.w, h: b.h, face: b.face, step: b.step }); ctx.restore(); return; }
        const dir = Math.sign(dx) || 1; let len = clamp(b.h * Math.abs(dx) / (hl + 30) * 0.95, 0, 130); if (len < 9) return; for (let i = 0; i < 3 && Math.abs(R.floor(b.x + dir * len, fy - 2) - fy) > 3; i++) len *= 0.6; /* 影子不伸出屋檐外面 */
        const half = b.w * 0.34, x1 = x + dir * len; ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(x - dir * half, fy + 1); ctx.quadraticCurveTo(x + dir * len * 0.3, fy - 3.4, x1, fy - 2.6); ctx.quadraticCurveTo(x1 + dir * b.w * 0.42, fy + 1, x1, fy + 5); ctx.quadraticCurveTo(x + dir * len * 0.3, fy + 6, x - dir * half, fy + 2.4); ctx.closePath(); ctx.fill();
      };
      if (A1) one(A1, a1); if (B1 && !many) one(B1, b1 * 0.85);
    }
    ctx.restore();
  }

  function size() { const w = Math.ceil((W + EDGE * 2) / Q), h = Math.ceil((H + EDGE * 2) / Q); if (lm && lm.width === w && lm.height === h) return; LM.ok = SM.ok = false; lm = canvas(w, h); sm = canvas(w * 2, h * 2); mm = canvas(w * 2, h * 2); lg = lm.getContext("2d"); sg = sm.getContext("2d"); mg = mm.getContext("2d"); }
  /* 一个人的黑影：头、身子、两条腿。很小很糊，够看了 */
  function shape(g, b) { const w = b.w * 0.5, h = b.h, s = b.step * w * 0.5; g.beginPath(); g.arc(b.x + b.face * 2, b.y - h * 0.87, Math.max(8, w * 0.52), 0, TAU); g.fill(); g.beginPath(); g.moveTo(b.x - w * 0.62, b.y - h * 0.78); g.lineTo(b.x + w * 0.62, b.y - h * 0.78); g.lineTo(b.x + w * 0.8, b.y - h * 0.26); g.lineTo(b.x + w * 0.5 + s, b.y); g.lineTo(b.x + w * 0.1 + s, b.y); g.lineTo(b.x, b.y - h * 0.24); g.lineTo(b.x - w * 0.1 - s, b.y); g.lineTo(b.x - w * 0.5 - s, b.y); g.lineTo(b.x - w * 0.8, b.y - h * 0.26); g.closePath(); g.fill(); }
  const world = (g, q = Q) => g.setTransform(1 / q, 0, 0, 1 / q, (EDGE - cam) / q, (EDGE - up) / q);

  /* ② 墙上的影子：从灯的位置往外放大，只落在房子上。画完背景、还没画人的时候贴，不会把人自己盖黑 */
  function wallShadows(ctx) {
    if (!live || !R.walls) return; size();
    if (stale(SM) || turn % 2) {
      const t = S().time, w = sm.width, h = sm.height; let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; SM.cam = cam; SM.up = up; SM.ok = true;
      sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = "source-over"; sg.globalAlpha = 1; if (SM.n) sg.clearRect(0, 0, w, h); sg.fillStyle = "#05040f";
      for (const q of cast) { if (n > 22) break; for (const b of who) { const dx = b.x - q.x, far = q.r * 0.8, d = Math.hypot(dx, b.y - b.h * 0.5 - q.y); if (d > far || n > 22) continue; const a = clamp(q.throws * q.a * (1 - d / far) * 1.05, 0, 0.44); if (a < 0.05) continue; n++; const k = 1.42 + 0.035 * Math.sin(t * 11 + q.x) + Math.max(0, 0.5 - Math.abs(dx) / 160), X = (q.x + dx * k - cam + EDGE) / QS, Y = (q.y + (b.y - q.y) * k - up + EDGE) / QS, rw = b.w * k / QS + 3; x0 = Math.min(x0, X - rw); x1 = Math.max(x1, X + rw); y0 = Math.min(y0, Y - b.h * k / QS - 4); y1 = Math.max(y1, Y + 2); sg.globalAlpha = a; world(sg, QS); sg.translate(q.x, q.y); sg.scale(k, k); sg.translate(-q.x, -q.y); shape(sg, b); } }
      SM.n = n; if (n) { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1), Math.ceil((ground - up + EDGE) / QS)); SM.box = x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null; /* 只贴有影子的那一小块 */
        mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, w, h); world(mg, QS); R.walls(mg); sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalAlpha = 1; sg.globalCompositeOperation = "destination-in"; sg.drawImage(mm, 0, 0); }
    }
    if (!SM.n || !SM.box) return; const [x, y, w, h] = SM.box; ctx.save(); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.drawImage(sm, x, y, w, h, x * QS - EDGE + SM.cam - cam, y * QS - EDGE + SM.up, w * QS, h * QS); ctx.restore();
  }

  /* ① 盖上去。在人、怪都画完以后，特效、数字之前：特效自己就是亮的 */
  function paint(ctx) {
    if (!live) return; size(); if (stale(LM) || turn % 2 === 0) bake(); ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "overlay"; ctx.imageSmoothingEnabled = true; ctx.drawImage(lm, -EDGE + LM.cam - cam, -EDGE + LM.up, W + EDGE * 2, H + EDGE * 2); ctx.restore();
  }
  function bake() {
    const s = S(), [c0, c1] = DARK[s.district] || DARK[0], w = lm.width, h = lm.height; LM.cam = cam; LM.up = up; LM.ok = true;
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = "source-over"; lg.globalAlpha = 1; const q0 = lg.createLinearGradient(0, 0, 0, Math.max(1, (ground - up + EDGE) / Q)); q0.addColorStop(0, c0); q0.addColorStop(0.45, c0); q0.addColorStop(1, c1); lg.fillStyle = q0; lg.fillRect(0, 0, w, h);
    world(lg); lg.globalCompositeOperation = "screen"; if (R.lamps) R.lamps(lg); /* screen：灯叠着灯也不会亮成一片白 */
    for (const q of list) { lg.globalAlpha = Math.min(1, q.a); lg.drawImage(dot(q.c), q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); if (q.a > 1) { lg.globalAlpha = Math.min(1, q.a - 1); lg.drawImage(dot(q.c), q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); } }
  }

  /* 怪身上：靠灯的那一边亮，另一边暗（像素风的怪先画在小图上，贴上去之前叫一次）。o 是 pixel.js 的小图 */
  function side(o, f) {
    if (!live) return; let best = null, a = 0; for (const q of list) { if (q.r < 100) continue; const d = Math.hypot(q.x - f.x, q.y - f.y + f.h * 0.5) / q.r; if (d >= 1 || Math.abs(q.x - f.x) < 6) continue; const v = q.a * (1 - d); if (v > a) { a = v; best = q; } }
    if (!best || a < 0.06) return; const g = o.ctx, half = Math.max(26, f.w * 0.75) * 1.3, d = best.x > f.x ? 1 : -1; g.save(); g.globalAlpha = clamp(a * 1.5, 0, 1); g.globalCompositeOperation = "source-atop"; g.translate(f.x - cam, 0); g.scale(d, 1); g.drawImage(strip(best.c), -half, f.y - f.h * 1.7, half * 2, f.h * 2.1); g.restore();
  }
  return { add, flash, gather, shadows(ctx) { wallShadows(ctx); floorShadows(ctx); }, paint, side, get live() { return live; }, get low() { return low; }, slow(v) { low = v; }, reset() { flashes = []; list = []; cast = []; who = []; LM.ok = SM.ok = false; } };
}
