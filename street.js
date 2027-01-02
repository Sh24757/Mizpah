/* 不死长夜的大街（2026-12-26）：玩家玩的老街区换成这张，长约 5600（以前 1400 到两屏）。每一夜按种子重新拼，转屏不变。
   一条街 = 一块一块的「地段」（LOTS）：民居、酒馆、夜市、钟楼、城门楼、风车、古树、墓园、月祠……中间插着火盆、火药桶、木箱、断墙、月镜。
   三个街区各有自己的地标：雾钟街（钟楼、夜市）、烬红堡（城门楼、弩台、铁匠铺）、青苔塔（古树、风车、墓园）。
   一个地段写三样：放哪些平台（plat）、放哪些东西（item）、长什么样（art，画一次存成图，之后直接贴）。
   平台 kind：deck 从下面能跳上去；wall 从旁边挡人；awn 雨棚，跳上去会弹起来。会动的带 move。高度 h 都从地面往上算。
   东西 k：打一下有反应的——bell 大钟、gun 弩炮、fire 火盆、keg 火药桶、crate 木箱、cask 酒桶、grave 墓碑；
           站住一会儿有反应的——shrine 月祠、well 许愿井、idol 守夜石像、mirror 月镜；自己起作用的——spring 月泉、vent 蒸汽口、chest 宝箱、zip 滑索。 */
import { sfx } from "./sfx.js?v=1798858842";
import { dot } from "./lights.js?v=1798858842";

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const F = 100; /* 一层楼 */
const THEME = [
  { wall: "#161d38", wall2: "#202a4c", trim: "#3a4672", roof: "#2b3260", roof2: "#3d4784", wood: "#3a3454", stone: "#2c3556", stone2: "#3d4870", acc: "#88ebed", cloth: ["#8a3f5c", "#d8b566"], leaf: "#2b5a66", back: "#101a34", back2: "#16223f", glow: "#ffc178" },
  { wall: "#23152f", wall2: "#33203f", trim: "#613a56", roof: "#4c2740", roof2: "#743a4e", wood: "#3f2a3e", stone: "#3b2b44", stone2: "#54405a", acc: "#ffaf74", cloth: ["#a33b3b", "#e0a24a"], leaf: "#5a3a4a", back: "#1c1228", back2: "#281a36", glow: "#ffb063" },
  { wall: "#10242f", wall2: "#183540", trim: "#2f5a58", roof: "#1f4d4c", roof2: "#2f7062", wood: "#3a3a36", stone: "#24434a", stone2: "#37605f", acc: "#cde591", cloth: ["#4c7a4a", "#d9cf8a"], leaf: "#2f7a56", back: "#0e2029", back2: "#142c35", glow: "#ffd08a" }
];

/* ---------------- 画建筑用的小工具（g 的原点在地段左下角的地面上，往上是负） ---------------- */
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const disk = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
let tap = null; /* 房子画在图上之前空跑一遍，顺手记下每盏灯在哪（lights.js 要用） */
const glow = (g, x, y, r, c, a = 0.5) => { if (tap) tap(x, y, r, c, a); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + "00"); g.save(); g.globalAlpha *= a; g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); };
/* 能站的地方：统一一条青色亮边，一眼看得出来 */
const slab = (g, x, h, w, c = "#59566f", top = "#a0e4e5") => { rect(g, c, x - 2, -h, w + 4, 8); rect(g, "#2d2a44", x, -h + 8, w, 3); rect(g, top, x - 2, -h, w + 4, 2.5); };
function win(g, T, x, y, w, h, lit) { /* 窗：亮的、黑的 */
  rect(g, lit ? "#7a4a42" : T.trim, x - 2, y - 2, w + 4, h + 4); rect(g, lit ? T.glow : "#1a2238", x, y, w, h);
  if (lit) { rect(g, "#fff0c4", x + 2, y + 2, w * 0.35, h * 0.4); glow(g, x + w / 2, y + h / 2, w * 1.5, T.glow, 0.28); }
  rect(g, lit ? "#5a3432" : T.wall, x + w / 2 - 1, y, 2, h); rect(g, lit ? "#5a3432" : T.wall, x, y + h * 0.45, w, 2); rect(g, T.trim, x - 4, y + h + 2, w + 8, 3);
}
function door(g, T, x, w, h) { rect(g, T.trim, x - 4, -h - 2, w + 8, h + 2); g.fillStyle = "#0b0f1d"; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -h * 0.7); g.arc(x + w / 2, -h * 0.7, w / 2, Math.PI, 0); g.lineTo(x + w, 0); g.fill(); rect(g, "#4b3a34", x + 3, -h * 0.66, w - 6, h * 0.66); rect(g, "#33271f", x + w / 2 - 1, -h * 0.66, 2, h * 0.66); disk(g, x + w - 9, -h * 0.32, 2.4, "#e8bd5a"); }
function bricks(g, T, x, y, w, h, r) { g.save(); g.globalAlpha *= 0.55; for (let i = 0; i < w * h / 900; i++) { const bx = x + 5 + Math.floor(r() * (w - 22) / 14) * 14, by = y + 6 + Math.floor(r() * (h - 14) / 9) * 9; rect(g, T.wall2, bx, by, 11, 5); } g.restore(); }
function shingle(g, T, x0, x1, y, rows, step = 12) { for (let j = 0; j < rows; j++) for (let x = x0 + (j % 2) * step / 2; x < x1; x += step) { g.fillStyle = j % 2 ? T.roof2 : T.roof; g.beginPath(); g.arc(x + step / 2, y + j * 7, step / 2, 0, Math.PI); g.fill(); } }
function gable(g, T, x, w, y, h, r) { /* 尖屋顶，瓦片一排一排 */
  poly(g, T.roof, x - 8, y, x + w / 2, y - h, x + w + 8, y); g.save(); g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + w / 2, y - h); g.lineTo(x + w + 8, y); g.closePath(); g.clip();
  for (let j = 0; j * 9 < h; j++) for (let a = x - 12 + (j % 2) * 8; a < x + w + 12; a += 16) { rect(g, j % 2 ? T.roof2 : T.roof, a, y - j * 9 - 8, 14, 6); } g.restore();
  line(g, T.trim, 4, x - 10, y + 1, x + w / 2, y - h - 2, x + w + 10, y + 1); if (r() < 0.8) win(g, T, x + w / 2 - 8, y - h * 0.5, 16, 18, r() < 0.7);
}
function chimney(g, T, x, y, h) { rect(g, T.stone, x, y - h, 18, h); rect(g, T.stone2, x - 3, y - h - 5, 24, 6); rect(g, T.wall, x + 4, y - h + 6, 4, 4); rect(g, T.wall, x + 11, y - h + 16, 4, 4); }
function sign(g, T, x, y, ch, dir = 1) { line(g, "#6b5638", 3, x, y, x + dir * 26, y); line(g, "#6b5638", 2, x + dir * 6, y, x + dir * 6, y + 7); line(g, "#6b5638", 2, x + dir * 24, y, x + dir * 24, y + 7); rect(g, "#6b4a30", x + (dir > 0 ? 1 : -29), y + 7, 28, 28); rect(g, "#3b281a", x + (dir > 0 ? 4 : -26), y + 10, 22, 22); g.fillStyle = "#ffdf9a"; g.font = "bold 17px 'Songti SC','Noto Serif SC',serif"; g.textAlign = "center"; g.fillText(ch, x + dir * 15, y + 27); }
function scaffold(g, x, w, h) { rect(g, "#1f1c38", x + 8, -h + 8, 6, h - 8); rect(g, "#1f1c38", x + w - 14, -h + 8, 6, h - 8); if (w > 90) rect(g, "#1f1c38", x + w / 2 - 2, -h + 8, 5, h - 8); g.strokeStyle = "#2c2850"; g.lineWidth = 3; g.beginPath(); for (let b = 16; b < h - 10; b += 42) { g.moveTo(x + 11, -h + b); g.lineTo(x + w - 11, Math.min(-2, -h + b + 36)); g.moveTo(x + w - 11, -h + b); g.lineTo(x + 11, Math.min(-2, -h + b + 36)); } g.stroke(); }
function lampString(g, x0, y0, x1, y1, n, cols) { const Y = (k) => y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 22; g.strokeStyle = "#4b4468"; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 12; i++) { const k = i / 12; i ? g.lineTo(x0 + (x1 - x0) * k, Y(k)) : g.moveTo(x0, y0); } g.stroke(); for (let i = 1; i <= n; i++) { const k = i / (n + 1), x = x0 + (x1 - x0) * k, y = Y(k) + 9, c = cols[i % cols.length]; glow(g, x, y, 24, c, 0.45); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 7, 8.5, 0, 0, 7); g.fill(); rect(g, "#5a3432", x - 4, y - 10, 8, 3); rect(g, "#5a3432", x - 4, y + 7, 8, 3); } }
function battlement(g, T, x, w, y, step = 22) { for (let a = x; a < x + w - 4; a += step) { rect(g, T.stone2, a, y - 13, 13, 14); rect(g, T.trim, a, y - 13, 13, 3); } }
function flagpole(g, x, y, h, c) { line(g, "#8a7f9a", 3, x, y, x, y - h); poly(g, c, x + 1, y - h, x + 36, y - h + 9, x + 1, y - h + 20); disk(g, x, y - h - 2, 3, "#ffdf9a"); }
function ivy(g, T, x, y, h, r) { for (let i = 0; i < h / 7; i++) { disk(g, x + (r() - 0.5) * 16, y + i * 7, 4 + r() * 4, i % 3 ? T.leaf : T.roof2); } }

/* ---------------- 地段 ----------------
   b：plat(x, h, w, kind, 其他) 放平台；item(k, x, h, 其他) 放东西；art(fn) 不动的画；r() 随机；T 颜色 */
