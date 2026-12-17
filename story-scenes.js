/* 剧情模式的画面：对话场景的背景（全用代码画）、人物小人、石料堆。
   背景的名字（bg）在 story-data.js 里用：camp-dusk 工棚区傍晚 / temple 神殿内 / temple-gate 神殿门外 / temple-crowd 神殿门外站满人 / home-night 家里夜里 /
   site-day 工地白天 / site-dusk 工地傍晚 / shed-night 工棚夜里 / site-night 工地夜里 / site-dawn 工地天亮。
   加新背景：在 BGS 里加一个同名函数就行。 */
import { drawRig } from "./rig.js?v=1797547054";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 固定的伪随机：同一个种子每帧画出来一样，不会闪 */
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* 对话场景里人物画多大：按屏幕高、宽取小的那个 */
export function sceneScale(W, H) { return clamp(Math.min(H / 300, W / 230), 1.15, 2.6); }

/* 画一个人：原点在脚底。def = story-data.js 里 CAST 的一项 */
const charCache = new Map();
function charOf(def) {
  let c = charCache.get(def);
  if (!c) { c = { ...def, id: def.id || "story", _skin: "smooth" }; charCache.set(def, c); }
  return c;
}
export function drawFigure(ctx, def, x, gy, k, face, anim, rig, opt = {}) {
  const sc = k * (def.scale || 1);
  ctx.save();
  ctx.translate(x, gy);
  ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(0, 2, 18 * sc, 4 * sc, 0, 0, 7); ctx.fill();
  ctx.scale(face * sc, sc);
  drawRig(ctx, { face, st: opt.st || "idle", t: opt.t || 0, anim, vx: opt.vx || 0, vy: 0, ground: true, char: charOf(def), belt: false, glow: false }, def.colors, rig || {});
  ctx.restore();
}

/* 石料堆：西蒙躲在后面 */
export function drawPile(ctx, cx, gy, w, hgt, seed = 1, dark = 0) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const r = hash(seed * 7 + i), bw = w * (0.32 + r * 0.22), bh = hgt * (0.32 + hash(seed * 3 + i) * 0.2);
    const row = i < 3 ? 0 : 1, x = cx - w / 2 + (row ? w * 0.18 : 0) + (i % 3) * (w * (row ? 0.34 : 0.33)) + (r - 0.5) * 6, y = gy - bh - row * hgt * 0.42;
    ctx.fillStyle = i % 2 ? "#6f6656" : "#7d7362";
    ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = "rgba(255,240,210,0.12)"; ctx.fillRect(x, y, bw, 2);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x, y + bh - 3, bw, 3);
  }
  if (dark) { ctx.fillStyle = `rgba(8,6,14,${dark})`; ctx.fillRect(cx - w / 2 - 2, gy - hgt - 4, w + 8, hgt + 6); }
}