const LOTS = {
  cottage(b, floors = 1 + Math.floor(b.r() * 2.4)) { /* 民居：一到三层，每层有阳台，屋顶能站人 */
    const w = b.w = 200 + Math.floor(b.r() * 50), T = b.T, H = floors * F, style = Math.floor(b.r() * 3), ch = ["药", "布", "米", "茶", "书", "当"][Math.floor(b.r() * 6)], hang = b.r() < 0.6, sh = b.r() < 0.5 ? 1 : -1;
    for (let i = 1; i < floors; i++) b.plat(i % 2 ? 8 : 26, i * F, w - 34);
    b.plat(4, H, w - 8, "deck", { prize: 1 }); if (style === 1) b.plat(w / 2 - 34, H + 66, 68);
    b.art((g, r) => {
      if (style === 0) { gable(g, T, 14, w - 28, -H, 70, r); chimney(g, T, sh > 0 ? w - 58 : 38, -H - 24, 50); }
      if (style === 1) { gable(g, T, 14, w - 28, -H, 66, r); }
      if (style === 2) { rect(g, T.wall2, 30, -H - 34, w - 60, 34); battlement(g, T, 26, w - 52, -H - 34); flagpole(g, sh > 0 ? 44 : w - 80, -H - 44, 58, T.cloth[0]); }
      rect(g, T.wall, 14, -H, w - 28, H); rect(g, T.wall2, 14, -H, 8, H); rect(g, T.wall2, w - 22, -H, 8, H); bricks(g, T, 22, -H + 10, w - 44, H - 14, r);
      for (let i = 0; i < floors; i++) { const y = -(i + 1) * F + 28; for (let x = 36; x < w - 52; x += 46) if (i || Math.abs(x + 11 - w / 2) > 40) win(g, T, x, y, 20, 32, r() < 0.68); if (i) rect(g, T.trim, 14, -i * F - 2, w - 28, 5); }
      door(g, T, w / 2 - 17, 34, 58); if (hang) sign(g, T, sh > 0 ? w - 16 : 16, -84, ch, sh); if (r() < 0.6) ivy(g, T, sh > 0 ? 20 : w - 20, -H + 12, H * 0.6, r);
      for (let i = 1; i < floors; i++) { const x = i % 2 ? 8 : 26; slab(g, x, i * F, w - 34); for (let a = x + 4; a < x + w - 34; a += 16) rect(g, T.trim, a, -i * F - 17, 2.5, 17); rect(g, T.trim, x, -i * F - 19, w - 34, 3); }
      slab(g, 4, H, w - 8); if (style === 1) slab(g, w / 2 - 34, H + 66, 68);
    });
  },
  tavern(b) { /* 酒馆：雨棚弹人、门口有酒桶 */
    const w = b.w = 330, T = b.T; b.plat(26, 74, 130, "awn"); b.plat(60, 2 * F - 14, w - 90, "deck", { prize: 1 }); b.plat(176, F, 138); b.plat(150, 270, 84); b.item("cask", 252, 0); b.item("cask", 284, 0); b.item("cask", 210, F);
    b.art((g, r) => {
      gable(g, T, 76, w - 126, -186, 88, r); chimney(g, T, 232, -200, 66); rect(g, T.wall, 34, -186, w - 58, 186); rect(g, T.wall2, 34, -100, w - 58, 5); bricks(g, T, 40, -180, w - 70, 170, r);
      for (const x of [56, 104, 190, 238, 282]) win(g, T, x, -170, 24, 36, true); win(g, T, 188, -72, 46, 40, true); door(g, T, 72, 40, 60); sign(g, T, 34, -140, "酒", -1); sign(g, T, 306, -78, "栈", 1);
      lampString(g, 36, -108, 176, -108, 4, ["#ff8a5c", "#ffd27a"]); slab(g, 176, F, 138); slab(g, 60, 186, w - 90); slab(g, 150, 270, 84);
    });
  },
  market(b) { /* 夜市：三个摊子，棚子能弹 */
    const w = b.w = 470, T = b.T, at = [18, 170, 322], hs = [66, 82, 66]; at.forEach((x, i) => b.plat(x, hs[i], 130, "awn", { c: [["#a33b4e", "#ffe0b0"], ["#2f7a78", "#e6f2d8"], ["#b0762c", "#fff0c4"]][i] })); b.plat(196, 214, 90, "deck", { prize: 1 }); b.item("crate", 158, 0); b.item("crate", 312, 0); b.item("chest", 240, 214, { lucky: 1 });
    b.art((g, r) => {
      at.forEach((x, i) => { const h = hs[i]; rect(g, "#4a3828", x + 8, -h, 5, h); rect(g, "#4a3828", x + 117, -h, 5, h); rect(g, "#5a4430", x + 4, -34, 122, 34); rect(g, "#76593c", x, -38, 130, 6); for (let k = 0; k < 7; k++) disk(g, x + 14 + k * 17, -44 - (k % 2) * 4, 7, [["#d86a4a", "#e8b04a"], ["#9fd6e0", "#d8f0f0"], ["#c9a45a", "#8a5f3a"]][i][k % 2]); g.fillStyle = "#ffdf9a"; g.font = "bold 16px 'Songti SC',serif"; g.textAlign = "center"; g.fillText(["果", "鱼", "饼"][i], x + 65, -12); });
      lampString(g, 24, -150, 196, -206, 5, ["#ff7a5c", "#ffd27a", "#9fe7ff"]); lampString(g, 286, -206, 446, -150, 5, ["#ffd27a", "#ff7a5c", "#c4f0a0"]); line(g, "#4a3828", 6, 22, 0, 22, -156); line(g, "#4a3828", 6, 448, 0, 448, -156); line(g, "#4a3828", 6, 206, 0, 206, -214); line(g, "#4a3828", 6, 276, 0, 276, -214); slab(g, 196, 214, 90);
    });
  },
  belltower(b) { /* 钟楼：爬到顶上敲钟，全街的怪晕住。钟面走的就是这一夜的时间 */
    const w = b.w = 280, T = b.T; b.plat(20, F, 120); b.plat(140, 2 * F, 120); b.plat(20, 3 * F, 120); b.plat(56, 4 * F, 168); b.item("bell", 140, 432); b.item("clock", 140, 262); b.item("zip", 236, 398, { dx: 620, h1: 128 }); b.item("chest", 80, 4 * F);
    b.art((g, r) => {
      rect(g, T.wall, 60, -400, 160, 400); rect(g, T.wall2, 60, -400, 12, 400); rect(g, T.wall2, 208, -400, 12, 400); bricks(g, T, 72, -390, 136, 380, r); door(g, T, 122, 36, 62);
      for (const [x, y] of [[84, -170], [176, -170], [84, -90], [176, -90], [130, -178]]) win(g, T, x, y, 18, 34, r() < 0.7);
      for (const x of [58, 214]) line(g, T.stone2, 8, x + 4, -400, x + 4, -492); poly(g, T.roof, 40, -490, 140, -588, 240, -490); shingle(g, T, 52, 228, -496, 2); line(g, T.trim, 5, 36, -488, 140, -592, 244, -488); line(g, "#e8bd5a", 4, 140, -590, 140, -618); disk(g, 140, -620, 6, "#ffe08a");
      slab(g, 20, F, 120); slab(g, 140, 200, 120); slab(g, 20, 300, 120); slab(g, 56, 400, 168); for (const [x, h] of [[24, 100], [236, 200], [24, 300]]) line(g, T.trim, 4, x, -h + 8, x + (x < 100 ? 36 : -28), -h + 40);
    });
  },
  gate(b) { /* 城门楼：两座塔，中间城墙上能走 */
    const w = b.w = 520, T = b.T; b.plat(8, 74, 70); b.plat(442, 74, 70); b.plat(96, 156, 328, "deck", { prize: 1 }); b.plat(16, 250, 112); b.plat(392, 250, 112, "deck", { prize: 1 }); b.item("crate", 210, 156); b.item("chest", 450, 250);
    b.art((g, r) => {
      rect(g, T.stone, 100, -156, 320, 156); bricks(g, { wall2: T.stone2 }, 106, -150, 308, 146, r); g.fillStyle = "#0a0a14"; g.beginPath(); g.moveTo(200, 0); g.lineTo(200, -66); g.arc(260, -66, 60, Math.PI, 0); g.lineTo(320, 0); g.fill(); g.strokeStyle = T.stone2; g.lineWidth = 8; g.beginPath(); g.moveTo(200, 0); g.lineTo(200, -66); g.arc(260, -66, 60, Math.PI, 0); g.lineTo(320, 0); g.stroke(); for (let x = 214; x < 316; x += 17) rect(g, "#4b4256", x, -122 + Math.abs(260 - x) * 0.5, 5, 34); rect(g, "#4b4256", 206, -92, 108, 5);
      battlement(g, T, 128, 262, -156);
      for (const x of [24, 400]) { rect(g, T.wall, x, -250, 96, 250); rect(g, T.wall2, x, -250, 10, 250); bricks(g, T, x + 10, -244, 80, 236, r); battlement(g, T, x - 6, 108, -250); win(g, T, x + 38, -216, 20, 38, true); win(g, T, x + 38, -130, 20, 38, r() < 0.6); flagpole(g, x + 48, -262, 74, T.cloth[0]); }
      for (const x of [150, 340]) { poly(g, T.cloth[0], x, -146, x + 34, -146, x + 34, -80, x + 17, -92, x, -80); poly(g, T.cloth[1], x + 17, -134, x + 25, -119, x + 17, -104, x + 9, -119); }
      slab(g, 8, 74, 70); slab(g, 442, 74, 70); for (const x of [8, 442]) line(g, T.trim, 4, x + (x < 100 ? 6 : 64), -66, x + (x < 100 ? 24 : 46), -40); slab(g, 96, 156, 328); slab(g, 16, 250, 112); slab(g, 392, 250, 112);
    });
  },
  turret(b) { /* 弩台：打一下弩炮，朝你面对的方向射出一支大箭 */
    const w = b.w = 210, T = b.T; b.plat(22, 92, 166); b.plat(0, 46, 40); b.item("gun", 105, 92);
    b.art((g, r) => { poly(g, T.stone, 40, 0, 52, -92, 158, -92, 170, 0); bricks(g, { wall2: T.stone2 }, 58, -86, 94, 82, r); rect(g, "#0b0d18", 98, -60, 14, 30); battlement(g, T, 26, 166, -92, 26); slab(g, 22, 92, 166); slab(g, 0, 46, 40); line(g, T.trim, 4, 4, -40, 44, -8); });
  },
  smithy(b) { /* 铁匠铺：烟囱喷火星，旁边地上有蒸汽口 */
    const w = b.w = 330, T = b.T; b.plat(14, F, 190); b.plat(96, 178, 150, "deck", { prize: 1 }); b.item("vent", 292, 0); b.item("keg", 232, 0); b.item("sparks", 74, 214);
    b.art((g, r) => { rect(g, T.stone, 48, -214, 52, 214); rect(g, T.stone2, 40, -224, 68, 12); rect(g, T.wall, 22, -F, 220, F); rect(g, T.wall2, 22, -F, 10, F); poly(g, T.roof, 98, -100, 116, -170, 238, -170, 256, -100); shingle(g, T, 112, 246, -160, 7, 14); bricks(g, T, 34, -94, 200, 86, r);
      g.fillStyle = "#2a1014"; g.beginPath(); g.moveTo(54, -8); g.lineTo(54, -44); g.arc(82, -44, 28, Math.PI, 0); g.lineTo(110, -8); g.fill(); glow(g, 82, -30, 58, "#ff7a3c", 0.9); poly(g, "#ff8a3c", 62, -10, 72, -42, 80, -24, 88, -50, 96, -22, 104, -10); poly(g, "#ffe08a", 72, -10, 80, -28, 88, -34, 94, -10); rect(g, "#6c6680", 140, -22, 40, 10); poly(g, "#6c6680", 180, -22, 196, -18, 180, -14); rect(g, "#4a4458", 152, -12, 16, 12); win(g, T, 198, -76, 26, 34, true); sign(g, T, 242, -86, "铁", 1); slab(g, 14, F, 190); slab(g, 96, 178, 150); });
  },
  windmill(b) { /* 风车：四片风叶上有小站台，能坐着转上去 */
    const w = b.w = 400, T = b.T; b.plat(150, F, 100); b.plat(138, 318, 124); b.item("chest", 200, 318); b.sail(200, 214, 138, 84);
    b.art((g, r) => { poly(g, T.wall, 132, 0, 152, -300, 248, -300, 268, 0); poly(g, T.wall2, 132, 0, 152, -300, 164, -300, 148, 0); bricks(g, T, 160, -290, 80, 270, r); door(g, T, 182, 36, 60); win(g, T, 191, -150, 18, 30, true); win(g, T, 191, -276, 18, 26, true); poly(g, T.roof, 140, -298, 156, -350, 200, -378, 244, -350, 260, -298); shingle(g, T, 150, 250, -330, 5, 14); disk(g, 200, -384, 5, "#ffe08a"); line(g, T.trim, 4, 156, -100, 178, -70); slab(g, 150, F, 100); slab(g, 138, 318, 124); });
  },
  tree(b) { /* 古树：树枝一层一层能爬，树洞里有东西 */
    const w = b.w = 480, T = b.T; b.plat(40, 88, 130); b.plat(306, 122, 140, "deck", { prize: 1 }); b.plat(70, 186, 134); b.plat(276, 224, 130); b.plat(120, 290, 210, "deck", { prize: 1 }); b.item("chest", 240, 290); b.item("zip", 396, 222, { dx: -560, h1: 110, from: -350 });
    b.art((g, r) => { const bark = "#33302e", bark2 = "#474039"; for (const [x, y, q] of [[240, -330, 104], [130, -270, 78], [352, -286, 86], [70, -200, 50], [420, -212, 56], [240, -392, 62]]) disk(g, x, y, q, "#173a35"); for (let i = 0; i < 120; i++) { const a = r() * TAU, k = Math.sqrt(r()); disk(g, 240 + Math.cos(a) * k * 210, -290 + Math.sin(a) * k * 128, 8 + r() * 13, ["#1e4a41", "#265c4c", "#2f7058"][i % 3]); }
      poly(g, bark, 176, 0, 204, -60, 208, -200, 226, -310, 262, -310, 276, -200, 280, -60, 314, 0, 282, -14, 262, 0, 240, -12, 214, 0); poly(g, bark2, 204, -20, 216, -80, 220, -220, 234, -300, 240, -210, 234, -90, 226, -20); line(g, bark, 18, 220, -70, 130, -82, 52, -80); line(g, bark, 18, 264, -104, 340, -118, 430, -114); line(g, bark, 15, 222, -170, 150, -180, 82, -178); line(g, bark, 15, 262, -206, 330, -218, 396, -216); line(g, bark, 14, 240, -270, 130, -282); line(g, bark, 14, 250, -270, 322, -282);
      g.fillStyle = "#0c1512"; g.beginPath(); g.ellipse(244, -44, 20, 32, 0, 0, 7); g.fill(); disk(g, 238, -48, 3, "#cde591"); disk(g, 249, -48, 3, "#cde591"); for (let i = 0; i < 26; i++) { const x = 60 + r() * 370, y = -110 - r() * 210; glow(g, x, y, 9, "#e6ff9a", 0.5); disk(g, x, y, 1.8, "#f4ffc4"); } for (const [x, h, q] of [[40, 88, 130], [306, 122, 140], [70, 186, 134], [276, 224, 130], [120, 290, 210]]) slab(g, x, h, q, "#4a4a3a", "#cde591"); });
  },
  graves(b) { /* 墓园：墓碑能敲开；怪潮来的时候，怪从这里爬出来 */
    const w = b.w = 560, T = b.T; b.plat(212, 92, 136); b.plat(236, 156, 88, "deck", { prize: 1 }); b.plat(438, 118, 96); for (const x of [46, 102, 160, 392, 452, 512]) b.item("grave", x, 0, { s: Math.floor(b.r() * 3) }); b.yard = [20, 540];
    b.art((g, r) => { for (let x = 6; x < 556; x += 15) if (x < 200 || x > 356) { rect(g, "#2b3140", x, -40, 3, 40); poly(g, "#2b3140", x - 2, -40, x + 1.5, -48, x + 5, -40); } rect(g, "#2b3140", 4, -32, 196, 3); rect(g, "#2b3140", 356, -32, 200, 3); rect(g, T.stone, 224, -92, 112, 92); poly(g, T.stone2, 210, -92, 280, -150, 350, -92); rect(g, T.wall, 232, -92, 96, 8); door(g, T, 262, 36, 62); for (const x of [230, 318]) rect(g, T.stone2, x, -86, 12, 86); disk(g, 280, -112, 9, T.acc); disk(g, 284, -114, 8, T.stone2);
      line(g, "#2a2626", 14, 486, 0, 490, -70, 480, -128); line(g, "#2a2626", 8, 488, -76, 520, -112, 540, -150); line(g, "#2a2626", 7, 482, -110, 452, -144, 446, -178); line(g, "#2a2626", 5, 480, -126, 494, -170); line(g, "#2a2626", 4, 452, -142, 430, -156); slab(g, 212, 92, 136); slab(g, 236, 156, 88); slab(g, 438, 118, 96, "#4a4238"); });
  },
  shrine(b) { /* 月祠：站进去求一个祝福 */
    const w = b.w = 270, T = b.T; b.plat(30, 138, 210, "deck", { prize: 1 }); b.plat(0, 66, 44); b.plat(226, 66, 44); b.item("shrine", 135, 0);
    b.art((g, r) => { rect(g, T.stone, 20, -12, 230, 12); rect(g, T.stone2, 34, -20, 202, 9); for (const x of [46, 208]) { rect(g, "#7a3340", x, -130, 16, 112); rect(g, "#a34a52", x + 3, -130, 4, 112); rect(g, T.stone2, x - 4, -26, 24, 8); } poly(g, T.roof, 8, -130, 40, -164, 230, -164, 262, -130); shingle(g, T, 24, 246, -154, 4, 14); poly(g, T.roof2, 8, -130, -8, -144, 34, -138); poly(g, T.roof2, 262, -130, 278, -144, 236, -138); disk(g, 135, -186, 15, "#f3e9cc"); disk(g, 141, -190, 13, T.roof); rect(g, T.wall, 64, -128, 142, 14); lampString(g, 62, -116, 208, -116, 4, ["#ffd27a", "#ff8a5c"]); slab(g, 30, 138, 210); slab(g, 0, 66, 44); slab(g, 226, 66, 44); line(g, T.trim, 4, 6, -58, 44, -26); line(g, T.trim, 4, 264, -58, 226, -26); });
  },
  bridge(b) { /* 吊桥：两座木塔，中间吊着桥 */
    const w = b.w = 520, T = b.T; b.plat(6, 60, 96); b.plat(418, 60, 96); b.plat(12, 124, 104); b.plat(404, 124, 104); b.plat(118, 124, 284, "deck", { rope: 1 }); b.plat(22, 204, 84, "deck", { prize: 1 }); b.plat(414, 204, 84); b.item("keg", 260, 124); b.item("crate", 456, 204); b.item("crate", 256, 0);
    b.art((g) => { for (const x of [10, 402]) { scaffold(g, x, 108, 204); poly(g, T.roof, x - 4, -262, x + 54, -296, x + 112, -262); rect(g, T.trim, x - 4, -264, 116, 5); line(g, "#1f1c38", 6, x + 14, -204, x + 14, -262); line(g, "#1f1c38", 6, x + 94, -204, x + 94, -262); } slab(g, 6, 60, 96); slab(g, 418, 60, 96); slab(g, 12, 124, 104); slab(g, 404, 124, 104); slab(g, 22, 204, 84); slab(g, 414, 204, 84); g.strokeStyle = "#8a7a5a"; g.lineWidth = 3; for (const k of [0, 1]) { g.beginPath(); g.moveTo(108, -190 + k * 24); g.quadraticCurveTo(260, -128 + k * 16, 412, -190 + k * 24); g.stroke(); } for (let i = 1; i < 11; i++) { const k = i / 11, x = 108 + 304 * k, y = -190 + 4 * k * (1 - k) * 31; line(g, "#6b5f48", 1.6, x, y, x, -124); } for (let x = 120; x < 400; x += 14) rect(g, x % 28 ? "#6b5238" : "#7d6145", x, -123, 12, 9); rect(g, "#a0e4e5", 118, -124, 284, 2.5); });
  },
  lift(b) { /* 升降塔：站上去带你到顶 */
    const w = b.w = 230, T = b.T; b.plat(4, 116, 92); b.plat(4, 226, 92); b.plat(4, 336, 100, "deck", { prize: 1 }); b.elev(128, 78, 8, 336); b.item("chest", 40, 336);
    b.art((g) => { scaffold(g, 0, 104, 336); for (const x of [116, 212]) rect(g, "#1f1c38", x, -396, 7, 396); rect(g, T.trim, 108, -400, 118, 8); poly(g, T.roof, 104, -400, 167, -434, 230, -400); disk(g, 167, -388, 11, "#4a4468"); disk(g, 167, -388, 5, "#8a7f9a"); for (let y = 30; y < 390; y += 60) rect(g, "#2c2850", 116, -y, 103, 4); slab(g, 4, 116, 92); slab(g, 4, 226, 92); slab(g, 4, 336, 100); });
  },
  ruin(b) { /* 残垣：塌了一半的房子，楼板踩久了会掉 */
    const w = b.w = 340, T = b.T; b.plat(26, 84, 104); b.plat(150, 84, 72, "deck", { crumb: 1 }); b.plat(232, 112, 88); b.plat(60, 176, 92, "deck", { prize: 1 }); b.plat(172, 188, 74, "deck", { crumb: 1 }); b.item("chest", 280, 112); b.item("crate", 74, 0);
    b.art((g, r) => { poly(g, T.wall, 20, 0, 20, -214, 48, -204, 60, -226, 88, -190, 112, -196, 128, -150, 150, -160, 160, -96, 196, -104, 214, -60, 236, -66, 236, 0); poly(g, T.wall, 242, 0, 244, -140, 268, -128, 284, -160, 318, -118, 322, 0); bricks(g, T, 26, -180, 120, 176, r); bricks(g, T, 250, -112, 66, 108, r); win(g, T, 44, -160, 20, 34, false); win(g, T, 96, -150, 20, 34, false); win(g, T, 44, -66, 20, 34, false); win(g, T, 272, -84, 20, 34, true); for (let i = 0; i < 9; i++) poly(g, i % 2 ? T.stone : T.stone2, 168 + i * 8, 0, 172 + i * 8, -8 - (i * 7) % 13, 182 + i * 8, -5, 186 + i * 8, 0); slab(g, 26, 84, 104); slab(g, 232, 112, 88); slab(g, 60, 176, 92); line(g, "#1f1c38", 5, 236, -112, 236, 0); });
  },
  plaza(b) { /* 街心：月泉，出发的地方 */
    const w = b.w = 420, T = b.T; b.item("spring", 210, 0); b.plat(8, 58, 78); b.plat(334, 58, 78);
    b.art((g) => { for (const x of [14, 340]) { rect(g, T.stone, x, -50, 66, 50); rect(g, T.stone2, x + 4, -46, 26, 10); rect(g, T.stone2, x + 36, -30, 24, 10); rect(g, T.stone2, x + 8, -16, 22, 8); } slab(g, 8, 58, 78); slab(g, 334, 58, 78); for (const x of [110, 310]) { rect(g, "#2a2844", x - 3, -128, 6, 128); rect(g, "#2a2844", x - 14, -132, 28, 6); glow(g, x, -144, 52, T.acc, 0.55); poly(g, T.acc, x - 8, -134, x - 6, -154, x + 6, -154, x + 8, -134); poly(g, "#ffffff", x - 3, -137, x - 2, -151, x + 3, -151, x + 3, -137); } });
  }
};
const SETS = [ /* 左半边、右半边各抽几个；打 * 的一定有 */
  { must: ["belltower", "market", "tavern", "shrine", "lift"], some: ["cottage", "cottage", "cottage", "bridge", "ruin", "windmill", "turret"] },
  { must: ["gate", "turret", "smithy", "shrine", "turret"], some: ["cottage", "cottage", "lift", "bridge", "ruin", "tavern", "belltower"] },
  { must: ["tree", "windmill", "graves", "shrine", "bridge"], some: ["cottage", "cottage", "ruin", "lift", "market", "gate", "tavern"] }
];

/* 摆一个地段：自带的平台、东西放进 plats、items。r 用种子算；N.n 平台编号数到几了 */
function lotAt(id, x, r, T, plats, items, N) {
  const b = { r, T, w: 200, x, seed: Math.floor(r() * 1e9), id, arts: [],
    plat: (px, h, w, kind = "deck", o = {}) => { const pl = { x: x + px, w, h, kind, pid: "p" + N.n++, ...o }; if (o.prize) pl.prize0 = pl.prize = r() < 0.62 ? "heal" : "energy"; plats.push(pl); return pl; },
    item: (k, px, h, o = {}) => items.push({ k, x: x + px, h, ...o }),
    art: (fn) => b.arts.push(fn),
    sail: (cx, h, R, w) => { for (let i = 0; i < 4; i++) plats.push({ x: x + cx, w, h, kind: "deck", pid: "s" + N.n++, move: { k: "sail", cx: x + cx, h, R, a: i * TAU / 4 } }); items.push({ k: "hub", x: x + cx, h, R }); },
    elev: (px, w, h0, h1) => plats.push({ x: x + px, w, h: h0, kind: "deck", pid: "e" + N.n++, move: { k: "lift", h0, h1, a: r() * 9 } }) };
  LOTS[id](b); return b;
}
/* 拼一条街。r 用种子算，同一夜每次拼出来都一样 */
export function makeStreet(seed, district) {
  let v = seed >>> 0; const r = () => ((v = Math.imul(v, 1664525) + 1013904223 >>> 0) / 4294967296);
  const T = THEME[district], set = SETS[district], plats = [], items = [], lots = [], N = { n: 0 };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const list = shuffle([...set.must, ...shuffle([...set.some]).slice(0, 5)]); for (let i = 1; i < list.length; i++) if (list[i] === list[i - 1]) { const j = (i + 3) % list.length; [list[i], list[j]] = [list[j], list[i]]; }
  list.splice(Math.floor(list.length / 2), 0, "plaza");
  let x = 150; const gaps = [];
  for (const id of list) {
    const b = lotAt(id, x, r, T, plats, items, N); lots.push(b); if (id === "plaza") lots.home = x + b.w / 2;
    x += b.w; const gap = 90 + r() * 60; gaps.push(x + gap / 2); x += gap;
  }
  const W = Math.max(5200, Math.round(x + 60));
  /* 地段之间的空当：火盆、断墙、火药桶、木箱、许愿井、石像、月镜 */
  const small = shuffle(["well", "idol", "fire", "fire", "fire", "keg", "wall", "wall", "wall", "keg"]); gaps.forEach((gx, i) => { const k = small[i % small.length]; if (k === "wall") plats.push({ x: gx - 24, w: 48, h: 58, kind: "wall", pid: "w" + N.n++ }); else items.push({ k, x: gx, h: 0 }); });
  items.push({ k: "mirror", x: 84, h: 0, to: W - 84 }, { k: "mirror", x: W - 84, h: 0, to: 84 });
  for (const q of items) { if (q.k === "zip") { const x1 = clamp(q.x + (q.from || 0) + q.dx, 120, W - 120); if (q.from) q.x += q.from; if (Math.abs(x1 - q.x) < 240) q.off = true; q.x1 = x1; } }
  /* 火盆至少三盏、最多六盏，不够的摆到屋顶上 */
  { const roofs = shuffle(plats.filter((p) => p.kind === "deck" && !p.move && !p.crumb && p.h >= 90 && p.w >= 90 && !items.some((q) => q.h === p.h && q.x > p.x && q.x < p.x + p.w))); while (items.filter((q) => q.k === "fire").length < 6 && roofs.length) { const p = roofs.pop(); items.push({ k: "fire", x: p.x + 20 + r() * (p.w - 40), h: p.h }); } }
  plats.sort((a, b) => b.h - a.h);
  return { W, district, seed, T, plats, items: items.filter((q) => !q.off), lots, home: lots.home || W / 2, yards: lots.filter((b) => b.yard).map((b) => [b.x + b.yard[0], b.x + b.yard[1]]) };
}