/* ---------------- 背景 ---------------- */
function sky(ctx, W, H, top, mid, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function ground(ctx, W, H, gy, col, line) {
  ctx.fillStyle = col; ctx.fillRect(0, gy, W, H - gy);
  ctx.fillStyle = line; ctx.fillRect(0, gy, W, 2);
}
function column(ctx, x, top, gy, w, body, shade, crack) {
  ctx.fillStyle = body; ctx.fillRect(x - w / 2, top, w, gy - top);
  ctx.fillStyle = shade; ctx.fillRect(x + w * 0.18, top, w * 0.32, gy - top);
  ctx.fillStyle = "rgba(255,230,190,0.08)"; ctx.fillRect(x - w / 2, top, 3, gy - top);
  ctx.fillStyle = body; ctx.fillRect(x - w * 0.7, top, w * 1.4, 12); ctx.fillRect(x - w * 0.7, gy - 14, w * 1.4, 14);
  if (crack > 0) {
    ctx.strokeStyle = "rgba(10,6,4,0.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); let cx = x - w * 0.1, cy = top + 20; ctx.moveTo(cx, cy);
    const L = (gy - top - 40) * clamp(crack, 0, 1);
    for (let d = 0; d < L; d += 18) { cx += (hash(d + x) - 0.5) * w * 0.5; cy += 18; ctx.lineTo(clamp(cx, x - w / 2 + 2, x + w / 2 - 2), cy); }
    ctx.stroke();
  }
}
function dust(ctx, W, H, t, n, col, speed) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = hash(i) * W, y = ((hash(i + 50) * H + t * speed * (0.6 + hash(i + 9))) % H);
    ctx.fillRect(x + Math.sin(t + i) * 4, y, 2, 2);
  }
}
function torch(ctx, x, y, t, s = 1) {
  const f = 0.85 + 0.15 * Math.sin(t * 13 + x) + 0.08 * Math.sin(t * 29 + x * 0.3);
  const g = ctx.createRadialGradient(x, y, 2, x, y, 120 * s * f);
  g.addColorStop(0, "rgba(255,190,110,0.35)"); g.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = g; ctx.fillRect(x - 130 * s, y - 130 * s, 260 * s, 260 * s);
  ctx.fillStyle = "#3a2a1c"; ctx.fillRect(x - 2 * s, y, 4 * s, 26 * s);
  ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.ellipse(x, y - 4 * s, 5 * s, 10 * s * f, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff0b8"; ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 2.2 * s, 5 * s * f, 0, 0, 7); ctx.fill();
}
/* 没建完的大神殿：一层层台基 + 脚手架 */
function siteBack(ctx, W, gy, col, scaf) {
  const bw = Math.min(W * 0.7, 560), bx = W * 0.62 - bw / 2;
  ctx.fillStyle = col;
  ctx.fillRect(bx, gy - 70, bw, 70); ctx.fillRect(bx + bw * 0.12, gy - 120, bw * 0.76, 50); ctx.fillRect(bx + bw * 0.26, gy - 158, bw * 0.48, 38);
  ctx.strokeStyle = scaf; ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) { const x = bx + bw * 0.2 + i * bw * 0.1; ctx.beginPath(); ctx.moveTo(x, gy - 70); ctx.lineTo(x, gy - 210); ctx.stroke(); }
  for (let j = 0; j < 4; j++) { const y = gy - 100 - j * 34; ctx.beginPath(); ctx.moveTo(bx + bw * 0.18, y); ctx.lineTo(bx + bw * 0.82, y); ctx.stroke(); }
}
function blocks(ctx, W, gy, list, a, b) {
  for (const [fx, w, hgt] of list) { const x = fx * W; ctx.fillStyle = a; ctx.fillRect(x, gy - hgt, w, hgt); ctx.fillStyle = b; ctx.fillRect(x, gy - hgt, w, 3); }
}