/* 站长自己摆的街（own-map.js 的一张图，已经 clean 过）→ 跟 makeStreet 一样的东西，能直接打。
   keep：编辑页来回拖的时候，房子的画接着用上一次的，不用每动一下重画 */
const LOOSE = { crate: 1, cask: 1, keg: 1, chest: 1, vent: 1, zip: 1 }; /* 「自带的东西」关掉时拿走的 */
export function ownStreet(m, keep) {
  const T = THEME[m.d], plats = [], items = [], lots = [], N = { n: 0 }, W = m.W;
  for (const q of m.L) {
    let v = q.s >>> 0; const r = () => ((v = Math.imul(v, 1664525) + 1013904223 >>> 0) / 4294967296), at = items.length, b = lotAt(q.k, q.x, r, T, plats, items, N); b.key = q.k + "|" + q.s + "|" + m.d; b.own = q;
    if (q.bare) items.splice(at, Infinity, ...items.slice(at).filter((k) => !LOOSE[k.k])); const old = keep && keep.get(b.key); if (old) Object.assign(b, old); lots.push(b);
  }
  for (const q of items) if (q.k === "zip") { const x1 = clamp(q.x + (q.from || 0) + q.dx, 60, W - 60); if (q.from) q.x += q.from; if (Math.abs(x1 - q.x) < 200) q.off = true; q.x1 = x1; }
  for (const q of m.P) { const pl = { x: q.x, w: q.w, h: q.h, kind: q.k === "awn" || q.k === "wall" ? q.k : "deck", pid: "o" + N.n++, own: q }; if (q.k === "crumb") pl.crumb = 1; if (q.k === "lift") { pl.h = 14; pl.move = { k: "lift", h0: 14, h1: q.h, a: q.x % 13, top: q.h + 90 }; } if (q.k === "deck") pl.legs = !q.bare; if (q.prize) pl.prize0 = pl.prize = q.prize; plats.push(pl); }
  /* 放在半空的东西：落到正下方最近的一层 */
  const still = plats.filter((p) => !p.move && !p.crumb), base = (x, h) => still.reduce((a, p) => (p.h <= h + 8 && p.h > a && x > p.x - 4 && x < p.x + p.w + 4 ? p.h : a), 0);
  for (const q of m.I) items.push({ ...q, h: base(q.x, q.h), lit: q.on ? true : undefined, own: q }); const M = items.filter((q) => q.k === "mirror"); if (M.length === 2) { M[0].to = M[1].x; M[1].to = M[0].x; }
  plats.sort((a, b) => b.h - a.h);
  return { W, district: m.d, seed: 1, T, plats, items: items.filter((q) => !q.off), lots, home: m.home, name: m.name, yards: lots.filter((b) => b.yard).map((b) => [b.x + b.yard[0], b.x + b.yard[1]]) };
}

/* ==================== 会动、能互动的部分 ==================== */
/* A：game.js 递过来的工具（和 foes.js 同一份） */
export function streetKit(A) {
  const S = () => A.S(), P = () => A.S().p, G = () => A.GROUND(), me = () => A.S().street;
  let bolts = [], waves = [], ally = null, t = 0, was = null;
  const buff = { atk: 0, spd: 0, regen: 0 };
  const STAND = { shrine: 1, well: 1.1, idol: 1, mirror: 0.75 };
  const HIT = { bell: [40, 58], gun: [48, 60], fire: [22, 60], keg: [20, 44], crate: [18, 34], cask: [18, 40], grave: [18, 46] };
  const SMASH = { crate: 1, cask: 1, grave: 1, keg: 1 };
  const NAME = { shrine: "月祠", well: "许愿井", idol: "守夜石像", mirror: "月镜", bell: "大钟", gun: "弩炮" };

  function begin() { bolts = []; waves = []; ally = null; was = null; buff.atk = buff.spd = buff.regen = 0; P().zip = null; }
  const alive = () => S().foes.filter((f) => f.st !== "dead" && !f.under);
  const loot = (q, tier) => { /* 木箱、酒桶、墓碑里的东西 */
    const p = P(), y = G() - q.h - 50, a = Math.random();
    if (a < 0.34) { p.hp = Math.min(p.max, p.hp + 12); A.text(q.x, y, "生命 +12", "#90ffc1"); }
    else if (a < 0.55) { A.gainEn(18); A.text(q.x, y, "能量 +18", "#ffe38f"); }
    else if (a < 0.9) { const g = A.GEM(3 + tier * 2 + Math.floor(Math.random() * 5)); A.gem(g); A.text(q.x, y, `+${g}◆`, "#9fe7ff"); }
    else { A.points(5); A.text(q.x, y, "天赋进度 +5", "#d2a8ff"); }
  };

  /* ---------- 打到东西 ---------- */
  function hit(x0, x1, y0, y1, seen) {
    if (!me()) return 0; let n = 0; if (A.bits) A.bits.push(x0, x1, y0, y1, P().face, 0.5);
    for (const q of me().items) {
      const box = HIT[q.k]; if (!box || q.gone > 0 || q.cd > 0 || (seen && seen.has(q))) continue;
      const bot = G() - q.h + (q.k === "bell" ? 34 : 0), top = bot - box[1]; if (q.x + box[0] < x0 || q.x - box[0] > x1 || bot < y0 || top > y1) continue;
      if (seen) seen.add(q); n++; q.shake = 0.18; if (!q.lit && !(q.fuse > 0)) A.used(); struck(q);
    }
    return n;
  }
  /* 怪被打飞撞上箱子、酒桶、墓碑：撞碎；撞上火药桶：点着 */
  function bumped() { for (const f of S().foes) { if (!(f.st === "hurt" || (f.st === "dead" && f.t < 0.5)) || Math.abs(f.vx) < 190 || f.under) continue; for (const q of me().items) { if (!SMASH[q.k] || q.gone > 0 || q.fuse > 0) continue; const y = G() - q.h; if (Math.abs(f.x - q.x) < f.w * 0.5 + 15 && f.y > y - 46 && f.y - f.h < y) { q.hp = 1; q.shake = 0.18; struck(q, Math.sign(f.vx), 1.15); } } } }
  function struck(q, dir = P().face, pow = 1) {
    const p = P(), y = G() - q.h;
    if (q.k === "bell") { q.cd = 45; q.ring = 1.6; sfx.round(); A.shake(10); waves.push({ x: q.x, y: y - 10, t: 0 }); A.text(q.x, y - 96, "钟响了 · 怪都晕住了", "#ffe08a", true); for (const f of alive()) if (Math.abs(f.x - q.x) < 1300) A.stun(f, 2.8); }
    else if (q.k === "gun") { q.cd = 9; q.kick = 0.4; const d = p.face; bolts.push({ x: q.x + d * 40, y: y - 40, d, seen: new Set() }); sfx.shoot("ximeng", "big"); A.shake(8); A.burst(q.x + d * 50, y - 40, "#ffe0b0", 14, 260); }
    else if (q.k === "fire") { if (q.lit) return; q.lit = true; A.burst(q.x, y - 46, "#ffb35c", 22, 240); sfx.spell("nu"); const all = me().items.filter((o) => o.k === "fire"), n = all.filter((o) => o.lit).length; if (n < all.length) A.text(q.x, y - 78, `火盆 ${n}/${all.length}`, "#ffcf8a"); else { const g = A.GEM(20 + 6 * S().night); A.gem(g); A.points(18); p.hp = Math.min(p.max, p.hp + p.max * 0.3); A.text(p.x, p.y - 140, "火盆全亮了", "#ffe08a", true); A.text(p.x, p.y - 112, `+${g}◆  天赋进度 +18`, "#ffcf8a"); sfx.bless(); } }
    else if (q.k === "keg") { if (!(q.fuse > 0)) { q.fuse = 0.65; sfx.gain(0.5).aim(); } }
    else { q.hp = (q.hp ?? (q.k === "grave" ? 2 : 1)) - 1; A.burst(q.x, y - 18, q.k === "grave" ? "#8d97ad" : "#a07850", 8, 170); if (q.hp > 0) return; q.gone = 150; q.hp = undefined; A.burst(q.x, y - 18, q.k === "grave" ? "#8d97ad" : "#a07850", 16, 240); if (A.bits) A.bits.smash(q.k, q.x, y, dir, pow); sfx.gain(0.6).crack();
      if (q.k === "grave" && Math.random() < 0.3) { const f = A.spawn(Math.random() < 0.5 ? "walker" : "wisp", q.x); f.y = f.fly ? G() - 60 : G(); f.free = true; if (!f.fly) A.rise(f); A.text(q.x, y - 60, "惊动了什么", "#c8b4ff"); } else loot(q, q.k === "grave" ? 3 : 1); }
  }
  /* 射手自动瞄：附近没怪的时候，瞄看得见的钟、火盆、箱子 */
  function aim(r) { const p = P(); let b = null, bd = r; if (me()) for (const q of me().items) { if (!HIT[q.k] || q.gone > 0 || q.cd > 0 || q.lit || q.fuse > 0) continue; const d = Math.hypot(q.x - p.x, (G() - q.h - p.y) * 0.8); if (d < bd) { bd = d; b = q; } } return b ? { x: b.x, y: G() - b.h + (b.k === "bell" ? 34 : 0), w: 30, h: HIT[b.k][1], st: "idle", prop: true } : null; }

  /* ---------- 站住一会儿 ---------- */
  function use(q) {
    const p = P(), y = G() - q.h; q.hold = 0; A.used();
    if (q.k === "mirror") { const o = me().items.find((k) => k.k === "mirror" && k !== q); if (!o) return; A.burst(p.x, p.y - 46, "#cfe0ff", 26, 260, 0); p.x = clamp(o.x, 40, A.WORLD() - 40); p.y = G() - o.h; q.cd = o.cd = 4; p.inv = Math.max(p.inv, 0.8); A.snap(); A.burst(p.x, p.y - 46, "#cfe0ff", 26, 260, 0); sfx.spell("jing"); A.flash(0.25); }
    else if (q.k === "shrine") { q.cd = 95; const k = ["atk", "spd", "regen"][Math.floor(Math.random() * 3)]; buff[k] = 30; sfx.bless(); A.burst(p.x, p.y - 50, "#f3e9cc", 30, 260, 0); A.text(p.x, p.y - 140, { atk: "月怒 · 30 秒伤害 +40%", spd: "月步 · 30 秒跑得更快、闪避更勤", regen: "月愈 · 30 秒一直回血" }[k], "#ffe9b0", true); }
    else if (q.k === "idol") { q.cd = 100; q.awake = 26; ally = { x: q.x, y: G(), face: p.face, t: 0, until: 26, swing: 0, cd: 0.4, home: q }; sfx.emerge(); A.shake(7); A.burst(q.x, y - 50, "#aab6cc", 30, 280); A.text(q.x, y - 150, "石像醒了，帮你打 26 秒", "#dfe6f2", true); }
    else if (q.k === "well") { const c = A.GEM(12); if (S().crystals - (S().banked || 0) < c) { q.cd = 3; A.text(p.x, p.y - 120, `许愿要 ${c}◆`, "#c9c3e6"); return; } A.gem(-c); q.cd = 25; sfx.coin(); const a = Math.random();
      if (a < 0.3) { p.hp = p.max; A.text(p.x, p.y - 130, "许愿：生命回满", "#9ff0b0", true); sfx.heal(); } else if (a < 0.55) { A.points(14); A.text(p.x, p.y - 130, "许愿：天赋进度 +14", "#d2a8ff", true); sfx.bless(); } else if (a < 0.8) { A.gem(c * 3); A.text(p.x, p.y - 130, `许愿：井里喷出 ${c * 3}◆`, "#9fe7ff", true); A.burst(q.x, y - 30, "#9fe7ff", 30, 380); }
      else { A.text(p.x, p.y - 130, "许愿：井里爬出东西来了", "#ff9a9a", true); A.shake(8); for (let i = 0; i < 3; i++) { const f = A.spawn(i ? "runner" : "brute", clamp(q.x + (i - 1) * 60, 40, A.WORLD() - 40)); f.y = G(); f.free = true; A.rise(f); } } }
  }

  /* ---------- 每帧：人动之前 ---------- */
  function pre(dt) {
    const s = S(), p = P(); t += dt; for (const k in buff) buff[k] = Math.max(0, buff[k] - dt); if (buff.regen > 0 && p.hp > 0 && !s.over) p.hp = Math.min(p.max, p.hp + p.max * 0.025 * dt);
    const M = me(); if (!M) return;
    const riders = [p, ...s.foes.filter((f) => f.st !== "dead" && !f.fly && f.ground)];
    for (const pl of M.plats) {
      if (pl.move) { const m = pl.move; let nx = pl.x, nh = pl.h; if (m.k === "sail") { const a = t * 0.42 + m.a; nx = m.cx + Math.cos(a) * m.R - pl.w / 2; nh = m.h + Math.sin(a) * m.R; } else { const u = ((t + m.a) % 13) / 13, e = u < 0.36 ? u / 0.36 : u < 0.5 ? 1 : u < 0.86 ? 1 - (u - 0.5) / 0.36 : 0, k = e * e * (3 - 2 * e); nh = m.h0 + (m.h1 - m.h0) * k; }
        const dx = nx - pl.x, dh = nh - pl.h; for (const e of riders) if (e.ground && Math.abs(G() - pl.h - e.y) < 2.5 && e.x > pl.x - 6 && e.x < pl.x + pl.w + 6) { e.x += dx; e.y = Math.min(G(), e.y - dh); } pl.x = nx; pl.h = nh; }
      if (pl.crumb) { if (pl.h < -999) { pl.back -= dt; if (pl.back <= 0) { pl.h = pl.h0; pl.crT = 0; } } else { const on = p.ground && Math.abs(G() - pl.h - p.y) < 2 && p.x > pl.x - 6 && p.x < pl.x + pl.w + 6; if (on || pl.crT > 0) { pl.crT = (pl.crT || 0) + dt; if (pl.crT > 0.9) { pl.h0 = pl.h; pl.h = -9999; pl.back = 5; A.burst(pl.x + pl.w / 2, G() - pl.h0, "#8a6a44", 18, 200); if (A.bits) A.bits.boards(pl.x, G() - pl.h0, pl.w); sfx.gain(0.4).crack(); } } } }
      if (pl.prize0 && !pl.prize) { pl.backT = (pl.backT ?? 80) - dt; if (pl.backT <= 0) { pl.backT = 80; pl.prize = pl.prize0; s.collected.delete(pl.pid); } }
      if (pl.squash > 0) pl.squash -= dt;
    }
    was = { ground: p.ground, vy: p.vy };
    if (p.zip) { const z = p.zip; if (p.vy < -150 || p.st === "dodge" || p.st === "hurt" || p.st === "plunge" || p.hp <= 0) { p.zip = null; z.q.cd = 0.8; } else { p.vx = 0; p.vy = 0; p.ground = false; p.jumps = 0; } }
  }
  /* ---------- 每帧：人动之后 ---------- */
  function post(dt) {
    const s = S(), p = P(), M = me(); if (!M) return;
    if (p.zip) { const z = p.zip; z.k += dt * 620 / z.L; if (z.k >= 1) { p.zip = null; z.q.cd = 1.2; p.vx = z.d * 260; p.vy = -120; p.jumps = 1; } else { p.x = z.x0 + (z.x1 - z.x0) * z.k; p.y = z.y0 + (z.y1 - z.y0) * z.k + Math.sin(z.k * Math.PI) * 14 + 92; p.vy = 0; p.face = z.d; if (p.y > G()) { p.zip = null; } } }
    if (was && !was.ground && p.ground && was.vy > 200) { const pl = M.plats.find((o) => o.kind === "awn" && Math.abs(G() - o.h - p.y) < 2 && p.x > o.x - 6 && p.x < o.x + o.w + 6); if (pl) { pl.squash = 0.3; if (p.st !== "land" && p.st !== "attack") { p.vy = -860; p.ground = false; p.jumps = 1; if (p.st === "idle" || p.st === "run") p.st = "jump"; p.airDash = false; sfx.jump(A.id, true); A.burst(p.x, p.y, "#ffe0b0", 8, 160); } } }
    const calm = p.ground && Math.abs(p.vx) < 24 && (p.st === "idle" || p.st === "run") && !s.over;
    for (const q of M.items) {
      if (q.cd > 0) q.cd -= dt; if (q.shake > 0) q.shake -= dt; if (q.gone > 0) q.gone -= dt; if (q.ring > 0) q.ring -= dt; if (q.kick > 0) q.kick -= dt;
      const dx = Math.abs(p.x - q.x), y = G() - q.h, near = dx < 46 && Math.abs(p.y - y) < 8;
      if (STAND[q.k]) { if (near && calm && !(q.cd > 0) && !(q.awake > 0)) { q.hold = (q.hold || 0) + dt; if (q.hold >= STAND[q.k]) use(q); } else q.hold = Math.max(0, (q.hold || 0) - dt * 2); if (q.awake > 0) q.awake -= dt; }
      else if (q.k === "spring") { q.full = Math.min(1, (q.full ?? 1) + dt / 110); if (dx < 62 && Math.abs(p.y - y) < 30 && p.hp < p.max && q.full > 0 && p.hp > 0 && !s.over) { const v = Math.min(p.max * 0.07 * dt, p.max - p.hp); p.hp += v; q.full = Math.max(0, q.full - v / (p.max * 0.4)); if (Math.random() < 0.3) A.burst(p.x + rnd(-14, 14), p.y - rnd(10, 60), "#9ff0d0", 1, 60); } }
      else if (q.k === "vent") { q.t = (q.t ?? rnd(0, 4)) + dt; const k = q.t % 5.2; q.blow = k > 4; if (q.blow) { if (Math.random() < 0.8) s.parts.push({ x: q.x + rnd(-16, 16), y: y - 4, vx: rnd(-20, 20), vy: -rnd(320, 620), g: 0, life: 0.45, col: Math.random() < 0.5 ? "#e8e2ee" : "#c9c0d6", r: 5 }); if (dx < 30 && p.y > y - 120 && p.vy > -500 && p.st !== "dodge" && p.hp > 0) { p.vy = -900; p.ground = false; p.jumps = 1; if (p.st === "idle" || p.st === "run") p.st = "jump"; } for (const f of alive()) if (Math.abs(f.x - q.x) < 34 && !f.fly && f.y > y - 60 && f.ground && f.type !== "boss") { f.vy = -760; f.ground = false; A.zap(f, Math.max(6, f.maxHp * (f.elite ? 0.05 : 0.16)), { col: "#ffe0c0" }); } } }
      else if (q.k === "keg" && q.fuse > 0) { q.fuse -= dt; if (Math.random() < 0.7) A.burst(q.x, y - 40, "#ffd27a", 1, 120); if (q.fuse <= 0) { q.gone = 55; A.foes().blast(q.x, y - 24, 158, 0, { col: "#ffb35c", foe: 0.45 }); if (A.bits) A.bits.smash("keg", q.x, y, q.x > p.x ? 1 : -1); for (const f of alive()) if (Math.abs(f.x - q.x) < 158 && Math.abs(f.y - f.h / 2 - y + 24) < 180) A.zap(f, A.ATK() * 5, { col: "#ffd27a" }); if (Math.abs(p.x - q.x) < 110 && Math.abs(p.y - y) < 120) A.hurt(A.dmg(11), q.x); for (const o of M.items) if (o !== q && o.k === "keg" && !(o.gone > 0) && !(o.fuse > 0) && Math.abs(o.x - q.x) < 190 && Math.abs(o.h - q.h) < 130) o.fuse = 0.22; } }
      else if (q.k === "chest" && !q.open && dx < 34 && Math.abs(p.y - y) < 6 && p.ground) { q.open = true; const g = A.GEM(10 + 3 * s.night); A.gem(g); A.points(9); p.hp = Math.min(p.max, p.hp + 15); A.gainEn(20); A.burst(q.x, y - 20, "#ffe08a", 24, 260); A.text(p.x, p.y - 120, `宝箱 · +${g}◆  天赋进度 +9`, "#ffe08a", true); sfx.bless(); }
      else if (q.k === "zip" && !p.zip && !(q.cd > 0) && p.hp > 0 && dx < 30 && Math.abs(p.y - y) < 60 && p.st !== "dodge" && Math.sign(q.x1 - q.x) === (p.vx > 40 ? 1 : p.vx < -40 ? -1 : 0)) { const y1 = G() - q.h1; p.zip = { q, k: 0, x0: q.x, y0: y - 92, x1: q.x1, y1: y1 - 92, d: Math.sign(q.x1 - q.x), L: Math.hypot(q.x1 - q.x, q.h1 - q.h) }; p.vy = 0; p.ground = false; if (p.st === "idle" || p.st === "run") p.st = "jump"; sfx.dash(A.id); }
      else if (q.k === "sparks" && Math.random() < dt * 9) s.parts.push({ x: q.x + rnd(-12, 12), y: y - 10, vx: rnd(-50, 70), vy: -rnd(60, 190), g: 120, life: rnd(0.4, 0.9), col: Math.random() < 0.5 ? "#ffb35c" : "#ff7a3c", r: 3 });
      if (q.k === "fire" && q.lit) for (const f of s.foes) if (f.st !== "dead" && Math.abs(f.x - q.x) < 130 && Math.abs(f.y - y) < 130) f.slowT = Math.max(f.slowT || 0, 0.12);
    }
    bumped();
    for (const b of bolts) { b.x += b.d * 1150 * dt; for (const f of alive()) if (!b.seen.has(f) && Math.abs(f.x - b.x) < f.w / 2 + 40 && f.y > b.y - 34 && f.y - f.h < b.y + 34) { b.seen.add(f); A.zap(f, A.ATK() * 7 + f.maxHp * (f.elite || f.type === "boss" ? 0.04 : 0.2), { col: "#ffe0b0", kb: 420, up: 170, dir: b.d }); } if (Math.random() < 0.8) A.burst(b.x - b.d * 40, b.y, "#ffe0b0", 1, 90); }
    bolts = bolts.filter((b) => b.x > -80 && b.x < A.WORLD() + 80);
    for (const w of waves) w.t += dt; waves = waves.filter((w) => w.t < 1.3);
    if (ally) guardian(dt);
  }
  function guardian(dt) { /* 醒过来的守夜石像：走到最近的怪旁边，抡大剑 */
    const a = ally, g = G(); a.t += dt; a.cd -= dt; a.swing = Math.max(0, a.swing - dt); if (a.t > a.until) { A.burst(a.x, a.y - 50, "#aab6cc", 34, 260); sfx.gain(0.6).crack(); ally = null; return; }
    let T = null, d = 760; for (const f of alive()) { const k = Math.abs(f.x - a.x) + Math.abs(f.y - g) * 0.6; if (k < d) { d = k; T = f; } }
    const goal = T ? T.x : P().x - P().face * 60, dx = goal - a.x; a.face = Math.sign(dx) || a.face; const far = Math.abs(dx) > (T ? 74 : 40); a.vx = far && a.swing <= 0.1 ? a.face * 175 : 0; a.x = clamp(a.x + a.vx * dt, 30, A.WORLD() - 30); a.y = g;
    if (T && !far && a.cd <= 0) { a.cd = 1.15; a.swing = 0.42; a.done = false; } if (a.swing > 0 && a.swing < 0.24 && !a.done) { a.done = true; A.shake(5); sfx.gain(0.6).swing(true, "selians"); for (const f of alive()) if ((f.x - a.x) * a.face > -40 && Math.abs(f.x - a.x) < 140 && f.y > g - 130) A.zap(f, A.ATK() * 3.2, { col: "#dfe6f2", kb: 260, up: 150, dir: a.face }); }
  }

  /* ==================== 画 ==================== */
  const PAD = 34;
  function tall(b) { /* 先空跑一遍，看这个地段最高画到哪，画布就只开那么高：省内存，每一帧贴图也快 */
    let top = 0, m = new DOMMatrix(); const st = [], noop = () => {}, hit = (x, y, r = 0) => { const Y = m.b * x + m.d * y + m.f - r * (Math.abs(m.b) + Math.abs(m.d)); if (Y < top) top = Y; };
    const on = {
      save: () => st.push(DOMMatrix.fromMatrix(m)), restore: () => { m = st.pop() || new DOMMatrix(); }, translate: (x, y) => { m.translateSelf(x, y); }, scale: (x, y = x) => { m.scaleSelf(x, y); }, rotate: (a) => { m.rotateSelf(a * 180 / Math.PI); },
      moveTo: hit, lineTo: hit, arc: hit, arcTo: (a, b2, c, d) => { hit(a, b2); hit(c, d); }, ellipse: (x, y, a, c) => hit(x, y, Math.max(a, c)), quadraticCurveTo: (a, b2, c, d) => { hit(a, b2); hit(c, d); }, bezierCurveTo: (...p) => { for (let i = 0; i < 6; i += 2) hit(p[i], p[i + 1]); },
      fillRect: (x, y, w, h) => { hit(x, y); hit(x + w, y); hit(x, y + h); hit(x + w, y + h); }, fillText: (s, x, y) => hit(x, y, 46), createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), measureText: () => ({ width: 20 }),
    }; on.rect = on.strokeRect = on.roundRect = on.fillRect; on.strokeText = on.fillText;
    b.lamps = []; tap = (x, y, r, c, a) => b.lamps.push([m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r, c, a]);
    try { paint(b, new Proxy(on, { get: (t, k) => t[k] || noop, set: () => true })); } finally { tap = null; } return Math.min(660, Math.ceil(-top) + 10);
  }
  function paint(b, g) { let v = b.seed >>> 0; const r = () => ((v = Math.imul(v, 1664525) + 1013904223 >>> 0) / 4294967296); for (const fn of b.arts) fn(g, r); }
  function sprite(b) { /* 一个地段的画，第一次看到时画好存着 */
    if (b.cv) return b; const top = tall(b), sc = Math.min(window.devicePixelRatio || 1, 1.5), cv = document.createElement("canvas"); cv.width = Math.ceil((b.w + PAD * 2) * sc); cv.height = Math.ceil(top * sc); const g = cv.getContext("2d"); g.scale(sc, sc); g.translate(PAD, cv.height / sc); g.lineCap = "round"; g.lineJoin = "round";
    paint(b, g); b.cv = cv; b.top = cv.height / sc; return b;
  }
  /* ---------- 灯光（lights.js）---------- 房子自己的灯（窗、灯笼）不会动：先合成一张小光图（一格 = LQ 个单位），每帧贴一次就行 */
  const LQ = 6, LPAD = 210;
  function halo(b) {
    if (b.lit) return b.lit; sprite(b); const cv = document.createElement("canvas"); cv.width = Math.ceil((b.w + LPAD * 2) / LQ); cv.height = Math.ceil((b.top + LPAD * 2) / LQ); const g = cv.getContext("2d"); g.scale(1 / LQ, 1 / LQ); g.translate(LPAD, LPAD + b.top); g.globalCompositeOperation = "screen";
    for (const [x, y, r, c, a] of b.lamps) { const R = Math.min(210, r * 3.2); g.globalAlpha = Math.min(0.5, a * 0.72); g.drawImage(dot(c.slice(0, 7)), x - R, y - R, R * 2, R * 2); } return b.lit = cv;
  }
  const inView = (cam, W, pad) => (me() ? me().lots.filter((b) => b.x + b.w > cam - pad && b.x < cam + W + pad) : []);
  const lamps = (g, cam, W) => { g.globalAlpha = 1; for (const b of inView(cam, W, LPAD + 20)) { const c = halo(b); g.drawImage(c, b.x - LPAD, G() - b.top - LPAD, c.width * LQ, c.height * LQ); } };
  const walls = (g, cam, W) => { for (const b of inView(cam, W, 60)) { sprite(b); g.drawImage(b.cv, b.x - PAD, G() - b.top, b.w + PAD * 2, b.top); } };
  function lights(add, time, wob) { /* 街上会亮的东西 */
    if (!me()) return; for (const q of me().items) { const y = G() - q.h, off = q.cd > 0;
      if (q.k === "fire") { if (q.lit) add(q.x, y - 62, 400, "#ffa858", 0.68 * wob(q.x, time), 1.25); }
      else if (q.k === "lamp" || q.k === "lantern") add(q.x, y - (q.k === "lamp" ? 104 : 46), q.k === "lamp" ? 300 : 210, q.c || me().T.glow, 0.6 + 0.02 * Math.sin(time * 3 + q.x), 1.2);
      else if (q.k === "clock") add(q.x, y, 210, "#ffe6b0", 0.36); else if (q.k === "shrine") { if (!off) add(q.x, y - 66, 210, "#fff0c4", 0.42, 0.8); } else if (q.k === "well") { if (!off) add(q.x, y - 36, 130, "#9fe7ff", 0.32); }
      else if (q.k === "mirror") add(q.x, y - 52, 200, "#bcd2ff", off ? 0.15 : 0.4); else if (q.k === "spring") add(q.x, y - 40, 260, "#8ff0d0", 0.4 * (q.full ?? 1)); else if (q.k === "chest") { if (!q.open) add(q.x, y - 20, 130, "#ffe08a", 0.28); }
      else if (q.k === "keg") { if (q.fuse > 0 && !(q.gone > 0)) add(q.x, y - 44, 170, "#ffd27a", 0.5 + 0.4 * Math.sin(time * 50), 0.5); } else if (q.k === "sparks") add(q.x, y - 10, 230, "#ff8a4a", 0.46 * wob(q.x, time), 0.8); }
    if (ally) add(ally.x, ally.y - 50, 190, "#bfe0ff", 0.45); for (const b of bolts) add(b.x, b.y, 220, "#ffe0b0", 0.8); for (const w of waves) add(w.x, w.y, 420, "#ffe9b0", 0.9 * (1 - w.t / 1.3));
  }
  let backCv = null, backKey = "";
  function backRow(T, district) { /* 后面那一排黑乎乎的房子，跟着镜头慢慢移 */
    if (backCv && backKey === "d" + district) return backCv; backKey = "d" + district; const cv = backCv = document.createElement("canvas"); cv.width = 1400; cv.height = 330; const g = cv.getContext("2d"); g.translate(0, 330); let v = 91 + district * 77; const r = () => ((v = Math.imul(v, 1664525) + 1013904223 >>> 0) / 4294967296);
    for (let j = 0; j < 2; j++) { const c = j ? T.back : T.back2; let x = 0; while (x < 1400) { const w = Math.min(1400 - x, 54 + r() * 66), h = (j ? 60 : 110) + r() * (j ? 70 : 120), k = r(); rect(g, c, x, -h, w, h); if (w > 40) { if (k < 0.5) poly(g, c, x - 5, -h, x + w / 2, -h - 26 - r() * 26, x + w + 5, -h); else if (k < 0.7) { rect(g, c, x + w * 0.3, -h - 52, w * 0.3, 54); poly(g, c, x + w * 0.24, -h - 50, x + w * 0.45, -h - 92, x + w * 0.66, -h - 50); } for (let y = -h + 14; y < -24; y += 25) for (let a = x + 9; a < x + w - 12; a += 17) if (r() < 0.24) rect(g, j ? "#e0a468" : "#a97c5c", a, y, 5, 9); } x += w + (r() < 0.3 ? 8 : 0); } }
    const fog = g.createLinearGradient(0, -330, 0, 0); fog.addColorStop(0, T.back + "00"); fog.addColorStop(1, T.back + "aa"); g.globalCompositeOperation = "source-atop"; g.fillStyle = fog; g.fillRect(0, -330, 1400, 330); return cv;
  }
  function drawBack(g, cam, W) { const M = me(); if (!M) return; const cv = backRow(M.T, M.district), off = -((cam * 0.55) % 1400); for (let x = off; x < W; x += 1400) if (x > -1400) g.drawImage(cv, x, G() - 328); }
  function icon(g, prize, time) { const col = prize === "heal" ? "#90ffc1" : "#ffe38f"; g.save(); g.translate(0, -24 + Math.sin(time * 3) * 3); g.globalAlpha = 0.35; disk(g, 0, 0, 20, col + "55"); g.globalAlpha = 1; g.save(); g.rotate(Math.PI / 4); rect(g, col, -9, -9, 18, 18); g.restore(); g.fillStyle = "#152337"; g.font = "bold 14px sans-serif"; g.textAlign = "center"; g.fillText(prize === "heal" ? "+" : "ϟ", 0, 5); g.restore(); }
  function draw(g, cam, W, time) {
    const M = me(); if (!M) return; const T = M.T, ground = G(), see = (x, w) => x + w > cam - 60 && x < cam + W + 60;
    g.save(); g.translate(-cam, ground); g.lineCap = "round"; g.lineJoin = "round";
    for (const q of M.items) if (q.k === "hub" && see(q.x - q.R, q.R * 2)) sails(g, q, T, time, false);
    for (const b of M.lots) if (see(b.x - PAD, b.w + PAD * 2)) { sprite(b); g.drawImage(b.cv, b.x - PAD, -b.top, b.w + PAD * 2, b.top); }
    for (const q of M.items) if (q.k === "hub" && see(q.x - q.R, q.R * 2)) sails(g, q, T, time, true);
    for (const pl of M.plats) {
      if (!see(pl.x, pl.w) || pl.h < -999) continue;
      if (pl.kind === "awn") { const [a, c] = pl.c || T.cloth, sq = pl.squash > 0 ? Math.sin(pl.squash / 0.3 * Math.PI) * 9 : 0, n = Math.round(pl.w / 18), k = pl.w / n; for (let i = 0; i < n; i++) { const x = pl.x + i * k; poly(g, i % 2 ? c : a, x + 5, -pl.h + sq, x + k + 5 * (i < n - 1 ? 1 : -1), -pl.h + sq, x + k, -pl.h + 20 + sq * 0.5, x, -pl.h + 20 + sq * 0.5); g.beginPath(); g.arc(x + k / 2, -pl.h + 20 + sq * 0.5, k / 2, 0, Math.PI); g.fill(); } rect(g, "#ffd9ec", pl.x, -pl.h + sq - 2, pl.w, 3); }
      else if (pl.kind === "wall") { rect(g, T.stone, pl.x, -pl.h, pl.w, pl.h); for (let b = 8; b < pl.h; b += 12) { rect(g, T.wall, pl.x, -pl.h + b, pl.w, 2); rect(g, T.wall, pl.x + (b % 24 < 12 ? 13 : 32), -pl.h + b, 2, 11); } rect(g, "#b47855", pl.x + 2, -pl.h, 4, pl.h); rect(g, "#b47855", pl.x + pl.w - 6, -pl.h, 4, pl.h); rect(g, "#59566f", pl.x - 2, -pl.h, pl.w + 4, 7); rect(g, "#ffca7b", pl.x - 2, -pl.h, pl.w + 4, 2.5); }
      else if (pl.move) { if (pl.move.k === "lift") { const top = pl.move.top || 388; if (pl.own) { const cx = pl.x + pl.w / 2; rect(g, "#1f1c38", cx - 3, -top, 6, top); rect(g, "#4b4468", cx - 20, -top - 6, 40, 7); disk(g, cx, -top, 6, "#8a83a0"); } line(g, "#6b5f8a", 2, pl.x + 6, -pl.h, pl.x + pl.w / 2, -top); line(g, "#6b5f8a", 2, pl.x + pl.w - 6, -pl.h, pl.x + pl.w / 2, -top); } slab(g, pl.x, pl.h, pl.w, "#7a5f3c", "#ffe08a"); }
      else if (pl.crumb) { const j = pl.crT > 0 ? Math.sin(time * 70) * 2 : 0; rect(g, "#6b5238", pl.x + j, -pl.h, pl.w, 9); for (let a = pl.x + 8; a < pl.x + pl.w - 4; a += 17) rect(g, "#3b2c1e", a + j, -pl.h + 2, 2, 7); rect(g, "#e0b080", pl.x + j, -pl.h, pl.w, 2.5); }
      else if (pl.own) { if (pl.legs) scaffold(g, pl.x, pl.w, pl.h); else for (const s of [14, pl.w - 20]) poly(g, "#4b4468", pl.x + s, -pl.h + 8, pl.x + s + 6, -pl.h + 8, pl.x + s + 3, -pl.h + 20); slab(g, pl.x, pl.h, pl.w); } /* 自己摆的木板：有架子、没架子 */
      if (pl.prize) { g.save(); g.translate(pl.x + pl.w / 2, -pl.h); icon(g, pl.prize, time); g.restore(); }
    }
    for (const q of M.items) if (see(q.x - 90, 180) || q.k === "zip") { g.save(); g.translate(q.x + (q.shake > 0 ? Math.sin(time * 90) * 2.5 : 0), -q.h); thing(g, q, T, time); g.restore(); }
    g.restore();
  }
  function sails(g, q, T, time, front) { /* 风车叶子：布帆在塔后面，木架和轮轴在前面 */
    g.save(); g.translate(q.x, -q.h); for (let i = 0; i < 4; i++) { const a = -(t * 0.42 + i * TAU / 4), x = Math.cos(a), y = Math.sin(a); if (!front) { poly(g, T.cloth[1] + "cc", x * 24, y * 24, x * 128 - y * 26, y * 128 + x * 26, x * 132, y * 132); } else line(g, "#6b5238", 6, 0, 0, x * q.R, y * q.R); } if (front) { disk(g, 0, 0, 14, "#4a3828"); disk(g, 0, 0, 7, "#e8bd5a"); } g.restore();
  }
  function flame(g, x, y, h, time, k) { const s = Math.sin(time * 13 + k) * 3; poly(g, "#ff8a3c", x - h * 0.36, y, x - h * 0.3, y - h * 0.5, x + s, y - h, x + h * 0.3, y - h * 0.45, x + h * 0.36, y); poly(g, "#ffe08a", x - h * 0.18, y, x + s * 0.5, y - h * 0.6, x + h * 0.18, y); }
  function thing(g, q, T, time) {
    const off = q.cd > 0;
    if (q.k === "bell") { const a = q.ring > 0 ? Math.sin(q.ring * 14) * 0.32 * q.ring : 0; g.save(); g.translate(0, -56); line(g, "#6b5238", 7, -70, 0, 70, 0); g.rotate(a); rect(g, "#a8782e", -5, 0, 10, 10); g.fillStyle = off ? "#a08a56" : "#e8bd5a"; g.beginPath(); g.moveTo(-14, 10); g.quadraticCurveTo(-22, 40, -40, 74); g.lineTo(40, 74); g.quadraticCurveTo(22, 40, 14, 10); g.closePath(); g.fill(); poly(g, off ? "#b9a676" : "#ffe7a3", -9, 14, -3, 14, -14, 70, -28, 70); rect(g, "#a8782e", -43, 70, 86, 7); disk(g, 0, 84, 8, "#8a5f26"); g.restore(); }
    else if (q.k === "clock") { glow(g, 0, 0, 70, "#ffe6b0", 0.35); disk(g, 0, 0, 40, "#3a3350"); disk(g, 0, 0, 35, "#f6e7c4"); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(g, "#5a4a3a", i % 3 ? 1.6 : 3.4, Math.cos(a) * 28, Math.sin(a) * 28, Math.cos(a) * 33, Math.sin(a) * 33); } const u = A.clock(), a = u * TAU - Math.PI / 2, b = u * 12 * TAU - Math.PI / 2; line(g, "#2a2030", 5, 0, 0, Math.cos(a) * 18, Math.sin(a) * 18); line(g, "#2a2030", 3, 0, 0, Math.cos(b) * 27, Math.sin(b) * 27); disk(g, 0, 0, 3.6, "#a33b3b"); }
    else if (q.k === "gun") { const d = P().x < q.x + 200 && P().x > q.x - 200 ? P().face : 1, k = q.kick > 0 ? q.kick * 26 : 0; rect(g, "#4a3828", -18, -20, 36, 20); rect(g, "#6b5238", -22, -24, 44, 6); g.save(); g.translate(0, -38); g.scale(d, 1); g.translate(-k, 0); rect(g, "#6b5238", -34, -5, 78, 10); g.strokeStyle = "#9aa7bd"; g.lineWidth = 6; g.beginPath(); g.moveTo(16, -32); g.quadraticCurveTo(46, 0, 16, 32); g.stroke(); line(g, "#efe3c4", 2, 16, -32, off ? 20 : -22, 0, 16, 32); if (!off) { line(g, "#d9c9a3", 5, -22, 0, 52, 0); poly(g, "#f2f6ff", 68, 0, 48, -9, 48, 9); } g.restore(); }
    else if (q.k === "fire") { if (q.lit) glow(g, 0, -56, 105 + Math.sin(time * 9 + q.x) * 6, "#ffb35c", 0.55); line(g, "#4a4458", 5, -13, 0, -5, -34); line(g, "#4a4458", 5, 13, 0, 5, -34); poly(g, "#6c6680", -20, -46, 20, -46, 12, -30, -12, -30); rect(g, "#8a83a0", -22, -49, 44, 5); if (q.lit) { flame(g, -7, -48, 24, time, 1); flame(g, 8, -48, 22, time, 4); flame(g, 0, -48, 36, time, 2); } else for (let i = 0; i < 3; i++) rect(g, "#5a4430", -12 + i * 9, -53, 7, 5); }
    else if (q.k === "lamp" || q.k === "lantern") { const c = q.c || T.glow, up = q.k === "lamp" ? 104 : 46; q.up = up; rect(g, "#2a2844", -2.5, -up + 8, 5, up - 8); rect(g, "#3a3658", -9, -5, 18, 5); if (q.k === "lamp") rect(g, "#2a2844", -11, -up + 7, 22, 4); glow(g, 0, -up, 46, c, 0.5); poly(g, "#4a3b34", -10, -up - 13, 0, -up - 20, 10, -up - 13); g.fillStyle = c; g.beginPath(); g.ellipse(0, -up, 9, 12, 0, 0, 7); g.fill(); g.fillStyle = "#fff8e0"; g.beginPath(); g.ellipse(-1, -up + 1, 4, 7, 0, 0, 7); g.fill(); rect(g, "#4a3b34", -7, -up + 10, 14, 3); }
    else if (q.k === "keg") { if (q.gone > 0) return; const hot = q.fuse > 0 && Math.sin(time * 50) > 0; g.fillStyle = hot ? "#ff8a5c" : "#8a3a30"; g.beginPath(); g.ellipse(0, -20, 17, 21, 0, 0, 7); g.fill(); rect(g, "#4a4458", -17, -31, 34, 4); rect(g, "#4a4458", -17, -13, 34, 4); poly(g, "#ffd27a", 0, -28, 6, -17, -6, -17); line(g, "#d9c9a3", 2.4, 0, -40, 5, -47); if (q.fuse > 0) disk(g, 5, -48, 4, "#fff0b0"); }
    else if (q.k === "crate") { if (q.gone > 0) return; rect(g, "#6e5640", -16, -32, 32, 32); g.strokeStyle = "#3e2e20"; g.lineWidth = 3; g.strokeRect(-15, -31, 30, 30); line(g, "#3e2e20", 3, -13, -29, 13, -3); line(g, "#8a6e52", 2, -14, -30, 14, -30); }
    else if (q.k === "cask") { if (q.gone > 0) return; g.fillStyle = "#7a5a3a"; g.beginPath(); g.ellipse(0, -18, 15, 19, 0, 0, 7); g.fill(); rect(g, "#3e2e20", -15, -28, 30, 3.4); rect(g, "#3e2e20", -15, -12, 30, 3.4); disk(g, 0, -20, 3.4, "#3e2e20"); }
    else if (q.k === "grave") { if (q.gone > 0) { poly(g, "#4a5468", -16, 0, -12, -9, 0, -5, 8, -11, 17, 0); return; } g.fillStyle = "#5a6680"; if (q.s === 1) { rect(g, "#5a6680", -5, -46, 10, 46); rect(g, "#5a6680", -16, -36, 32, 9); } else { g.beginPath(); g.moveTo(-15, 0); g.lineTo(-15, -28); g.arc(0, -28, 15, Math.PI, 0); g.lineTo(15, 0); g.fill(); rect(g, "#3c465c", -8, -28, 16, 3); rect(g, "#3c465c", -8, -21, 12, 3); } rect(g, "#46506a", -20, -5, 40, 5); if (q.hp === 1) line(g, "#232a3a", 2, -3, -44, 3, -28, -4, -12); }
    else if (q.k === "shrine") { const y = -66 + Math.sin(time * 2) * 3; rect(g, T.stone2, -17, -40, 34, 20); if (!off) { glow(g, 0, y, 58, "#fff0c4", 0.6); disk(g, 0, y, 14, "#fff3cf"); disk(g, 6, y - 3, 12, T.wall2); } else { disk(g, 0, y, 14, "#6d6a86"); disk(g, 6, y - 3, 12, T.wall2); } ring(g, q, -100); }
    else if (q.k === "well") { rect(g, T.stone, -28, -30, 56, 30); for (let i = 0; i < 4; i++) rect(g, T.stone2, -26 + i * 14, i % 2 ? -26 : -14, 11, 8); rect(g, T.stone2, -32, -35, 64, 7); rect(g, "#6b5238", -27, -86, 5, 52); rect(g, "#6b5238", 22, -86, 5, 52); poly(g, T.roof2, -38, -84, 0, -112, 38, -84); line(g, "#8a7a5a", 2, 0, -86, 0, -50); rect(g, "#7a5a3a", -7, -52, 14, 12); if (!off) glow(g, 0, -36, 36, "#9fe7ff", 0.6); ring(g, q, -122); }
    else if (q.k === "idol") { rect(g, T.stone, -30, -18, 60, 18); rect(g, T.stone2, -34, -22, 68, 6); if (!(q.awake > 0)) { g.save(); g.translate(0, -20); knight(g, 0, off ? "#5d6880" : "#8d9ab4", off ? "#46506a" : "#6d7a94"); g.restore(); } ring(g, q, -136); }
    else if (q.k === "mirror") { glow(g, 0, -52, 62, "#bcd2ff", off ? 0.2 : 0.55); g.fillStyle = "#6b5638"; g.beginPath(); g.ellipse(0, -52, 29, 47, 0, 0, 7); g.fill(); g.fillStyle = off ? "#4a5478" : "#a9c4f7"; g.beginPath(); g.ellipse(0, -52, 22, 40, 0, 0, 7); g.fill(); if (!off) { g.save(); g.beginPath(); g.ellipse(0, -52, 22, 40, 0, 0, 7); g.clip(); g.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { const y = -96 + ((time * 26 + i * 32) % 96); rect(g, "#eaf2ff", -24, y, 48, 5); } g.restore(); } disk(g, 0, -101, 6, "#ffe08a"); rect(g, "#4a3828", -22, -8, 44, 8); ring(g, q, -122); }
    else if (q.k === "spring") { const f = q.full ?? 1; if (f > 0.05) glow(g, 0, -40, 96, "#8ff0d0", 0.4 * f); rect(g, T.stone, -58, -18, 116, 18); rect(g, T.stone2, -64, -24, 128, 8); g.fillStyle = f > 0.05 ? "#7fe0d0" : "#34506a"; g.fillRect(-52, -24, 104 * Math.max(0.12, f), 5); rect(g, T.stone2, -7, -62, 14, 40); poly(g, T.stone2, -24, -62, 24, -62, 14, -52, -14, -52); disk(g, 0, -78, 11, "#f3e9cc"); disk(g, 5, -81, 10, T.wall2); if (f > 0.05) for (const s of [-1, 1]) { g.strokeStyle = "#aef5e4"; g.lineWidth = 3; g.beginPath(); g.moveTo(s * 8, -62); g.quadraticCurveTo(s * 34, -70 + Math.sin(time * 7) * 2, s * 38, -24); g.stroke(); } }
    else if (q.k === "vent") { rect(g, "#4a4458", -22, -7, 44, 7); for (let i = -1; i <= 1; i++) rect(g, "#1a1626", -15 + (i + 1) * 12, -5, 6, 3); const k = (q.t || 0) % 5.2; if (k > 3.2) { g.globalAlpha = 0.6; for (let i = 0; i < 3; i++) disk(g, Math.sin(time * 5 + i * 2) * 10, -14 - ((time * 40 + i * 14) % 40), 5, "#d9d2e4"); g.globalAlpha = 1; } }
    else if (q.k === "chest") { rect(g, "#7a5a34", -18, -22, 36, 22); g.strokeStyle = "#e8c06a"; g.lineWidth = 3; g.strokeRect(-17, -21, 34, 20); if (q.open) { rect(g, "#4a3620", -18, -34, 36, 8); } else { glow(g, 0, -20, 44, "#ffe08a", 0.4 + 0.12 * Math.sin(time * 3)); g.fillStyle = "#8a6840"; g.beginPath(); g.moveTo(-18, -22); g.quadraticCurveTo(0, -36, 18, -22); g.fill(); g.stroke(); rect(g, "#e8c06a", -4, -20, 8, 8); } }
    else if (q.k === "zip") { const x1 = q.x1 - q.x, y1 = q.h - q.h1; g.strokeStyle = "#a89a78"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, -92); g.quadraticCurveTo(x1 / 2, (y1 - 184) / 2 + 28, x1, y1 - 92); g.stroke(); line(g, "#4a3828", 6, x1, y1 - 98, x1, q.h); const c = q.cd > 0 ? "#8a83a0" : "#ffe08a"; disk(g, 0, -92, 8, "#4a3828"); disk(g, 0, -92, 4.6, c); line(g, c, 4, -9, -78, 9, -78); line(g, c, 2.4, 0, -90, 0, -78); if (!(q.cd > 0)) { const d = Math.sign(x1), a = (time * 1.6) % 1; g.globalAlpha = 1 - a; poly(g, "#ffe08a", d * (22 + a * 20), -98, d * (34 + a * 20), -91, d * (22 + a * 20), -84); g.globalAlpha = 1; } }
  }
  const ring = (g, q, y) => { if (!(q.hold > 0)) return; const k = clamp(q.hold / STAND[q.k], 0, 1); g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 7; g.beginPath(); g.arc(0, y, 13, 0, 7); g.stroke(); g.strokeStyle = "#ffe08a"; g.lineWidth = 5; g.beginPath(); g.arc(0, y, 13, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); };
  function knight(g, sw, c, c2) { /* 守夜石像：sw 0 = 拄着剑，大于 0 = 醒了，剑扛在肩上，抡下来到 1 */
    line(g, c2, 12, -9, 0, -8, -36); line(g, c2, 12, 10, 0, 8, -36); poly(g, c, -20, -32, -22, -76, 22, -76, 20, -32); rect(g, c2, -20, -44, 40, 6); disk(g, 2, -88, 13, c); rect(g, "#1c2233", 2, -92, 14, 5); poly(g, c2, -10, -96, 2, -112, 16, -96);
    g.save(); g.translate(sw ? 16 : 22, sw ? -66 : -68); g.rotate(sw ? -2.2 + 2.9 * sw : 1.5); if (!sw) g.scale(0.63, 0.63); line(g, c, 11, 0, 0, 20, 0); rect(g, "#c9d3e4", 22, -6, 72, 12); poly(g, "#c9d3e4", 94, -6, 108, 0, 94, 6); rect(g, c2, 18, -13, 7, 26); g.restore();
  }
  function drawOver(g, cam, W, time) { /* 画在人前面：石像、大箭、钟声、提示字 */
    const M = me(); if (!M) return; g.save(); g.translate(-cam, 0); g.lineCap = "round";
    if (ally) { const a = ally; g.save(); g.translate(a.x, a.y + (Math.abs(a.vx) > 5 ? -Math.abs(Math.sin(time * 9)) * 4 : 0)); g.scale(a.face, 1); if (a.until - a.t < 3 && Math.sin(time * 20) > 0) g.globalAlpha = 0.55; glow(g, 0, -50, 66, "#bfe0ff", 0.35); knight(g, a.swing > 0 ? Math.max(0.01, 1 - a.swing / 0.42) : 0.01, "#a9b6cf", "#76839c"); g.restore(); }
    for (const b of bolts) { g.save(); g.translate(b.x, b.y); g.scale(b.d, 1); glow(g, 0, 0, 60, "#ffe0b0", 0.6); rect(g, "#d9c9a3", -80, -4, 90, 8); poly(g, "#ffffff", 40, 0, 6, -13, 6, 13); poly(g, "#a33b3b", -92, -11, -66, 0, -92, 11); g.restore(); }
    for (const w of waves) { const k = w.t / 1.3; for (let i = 0; i < 3; i++) { const r = (k * 1300 - i * 90); if (r < 10) continue; g.globalAlpha = (1 - k) * (0.8 - i * 0.2); g.strokeStyle = "#ffe9b0"; g.lineWidth = 6; g.beginPath(); g.ellipse(w.x, w.y, r, r * 0.34, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    const p = P(); for (const q of M.items) { if (!NAME[q.k] || Math.abs(q.x - p.x) > 70 || Math.abs(G() - q.h - p.y) > 60) continue; const s = q.cd > 0 ? (q.awake > 0 ? "" : `${NAME[q.k]} · ${Math.ceil(q.cd)} 秒后再来`) : { shrine: "月祠 · 站住祈福", well: `许愿井 · 站住投 ${A.GEM(12)}◆`, idol: "守夜石像 · 站住唤醒", mirror: "月镜 · 站住传到街的另一头", bell: "大钟 · 敲它", gun: "弩炮 · 打一下就射" }[q.k]; if (!s) continue; const y = G() - q.h - { shrine: 172, well: 138, idol: 152, mirror: 138, bell: 74, gun: 92 }[q.k]; g.font = "bold 13px system-ui,sans-serif"; g.textAlign = "center"; g.lineWidth = 3.5; g.strokeStyle = "rgba(8,6,18,0.85)"; g.strokeText(s, q.x, y); g.fillStyle = q.cd > 0 ? "#b7b0cf" : "#ffe9b0"; g.fillText(s, q.x, y); }
    g.restore();
  }
  function hud() { const L = []; if (buff.atk > 0) L.push(["怒", "月怒", buff.atk, "#ffb36b"]); if (buff.spd > 0) L.push(["步", "月步", buff.spd, "#9fe7ff"]); if (buff.regen > 0) L.push(["愈", "月愈", buff.regen, "#9ff0b0"]); return L; }
  const drop = (st) => { if (st) for (const b of st.lots) { if (b.cv) { b.cv.width = b.cv.height = 0; b.cv = null; } if (b.lit) { b.lit.width = b.lit.height = 0; b.lit = null; } } }; /* 换一夜：旧图的内存马上还回去（手机上要紧） */
  return { begin, pre, post, hit, aim, draw, drawBack, drawOver, hud, drop, lights, lamps, walls, sprite, thing, atk: () => (buff.atk > 0 ? 1.4 : 1), spd: () => (buff.spd > 0 ? 1.3 : 1), quick: () => buff.spd > 0 };
}