/* 远处整座第一代大神殿的影子（工棚区那一幕看得见） */
function templeFar(ctx, W, gy, col, edge) {
  const tw = Math.min(W * 0.66, 540), tx = W * 0.64, base = gy - 26;
  ctx.fillStyle = col;
  ctx.fillRect(tx - tw / 2, base - 110, tw, 110);
  ctx.beginPath(); ctx.moveTo(tx - tw * 0.56, base - 110); ctx.lineTo(tx, base - 190); ctx.lineTo(tx + tw * 0.56, base - 110); ctx.fill();
  ctx.fillStyle = edge;
  for (let i = 0; i < 7; i++) ctx.fillRect(tx - tw / 2 + 16 + i * (tw - 32) / 6 - 6, base - 100, 12, 100);
  ctx.strokeStyle = edge; ctx.lineWidth = 1.5; /* 屋顶上还搭着脚手架 */
  for (let i = 0; i < 5; i++) { const x = tx - tw * 0.2 + i * tw * 0.1; ctx.beginPath(); ctx.moveTo(x, base - 150 - Math.abs(i - 2) * -10); ctx.lineTo(x, base - 230); ctx.stroke(); }
  for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(tx - tw * 0.22, base - 175 - j * 22); ctx.lineTo(tx + tw * 0.22, base - 175 - j * 22); ctx.stroke(); }
}
/* 工人住的棚屋 */
function shack(ctx, x, gy, w, hgt, wall, roof) {
  ctx.fillStyle = wall; ctx.fillRect(x, gy - hgt, w, hgt);
  ctx.fillStyle = "rgba(0,0,0,0.18)"; for (let i = 8; i < w; i += 12) ctx.fillRect(x + i, gy - hgt, 2, hgt);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 8, gy - hgt); ctx.lineTo(x + w / 2, gy - hgt - hgt * 0.45); ctx.lineTo(x + w + 8, gy - hgt); ctx.fill();
  ctx.fillStyle = "#1a120c"; ctx.fillRect(x + w * 0.36, gy - hgt * 0.62, w * 0.24, hgt * 0.62);
}
/* 人群的剪影 + 火把（神殿门外那一幕） */
function crowd(ctx, W, gy, t) {
  for (let i = 0; i < 22; i++) {
    const x = W * (0.52 + hash(i + 40) * 0.5), hh = 34 + hash(i + 60) * 14, y = gy - 34 - hash(i + 2) * 6;
    ctx.fillStyle = i % 3 ? "#0e0d15" : "#14121c";
    ctx.beginPath(); ctx.arc(x, y - hh, 7, 0, 7); ctx.fill(); ctx.fillRect(x - 8, y - hh + 5, 16, hh);
  }
  for (const [fx, k] of [[0.56, 0], [0.74, 1], [0.97, 2]]) torch(ctx, W * fx, gy - 120, t + k, 0.9);
}

const BGS = {
  "camp-dusk"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#3c2f4a", "#c9785a", "#e9a86e");
    ctx.fillStyle = "rgba(255,214,150,0.9)"; ctx.beginPath(); ctx.arc(W * 0.16, gy - 70, 26, 0, 7); ctx.fill();
    templeFar(ctx, W, gy, "#4a3440", "#3a2834");
    /* 棚屋一排，挤在神殿脚下 */
    const list = [[0.0, 90, 64], [0.14, 76, 54], [0.3, 100, 70], [0.5, 84, 58], [0.66, 96, 66], [0.84, 88, 60]];
    for (const [fx, w, hh] of list) shack(ctx, fx * W, gy, w, hh, "#6b4e3a", "#4a3226");
    /* 炊烟 */
    for (let i = 0; i < 4; i++) { const x = W * (0.2 + i * 0.22), y = gy - 110 - ((t * 10 + i * 30) % 90); ctx.fillStyle = "rgba(220,200,190,0.18)"; ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 8, y, 16 + ((t * 10 + i * 30) % 90) * 0.2, 0, 7); ctx.fill(); }
    /* 晾衣绳，会晃 */
    const sw = Math.sin(t * 1.6) * 3;
    ctx.strokeStyle = "#3a2a20"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W * 0.6, gy - 92); ctx.quadraticCurveTo(W * 0.75, gy - 80 + sw, W * 0.9, gy - 92); ctx.stroke();
    for (let i = 0; i < 4; i++) { const x = W * (0.64 + i * 0.065); ctx.fillStyle = ["#8a7a62", "#6a7a8a", "#9a6a5a", "#7a8a6a"][i]; ctx.fillRect(x, gy - 88 + sw * 0.7, 14, 20); }
    ground(ctx, W, H, gy, "#6a5240", "#4a3a2c");
    /* 木桩，上面插着两根竹箭 */
    ctx.fillStyle = "#4a3424"; ctx.fillRect(W * 0.07, gy - 54, 12, 54); ctx.fillStyle = "#c9b08a"; ctx.fillRect(W * 0.07 - 2, gy - 44, 16, 3);
    ctx.strokeStyle = "#d8c49a"; ctx.lineWidth = 1.5; for (const dy of [-38, -24]) { ctx.beginPath(); ctx.moveTo(W * 0.07 + 12, gy + dy); ctx.lineTo(W * 0.07 + 30, gy + dy - 3); ctx.stroke(); }
  },
  "temple-crowd"(ctx, W, H, gy, t, fx) {
    BGS["temple-gate"](ctx, W, H, gy, t, fx);
    crowd(ctx, W, gy, t);
  },
  "home-night"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#140e0a", "#1e1610", "#261b12");
    ctx.fillStyle = "#2e2117"; for (let x = 0; x < W; x += 30) ctx.fillRect(x, 0, 27, gy);
    ctx.fillStyle = "#1b130d"; ctx.fillRect(0, H * 0.08, W, 12);
    /* 门：右边，关着 */
    const dx = W * 0.86; ctx.fillStyle = "#3a2a1c"; ctx.fillRect(dx, gy - 150, 70, 150); ctx.fillStyle = "#24190f"; ctx.fillRect(dx + 4, gy - 146, 62, 146);
    ctx.fillStyle = "#5a4430"; ctx.fillRect(dx - 6, gy - 86, 82, 7);
    /* 墙上一扇小窗，透进月光 */
    ctx.fillStyle = "#0c1020"; ctx.fillRect(W * 0.12, gy - 170, 56, 40); ctx.fillStyle = "rgba(170,190,240,0.25)"; ctx.fillRect(W * 0.12 + 4, gy - 166, 22, 32); ctx.fillRect(W * 0.12 + 30, gy - 166, 22, 32);
    ground(ctx, W, H, gy, "#21170f", "#3c2c1e");
    /* 草席、矮桌、油灯 */
    ctx.fillStyle = "#5a4a30"; ctx.fillRect(W * 0.04, gy - 6, W * 0.22, 6);
    const lx = W * 0.5; ctx.fillStyle = "#3e2c1c"; ctx.fillRect(lx - 34, gy - 22, 68, 6); ctx.fillRect(lx - 30, gy - 16, 5, 16); ctx.fillRect(lx + 25, gy - 16, 5, 16);
    const f = 0.85 + 0.15 * Math.sin(t * 9) + 0.06 * Math.sin(t * 21);
    const g = ctx.createRadialGradient(lx, gy - 32, 2, lx, gy - 32, Math.max(W, H) * 0.42 * f); g.addColorStop(0, "rgba(255,190,110,0.4)"); g.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#6a5030"; ctx.fillRect(lx - 6, gy - 28, 12, 6); ctx.fillStyle = "#ffcf7a"; ctx.beginPath(); ctx.ellipse(lx, gy - 33, 2.5, 5 * f, 0, 0, 7); ctx.fill();
  },
  "site-dusk"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#5a4a66", "#d08a62", "#e2a874");
    ctx.fillStyle = "rgba(255,200,140,0.85)"; ctx.beginPath(); ctx.arc(W * 0.86, gy - 60, 26, 0, 7); ctx.fill();
    siteBack(ctx, W, gy, "#8a6a5a", "#4e3a2e");
    ground(ctx, W, H, gy, "#8a6e54", "#5e4a38");
    blocks(ctx, W, gy, [[0.02, 70, 34], [0.9, 60, 30]], "#9e8668", "#c2a684");
    dust(ctx, W, gy, t, 14, "rgba(150,110,80,0.35)", 8);
  },
  temple(ctx, W, H, gy, t, fx) {
    sky(ctx, W, H, "#0c0906", "#1d140e", "#2a1d14");
    /* 远处的柱子 */
    for (let i = 0; i < 7; i++) column(ctx, (i + 0.5) * W / 6.2 - 20, H * 0.08, gy - 20, 24, "#2b2018", "#21180f", 0);
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, 0, W, gy);
    /* 梁 */
    ctx.fillStyle = "#1a120c"; ctx.fillRect(0, H * 0.06, W, 18);
    /* 火盆 */
    torch(ctx, W * 0.12, gy - 90, t, 1.2); torch(ctx, W * 0.9, gy - 90, t + 2, 1.2);
    /* 近处的柱子（会裂开那根） */
    column(ctx, W * 0.5, H * 0.04, gy, 46, "#4a3a2c", "#3a2d22", fx.crackT >= 0 ? fx.crackT * 1.4 : 0);
    column(ctx, W * 0.06, H * 0.04, gy, 40, "#43352a", "#352a20", 0);
    column(ctx, W * 0.95, H * 0.04, gy, 40, "#43352a", "#352a20", 0);
    ground(ctx, W, H, gy, "#2c2119", "#5a4634");
    ctx.fillStyle = "#3a2c21"; for (let i = 0; i < W; i += 70) ctx.fillRect(i, gy + 18, 40, 2);
    /* 黑暗里抬起来的东西：只是一大片影子，不画样子 */
    if (fx.crackT >= 0) {
      const k = clamp(fx.crackT / 1.4, 0, 1), cy = gy - H * 0.15 - k * H * 0.35;
      const g = ctx.createRadialGradient(W * 0.72, cy, 10, W * 0.72, cy, H * 0.55);
      g.addColorStop(0, `rgba(0,0,0,${0.75 * k})`); g.addColorStop(0.6, `rgba(0,0,0,${0.45 * k})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    dust(ctx, W, gy, t, 40, "rgba(200,180,150,0.35)", 30 + (fx.quake ? 50 : 0));
  },
  "temple-gate"(ctx, W, H, gy, t, fx) {
    sky(ctx, W, H, "#070912", "#141a2c", "#232436");
    ctx.fillStyle = "#e9e4cf"; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(W * 0.18, H * 0.16, 18, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    /* 神殿的影子：collapse 之后往下沉，扬起灰 */
    const k = fx.collapseT >= 0 ? clamp(fx.collapseT / 2.6, 0, 1) : 0, sink = k * k * H * 0.4;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, gy - 40); ctx.clip();
    ctx.fillStyle = "#0b0b12";
    const tx = W * 0.62, tw = Math.min(W * 0.62, 520);
    ctx.fillRect(tx - tw / 2, gy - 40 - H * 0.3 + sink, tw, H * 0.3);
    ctx.beginPath(); ctx.moveTo(tx - tw * 0.55, gy - 40 - H * 0.3 + sink); ctx.lineTo(tx, gy - 40 - H * 0.48 + sink); ctx.lineTo(tx + tw * 0.55, gy - 40 - H * 0.3 + sink); ctx.fill();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = "#16151f"; ctx.fillRect(tx - tw / 2 + 20 + i * (tw - 40) / 5 - 8, gy - 40 - H * 0.26 + sink, 16, H * 0.26); }
    ctx.restore();
    if (k > 0) {
      for (let i = 0; i < 26; i++) {
        const a = hash(i), r = (60 + a * 220) * k, x = tx + (hash(i + 3) - 0.5) * tw * 1.2, y = gy - 40 - hash(i + 7) * 80 * k;
        ctx.fillStyle = `rgba(120,110,100,${0.25 * (1 - k * 0.6)})`; ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, 7); ctx.fill();
      }
    }
    /* 台阶 */
    ctx.fillStyle = "#2b2a33"; for (let i = 0; i < 3; i++) ctx.fillRect(W * 0.38 - i * 30, gy - 40 + i * 14, W, 14);
    ground(ctx, W, H, gy, "#1e1d26", "#3c3a48");
  },
  "site-day"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#8fb3cf", "#d8cfb4", "#e7d6ae");
    ctx.fillStyle = "rgba(255,248,220,0.9)"; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.14, 24, 0, 7); ctx.fill();
    siteBack(ctx, W, gy, "#b8a588", "#6e5a40");
    ground(ctx, W, H, gy, "#a8916c", "#7a664a");
    blocks(ctx, W, gy, [[0.02, 70, 34], [0.08, 50, 22], [0.9, 60, 30]], "#c2b090", "#e2d4b4");
    dust(ctx, W, gy, t, 18, "rgba(150,120,80,0.35)", 10);
  },
  "shed-night"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#120c08", "#1c130d", "#21170f");
    /* 木板墙 */
    ctx.fillStyle = "#2a1d13"; for (let x = 0; x < W; x += 34) { ctx.fillRect(x, 0, 30, gy); }
    ctx.fillStyle = "#1a120b"; ctx.fillRect(0, H * 0.1, W, 14);
    ground(ctx, W, H, gy, "#1c140e", "#3a2a1c");
    /* 火堆：在中间，一明一暗 */
    const fxx = W * 0.5, f = 0.8 + 0.2 * Math.sin(t * 11) + 0.1 * Math.sin(t * 23);
    const g = ctx.createRadialGradient(fxx, gy - 10, 4, fxx, gy - 10, Math.max(W, H) * 0.5 * f);
    g.addColorStop(0, "rgba(255,170,90,0.45)"); g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#3a2618"; ctx.fillRect(fxx - 26, gy - 6, 52, 6);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ["#ff8a3a", "#ffb347", "#ffe08a"][i]; ctx.beginPath(); ctx.ellipse(fxx + (i - 1) * 6, gy - 14 - i * 3, 12 - i * 3, (20 - i * 4) * f, 0, 0, 7); ctx.fill(); }
  },
  "site-night"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#06070f", "#1a1420", "#3a1e18");
    const glow = 0.5 + 0.15 * Math.sin(t * 2.3);
    const g = ctx.createRadialGradient(W * 0.85, gy, 10, W * 0.85, gy, H * 0.7);
    g.addColorStop(0, `rgba(255,110,50,${0.35 * glow})`); g.addColorStop(1, "rgba(255,80,30,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    siteBack(ctx, W, gy, "#17131c", "#2a2028");
    ground(ctx, W, H, gy, "#17131a", "#3a2a26");
    torch(ctx, W * 0.42, gy - 120, t); torch(ctx, W * 0.96, gy - 120, t + 1);
    dust(ctx, W, gy, t, 20, "rgba(255,160,90,0.5)", -25);
  },
  "site-dawn"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#5b6178", "#b9a0a0", "#d8b9a2");
    siteBack(ctx, W, gy, "#6a5f62", "#4a3f40");
    /* 烟 */
    for (let i = 0; i < 5; i++) { const x = W * (0.3 + i * 0.15), y = gy - 160 - ((t * 12 + i * 40) % 120); ctx.fillStyle = "rgba(70,64,70,0.25)"; ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 10, y, 30 + i * 4, 0, 7); ctx.fill(); }
    ground(ctx, W, H, gy, "#6e6258", "#4e443c");
    blocks(ctx, W, gy, [[0.05, 80, 38], [0.84, 70, 30]], "#857a6c", "#a3988a");
  },
};

/* 画一整个对话场景。
   st = { bg, cast: [{ id, x, face, hide }], who（正在说话的 id，没有 = 全亮）, fx: { quake, crackT, collapseT, flashT, shakeT }, rigs（每个人自己的动画状态） }
   CAST = story-data.js 里的人物表 */
export function drawScene(ctx, W, H, t, st, CAST) {
  const gy = Math.round(H * (W < H ? 0.6 : 0.7)), k = sceneScale(W, H), fx = st.fx || {};
  let ox = 0, oy = 0;
  if (fx.quake) { ox += Math.sin(t * 37) * 1.6; oy += Math.cos(t * 41) * 1.2; }
  if (fx.shakeT > 0) { const s = fx.shakeT * 14; ox += (Math.random() - 0.5) * s; oy += (Math.random() - 0.5) * s; }
  ctx.save(); ctx.translate(ox, oy);
  (BGS[st.bg] || BGS.temple)(ctx, W, H, gy, t, fx);
  const cast = st.cast || [];
  cast.forEach((c, i) => {
    const def = CAST[c.id]; if (!def) return;
    const x = c.x * W, speaking = !st.who || st.who === c.id;
    ctx.globalAlpha = speaking ? 1 : 0.62;
    drawFigure(ctx, def, x, gy, k, c.face || 1, t + i * 0.7, (st.rigs || [])[i]);
    ctx.globalAlpha = 1;
    if (c.hide) drawPile(ctx, x + (c.face || 1) * 6 * k, gy + 2, 62 * k, 44 * k, i + 3);
  });
  ctx.restore();
  if (fx.flashT > 0) { ctx.fillStyle = `rgba(255,250,235,${clamp(fx.flashT, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
}
