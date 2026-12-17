import { genProps } from "./props.js?v=1797484700";
// 不死长夜的区域皮肤：每局随机一个区域（old = 原来代码画的街区，city = 新分城·长夜，crypt = 旧新分城·大神殿地宫）
// 图是 Gemini 画、抠好绿底放在 art/city/ 里的；图没载完之前退回原来的画法
import { drawCastle } from "./castle-maps.js?v=1797484700";
export const REGIONS = ["old", "city", "crypt", "castle"];
export const REGION_NAME = { city: "新分城", crypt: "大神殿地宫", castle: "城堡地宫" };
const NAMES = ["bg_city", "bg_crypt", "house0", "house1", "house2", "house3", "tower", "barricade", "crate", "jars", "lamp", "flag", "brokenwall", "column", "fence", "tent0", "tent1", "tent2", "t_stone", "t_roof", "t_wood", "c_moss", "c_brick", "c_column", "c_stump", "c_chain", "c_coffin", "c_crack"];
const IMG = {};
let started = false;
export function loadCity() {
  if (started) return; started = true;
  for (const n of NAMES) { const im = new Image(); im.onload = () => (IMG[n] = im); im.src = `art/city/${n}.webp?v=2`; }
}
const ok = (...n) => n.every((k) => k === "t_stone" || IMG[k]); /* 石砖是代码画的，不用等图 */
const pats = {};
function stoneCanvas(size) { // 代码画的石砖（错缝砌的方石块），代替原来 Gemini 那张青石贴图
  const c = document.createElement("canvas"); c.width = c.height = size; const cg = c.getContext("2d"), r = rnd(size * 97 + 5);
  cg.fillStyle = "#161a28"; cg.fillRect(0, 0, size, size); // 灰缝
  const rows = 2, rh = size / rows;
  for (let y = 0; y < rows; y++) {
    const bw = size / 2, off = y % 2 ? bw / 2 : 0;
    for (let x = -bw; x < size + bw; x += bw) {
      const v = Math.floor(r() * 14), bx = x + off + 1, by = y * rh + 1, w = bw - 2, h = rh - 2;
      cg.fillStyle = `rgb(${52 + v},${58 + v},${78 + v})`; cg.fillRect(bx, by, w, h);
      cg.fillStyle = "rgba(255,255,255,0.07)"; cg.fillRect(bx, by, w, 2); // 上沿亮边
      cg.fillStyle = "rgba(0,0,0,0.25)"; cg.fillRect(bx, by + h - 2, w, 2); // 下沿暗边
      if (r() < 0.35) { cg.fillStyle = "rgba(0,0,0,0.3)"; cg.fillRect(bx + w * r(), by + h * 0.3, 2, h * 0.4); } // 裂纹
      if (r() < 0.25) { cg.fillStyle = "rgba(80,120,80,0.35)"; cg.fillRect(bx + w * r() * 0.8, by + h - 4, 6, 3); } // 一点青苔
    }
  }
  return c;
}
const idt = (pt) => { if (pt && pt.setTransform) pt.setTransform(new DOMMatrix()); return pt; }; /* 世界坐标里用的贴图：清掉平台那边设的偏移 */
function pat(g, k, size) { // 贴图平铺：缩成 size 像素一块
  const key = k + size; if (pats[key]) return pats[key];
  if (k === "t_stone") return (pats[key] = g.createPattern(stoneCanvas(size), "repeat"));
  const im = IMG[k]; if (!im) return null;
  const c = document.createElement("canvas"); c.width = size; c.height = Math.round(size * im.height / im.width);
  const cg = c.getContext("2d"); cg.imageSmoothingEnabled = false; cg.drawImage(im, 0, 0, c.width, c.height);
  return (pats[key] = g.createPattern(c, "repeat"));
}
const rnd = (seed) => { let v = seed >>> 0; return () => (v = Math.imul(v, 1664525) + 1013904223 >>> 0) / 4294967296; };

/* 新分城的背景：天空、月亮、远处的城（代码画，慢慢移，视差），近处一排房子（Gemini 画的房子图，固定在地面上不动） */
function cityBackdrop(g, W, ground, cam, world, seed) {
  const sky = g.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, "#0a0d24"); sky.addColorStop(0.6, "#1c2446"); sky.addColorStop(1, "#2a3158");
  g.fillStyle = sky; g.fillRect(0, 0, W, ground);
  const r0 = rnd(seed * 3 + 11); // 星星：几乎不动
  g.fillStyle = "rgba(220,230,255,0.7)";
  for (let i = 0; i < 70; i++) { const x = ((r0() * W * 2 - cam * 0.02) % (W * 2) + W * 2) % (W * 2) - W * 0.5, y = r0() * ground * 0.55, s = r0() < 0.15 ? 2 : 1; g.fillRect(Math.floor(x), Math.floor(y), s, s); }
  // 月亮：挂在天上基本不动
  const mx = W * 0.72 - cam * 0.01, my = ground * 0.2, mr = Math.max(18, ground * 0.06);
  g.save(); g.shadowColor = "rgba(200,215,255,0.8)"; g.shadowBlur = 30; g.fillStyle = "#dfe7ff"; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill(); g.restore();
  g.fillStyle = "#1c2446"; g.beginPath(); g.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, 0, Math.PI * 2); g.fill(); // 月牙
  // 远处的城：两层尖顶剪影，越远移得越慢
  const layer = (k, base, hMin, hMax, col, sd) => {
    const r = rnd(sd), step = 46; g.fillStyle = col;
    const start = Math.floor((cam * k) / step) - 2;
    for (let i = start; i < start + W / step + 4; i++) {
      const rr = rnd(sd * 31 + i * 977); const h = hMin + rr() * (hMax - hMin), w = step * (0.7 + rr() * 0.6), x = i * step - cam * k;
      g.fillRect(Math.floor(x), Math.floor(base - h), Math.ceil(w), Math.ceil(h + 2));
      if (rr() < 0.55) { g.beginPath(); g.moveTo(x - 2, base - h); g.lineTo(x + w / 2, base - h - 18 - rr() * 30); g.lineTo(x + w + 2, base - h); g.fill(); } // 尖顶
      if (rr() < 0.25) { g.fillStyle = "rgba(255,190,110,0.55)"; g.fillRect(Math.floor(x + w * 0.4), Math.floor(base - h * 0.6), 3, 4); g.fillStyle = col; } // 零星的窗光
    }
  };
  layer(0.08, ground * 0.78, ground * 0.12, ground * 0.32, "#252d58", seed + 5);
  // 远处的神殿高塔
  const tx = W * 0.35 - cam * 0.12, th = ground * 0.62;
  g.fillStyle = "#222a52"; g.fillRect(Math.floor(tx), Math.floor(ground * 0.8 - th), 34, th); g.beginPath(); g.moveTo(tx - 4, ground * 0.8 - th); g.lineTo(tx + 17, ground * 0.8 - th - 46); g.lineTo(tx + 38, ground * 0.8 - th); g.fill();
  layer(0.2, ground * 0.9, ground * 0.1, ground * 0.26, "#1d2447", seed + 9);
  // 雾
  const fog = g.createLinearGradient(0, ground * 0.55, 0, ground); fog.addColorStop(0, "rgba(90,110,160,0)"); fog.addColorStop(1, "rgba(90,110,160,0.28)");
  g.fillStyle = fog; g.fillRect(0, ground * 0.55, W, ground * 0.45);
  /* 近处不再画任何像能站的东西（外城墙剪影也去掉了）：背景只有天空和远处慢慢移的城 */
}

/* 背景：天空和远景（新分城是代码画 + 房子图；地宫是图），地面贴图。画了返回 true */
export function drawRegionBG(g, region, W, H, ground, cam, world, seed, surf = ground) { /* surf：地面上的那层（天空、远景按它画）；ground：最深一层的地面 */
  if (region === "castle") { /* 城堡地宫：天空、月亮、远城画到街面那层，下面三层地宫由 drawStructs 画 */
    g.save(); g.fillStyle = "#0b0c16"; g.fillRect(0, -H * 2, W, ground + H * 4);
    cityBackdrop(g, W, surf, cam, world, seed);
    g.translate(-cam, 0); const p = idt(pat(g, "t_stone", 64)); if (p) { g.fillStyle = p; g.fillRect(cam - 64, ground, W + 128, H + 60); }
    g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(cam - 64, ground, W + 128, H + 60);
    g.restore(); return true;
  }
  if (region !== "city" && region !== "crypt") region = "city";
  const bgk = region === "city" ? "bg_city" : "bg_crypt", tile = region === "city" ? "t_stone" : "c_moss";
  if (!ok(bgk, tile)) return false;
  g.save(); g.imageSmoothingEnabled = false;
  g.fillStyle = region === "city" ? "#141832" : "#0b0b12"; g.fillRect(0, -H * 2, W, ground + H * 4);
  if (region === "city") cityBackdrop(g, W, surf, cam, world, seed);
  else {
    const im = IMG[bgk], bh = surf + 40, bw = bh * im.width / im.height, off = -(cam % bw); /* 地宫：图里是近处的柱子，跟着地面一起走 */
    for (let x = off - bw; x < W + bw; x += bw) g.drawImage(im, Math.floor(x), surf + 40 - bh, Math.ceil(bw) + 1, bh);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, W, surf);
  }
  // 中景装饰（跟着地面走，不挡路）
  g.translate(-cam, 0);
  const r = rnd(seed * 7 + (region === "city" ? 1 : 2));
  const deco = region === "city" ? ["lamp", "crate", "jars", "flag", "fence", "tent0", "tent1", "tent2", "column"] : ["c_column", "c_stump", "c_chain", "c_coffin", "c_crack"];
  for (let x = 120; x < world; x += 220 + r() * 260) {
    const k = deco[Math.floor(r() * deco.length)], d = IMG[k]; if (!d) continue;
    const h = Math.min(120, d.height * 0.55), w = h * d.width / d.height;
    if (x - cam < -w || x - cam > W + w) continue;
    g.globalAlpha = 0.85; g.drawImage(d, Math.floor(x - w / 2), Math.floor(ground - h + 4), Math.ceil(w), Math.ceil(h)); g.globalAlpha = 1;
  }
  // 地面
  const p = idt(pat(g, tile, 64)); if (p) { g.fillStyle = p; g.fillRect(cam - 64, ground, W + 128, H + 60); }
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(cam - 64, ground, W + 128, 6);
  g.restore();
  return true;
}

/* 平台：house = 一栋房子（屋顶能站），step = 木栈道 / 石台，wall = 路障。画了返回 true */
export function drawRegionPlat(g, region, pl, x, y, ground, time) {
  const city = region !== "crypt";
  if (pl.draw) { g.save(); pl.draw(g, pl, x, y, ground, time); g.restore(); return true; } /* 遗落王城：门、裂开的墙和地板、箱子、升降台自己画（打开、砸碎以后也要画碎片） */
  if (pl.kind === "rung" || pl.h < -1000) return true; /* 梯子的横档：梯子整个在 drawStructs 里画；塌掉的木板、打开的门不画 */
  const at = (pt) => { if (pt && pt.setTransform) pt.setTransform(new DOMMatrix([1, 0, 0, 1, Math.round(x), Math.round(y)])); return pt; }; /* 贴图跟着平台一起走（以前贴图固定在屏幕上，走动时平台里的花纹像在滑） */
  g.save(); g.imageSmoothingEnabled = false;
  const h = ground - (pl.base || 0) - y; /* 往下挖的关卡：台阶的柱子只落到下一层的地板 */
  if (pl.kind === "street" || pl.kind === "layer") { const t = at(pat(g, city ? "t_stone" : "c_moss", 48)); if (!t) { g.restore(); return false; } g.fillStyle = t; g.fillRect(x, y - 2, pl.w, 20); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x, y + 18, pl.w, 5); }
  else if (pl.kind === "floor" || pl.kind === "roof" || pl.kind === "walk") { // 建筑里的地板 / 屋顶 / 城墙走道：只画一层板子
    const top = at(pat(g, pl.kind === "roof" ? (city ? "t_roof" : "c_moss") : pl.kind === "walk" ? (city ? "t_stone" : "c_moss") : (city ? "t_wood" : "c_moss"), 40));
    if (!top) { g.restore(); return false; }
    g.fillStyle = top; g.fillRect(x, y - 2, pl.w, 14); g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(x, y + 12, pl.w, 4);
  } else if (pl.kind === "house") {
    const k = city ? `house${Math.abs(Math.round(pl.x / 7)) % 4}` : "c_brick";
    if (!IMG[k]) { g.restore(); return false; }
    if (city) { const im = IMG[k], w = pl.w + 24; g.drawImage(im, Math.floor(x - 12), Math.floor(y - 6), Math.ceil(w), Math.ceil(h + 6)); }
    else { const p = at(pat(g, "c_brick", 56)); g.fillStyle = p; g.fillRect(x, y, pl.w, h); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, y, pl.w, h); }
    const top = at(pat(g, city ? "t_roof" : "c_moss", 40)); if (top) { g.fillStyle = top; g.fillRect(x - 4, y - 4, pl.w + 8, 12); }
  } else if (pl.kind === "coffin") { /* 墓穴里的石棺：能站上去 */
    const ch = Math.max(20, h);
    g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(x + 4, y + 8, pl.w, ch - 4);
    g.fillStyle = "#454b62"; g.fillRect(x + 4, y + 8, pl.w - 8, ch - 8);
    g.fillStyle = "#5e6684"; g.fillRect(x, y, pl.w, 10); g.fillStyle = "#737ca0"; g.fillRect(x, y, pl.w, 2);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x + pl.w / 2 - 1, y + 14, 2, ch - 20);
  } else if (pl.kind === "stair") { /* 石台阶：从这一层的地板砌上来 */
    const side = at(pat(g, "t_stone", 48)); if (!side) { g.restore(); return false; }
    g.fillStyle = side; g.fillRect(x, y, pl.w, h); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x, y, pl.w, h);
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x, y, pl.w, 3);
  } else if (pl.kind === "crumble") { /* 会塌的木板：裂开的板子，站上去会抖 */
    const sh = pl.crT > 0 ? Math.sin(time * 60) * 2 : 0, gx = x + sh;
    g.fillStyle = "#6b5236"; g.fillRect(gx, y - 2, pl.w, 12); g.fillStyle = "#86683f"; g.fillRect(gx, y - 2, pl.w, 3);
    g.fillStyle = "rgba(0,0,0,0.55)"; for (let i = 22; i < pl.w; i += 31) g.fillRect(gx + i, y - 2, 2, 12);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(gx + pl.w * 0.3, y + 3, pl.w * 0.25, 2);
  } else if (pl.kind === "swing") { /* 铁链吊着的木板（链子在 drawStructs 里画） */
    g.fillStyle = "#7a5a38"; g.fillRect(x, y - 2, pl.w, 12); g.fillStyle = "#9a7448"; g.fillRect(x, y - 2, pl.w, 3);
    g.fillStyle = "#5b5f74"; g.fillRect(x + 3, y - 4, 6, 6); g.fillRect(x + pl.w - 9, y - 4, 6, 6);
  } else if (pl.kind === "rope") { /* 绳桥 */
    g.strokeStyle = "#8a6a44"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 30); g.quadraticCurveTo(x + pl.w / 2, y - 10, x + pl.w, y - 30); g.stroke();
    g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + pl.w, y + 4); g.stroke();
    g.fillStyle = "#7a5a38"; for (let i = 0; i < pl.w; i += 18) { g.fillRect(x + i, y - 2, 14, 8); g.fillRect(x + i + 6, y - 22 + Math.abs(i - pl.w / 2) / pl.w * 16, 2, 20); }
  } else if (pl.gate) { /* 锁着的铁门：拿到钥匙就开 */
    g.fillStyle = "rgba(10,10,20,0.6)"; g.fillRect(x, y, pl.w, h);
    g.fillStyle = "#7c8196"; for (let i = 2; i < pl.w; i += 8) g.fillRect(x + i, y, 3, h);
    g.fillRect(x - 3, y, pl.w + 6, 5); g.fillRect(x - 3, y + h * 0.5, pl.w + 6, 4);
    g.fillStyle = "#d9b25a"; g.fillRect(x + pl.w / 2 - 6, y + h * 0.5 - 8, 12, 14); g.fillStyle = "#2a1f10"; g.fillRect(x + pl.w / 2 - 1, y + h * 0.5 - 4, 2, 6);
  } else if (pl.kind === "wall" && pl.base) { /* 地宫里的矮墙（石块） */
    const side = at(pat(g, "t_stone", 48)); if (!side) { g.restore(); return false; }
    g.fillStyle = side; g.fillRect(x, y, pl.w, h); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x, y, pl.w, h);
    g.fillStyle = "rgba(255,255,255,0.1)"; g.fillRect(x, y, pl.w, 3);
  } else if (pl.kind === "wall") {
    const k = city ? "barricade" : "c_stump"; const im = IMG[k]; if (!im) { g.restore(); return false; }
    const w = pl.w + 30; g.drawImage(im, Math.floor(x - 15), Math.floor(y - 8), Math.ceil(w), Math.ceil(h + 8));
  } else {
    const top = at(pat(g, city ? "t_wood" : "c_moss", 44)), side = at(pat(g, city ? "t_stone" : "c_brick", 48));
    if (!top || !side) { g.restore(); return false; }
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x + 8, y + 14, pl.w - 16, h - 14);
    g.fillStyle = side; g.fillRect(x + 10, y + 14, 14, h - 14); g.fillRect(x + pl.w - 24, y + 14, 14, h - 14); // 两根支柱
    g.fillStyle = top; g.fillRect(x, y, pl.w, 16);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x, y + 14, pl.w, 3);
  }
  if (pl.prize === "key") { /* 钥匙 */
    g.translate(x + pl.w / 2, y - 24 + Math.sin(time * 3) * 2); g.shadowColor = "#ffd27a"; g.shadowBlur = 12;
    g.strokeStyle = "#ffd27a"; g.lineWidth = 4; g.beginPath(); g.arc(-7, 0, 6, 0, Math.PI * 2); g.moveTo(-1, 0); g.lineTo(13, 0); g.moveTo(9, 0); g.lineTo(9, 6); g.moveTo(13, 0); g.lineTo(13, 6); g.stroke(); g.shadowBlur = 0;
  } else if (pl.prize) { // 平台上的补给（和原来一样）
    const col = pl.prize === "heal" ? "#90ffc1" : "#ffe38f";
    g.translate(x + pl.w / 2, y - 22 + Math.sin(time * 3) * 2); g.shadowColor = col; g.shadowBlur = 10;
    g.save(); g.rotate(Math.PI / 4); g.fillStyle = col; g.fillRect(-9, -9, 18, 18); g.restore(); g.shadowBlur = 0;
    g.fillStyle = "#152337"; g.font = "bold 14px sans-serif"; g.textAlign = "center"; g.fillText(pl.prize === "heal" ? "+" : "ϟ", 0, 5);
  }
  g.restore();
  return true;
}

// ---------- 死亡细胞式的建筑：一栋栋能进去、一层层往上跳的房子、塔、城墙 ----------
// 所有平台都是单向的（从下面能跳上去、站在上面），和原来一样；wall 是挡路的矮墙
// 返回平台数组，数组上挂着 structs（画背景用：房子内部、塔身、城墙）
export function cityRoad(width, ground, seed, boss, deep = 0) { /* deep：往下挖的每层高度（0 = 不往下挖）；往下有地宫上层、墓穴、最深处三层 */
  const r = rnd(seed), out = [], structs = [];
  const maxH = Math.max(170, Math.min(320, ground - 100)), gap = 70;
  const S1 = Math.max(80, Math.min(115, Math.round(maxH * 0.36))); // 街面的高度：下面是地窖 / 地下通道
  // 1) 街面：一段段长石板，中间有洞可以掉进地下；洞边有台阶爬回来
  const streets = []; let x = 0;
  while (x < width) {
    const len = x === 0 ? 420 : 260 + r() * 300, w = Math.min(len, width - x);
    streets.push({ x, w }); out.push({ x, w, h: S1, kind: "street" });
    x += w; if (x >= width - 60) break;
    const hole = 100 + r() * 60; out.push({ x: x + hole / 2 - 30, w: 60, h: Math.round(S1 * 0.5), kind: "step" }); // 地下往上爬的台阶
    x += hole;
  }
  structs.push({ kind: "street", segs: streets, h: S1 });
  // 地下通道里的矮墙（跳得过去），逼你走上面或者跳
  if (!deep) for (let wx = 500; wx < width - 300; wx += 500 + r() * 400) out.push({ x: wx, w: 46, h: 56, kind: "wall" });
  // 2) 街面上的建筑：房子、塔、城墙，起点是街面的高度
  const onStreet = (px, pw) => streets.some((st) => px >= st.x + 10 && px + pw <= st.x + st.w - 10);
  let n = 0; x = 360;
  while (x < width - 420) {
    const t = r(), prize = n % 2 ? "energy" : "heal";
    if (t < 0.45) { // 房子
      const w = 180 + Math.floor(r() * 70); if (!onStreet(x, w)) { x += 60; continue; }
      const L = Math.max(1, Math.min(3, Math.floor((maxH - S1) / gap))), left = r() < 0.5;
      for (let i = 1; i <= L; i++) { const top = i === L, fw = top ? w : Math.floor(w * 0.62), fx = top ? x : ((i % 2 === 1) === left ? x : x + w - fw); out.push({ x: fx, w: fw, h: S1 + gap * i, kind: top ? "roof" : "floor", prize: top && r() < 0.6 ? prize : null }); }
      structs.push({ kind: "house", x, w, base: S1, h: gap * L, img: Math.floor(r() * 4) });
      x += w + 90 + r() * 120;
    } else if (t < 0.7) { // 塔
      const w = 130; if (!onStreet(x, w)) { x += 60; continue; }
      const L = Math.max(1, Math.floor((maxH - S1) / gap));
      for (let i = 1; i <= L; i++) { const top = i === L; out.push({ x: top ? x - 10 : i % 2 ? x : x + w - 84, w: top ? w + 20 : 84, h: S1 + gap * i, kind: top ? "roof" : "floor", prize: top ? prize : null }); }
      structs.push({ kind: "tower", x, w, base: S1, h: gap * L });
      x += w + 100 + r() * 100;
    } else { // 城墙走道：在街面上再高一层，连起两边
      const w = 280 + Math.floor(r() * 160), h = S1 + gap;
      out.push({ x, w, h, kind: "walk", prize: r() < 0.4 ? prize : null });
      structs.push({ kind: "rampart", x, w, base: S1, h: gap });
      x += w + 140 + r() * 80;
    }
    n++;
  }
  // 3) 传送门：在最后一段，随机放在地下、街面或者高处
  const pr = r(), px = width - 150;
  const top = out.filter((pl) => pl.x < px + 40 && pl.x + pl.w > px - 40 && pl.kind !== "wall" && pl.kind !== "step").sort((a, b) => b.h - a.h)[0];
  const ph = pr < 0.34 ? 0 : pr < 0.67 || !top ? S1 : top.h;
  let portal = { x: px, h: ph };
  if (deep) { /* 往下挖：上面这些整体抬高两层，下面加「地宫上层」「墓穴」两层地板（有竖井能掉下去，竖井边有台阶爬上来），最底下是最深处 */
    for (const pl of out) { pl.h += deep * 2; if (pl.kind === "step") pl.base = deep * 2; }
    for (const st of structs) st.base = (st.base || 0) + deep * 2;
    const layer = (h, name) => { const segs = []; let lx = 0;
      while (lx < width) { const len = 300 + r() * 380, w = Math.min(len, width - lx); segs.push({ x: lx, w }); out.push({ x: lx, w, h, kind: "layer" }); lx += w; if (lx >= width - 80) break;
        const hole = 110 + r() * 50; const sx = lx + hole / 2;
        out.push({ x: sx - 34, w: 68, h: h - Math.round(deep * 0.36), kind: "step", base: h - deep }, { x: sx + 30, w: 60, h: h - Math.round(deep * 0.7), kind: "step", base: h - deep }); // 竖井里的台阶：从下一层爬上来
        lx += hole; }
      structs.push({ kind: "layer", segs, h, name }); return segs; };
    const B = layer(deep * 2, "上层"), C = layer(deep, "墓穴");
    for (let i = 0; i < 4; i++) { const sg = C[Math.floor(r() * C.length)]; if (sg && sg.w > 120) out.push({ x: sg.x + 30 + r() * (sg.w - 100), w: 46, h: deep + 26, kind: "step", base: deep, prize: i % 2 ? "energy" : "heal" }); } // 墓穴里多放补给
    structs.push({ kind: "deep", h: deep });
    const rp = r(); portal = rp < 0.45 ? { x: px, h: 0 } : rp < 0.7 ? { x: px, h: deep * 2 + S1 } : { x: px, h: ph + deep * 2 }; // 传送门：将近一半在最深处
  }
  const props = deep ? genProps(out, width, r, deep, portal) : null; /* 木箱、水晶、暗室宝箱、祭坛、钥匙（props.js） */
  out.sort((a, b) => b.h - a.h);
  out.structs = structs; out.portal = portal; out.street = S1; out.props = props; out.needKey = !!(props && props.some((q) => q.kind === "key"));
  return out;
}

/* 建筑的身体（在人后面）：房子画剖开的内部，塔画石头塔身，城墙画墙身和拱门 */
export function drawStructs(g, region, structs, ground0, cam, W) {
  if (!structs) return; let ground = ground0;
  if (region === "castle") return drawCastle(g, structs, ground0, cam, W, idt(pat(g, "t_stone", 56)), performance.now() / 1000); /* 城堡地宫的六关：castle-maps.js */
  const city = region === "city";
  g.save(); g.imageSmoothingEnabled = false; g.translate(-cam, 0);
  for (const s of structs) {
    ground = ground0;
    if (s.kind === "street") { // 地下：街面下面是暗的地窖 / 地下通道，洞口那里能看到街面断开
      ground = ground0 - (s.base || 0);
      g.fillStyle = city ? "rgba(6,8,18,0.72)" : "rgba(0,0,0,0.6)"; g.fillRect(cam - 20, ground - s.h, W + 40, s.h);
      const side = idt(pat(g, city ? "t_stone" : "c_brick", 56));
      for (const sg of s.segs) { if (sg.x + sg.w < cam - 20 || sg.x > cam + W + 20) continue;
        g.fillStyle = side || "#333"; g.globalAlpha = 0.35; g.fillRect(sg.x, ground - s.h, sg.w, s.h); g.globalAlpha = 1;
        g.fillStyle = "rgba(5,5,12,0.75)"; for (let ax = sg.x + 40; ax + 70 < sg.x + sg.w; ax += 150) { const ah = s.h * 0.62; g.fillRect(ax, ground - ah, 70, ah); g.beginPath(); g.arc(ax + 35, ground - ah, 35, Math.PI, 0); g.fill(); } }
      continue;
    }
    if (s.kind === "deep") { /* 最深处：最暗，几根大柱子 */
      g.fillStyle = "rgba(0,0,0,0.85)"; g.fillRect(cam - 20, ground0 - s.h, W + 40, s.h);
      g.fillStyle = "#1c1d28"; for (let px = Math.floor(cam / 260) * 260 + 60; px < cam + W + 60; px += 260) g.fillRect(px, ground0 - s.h, 16, s.h);
      continue;
    }
    if (s.kind === "layer") { /* 地宫上层的地板下面是墓穴：暗一些，摆石棺 */
      if (s.name === "上层") { const d = s.h / 2; g.fillStyle = "rgba(0,0,0,0.72)"; g.fillRect(cam - 20, ground0 - s.h, W + 40, d);
        const cf = IMG.c_coffin; if (cf) for (let px = Math.floor(cam / 330) * 330 + 140; px < cam + W + 100; px += 330) { const ch = 34, cw = ch * cf.width / cf.height; g.globalAlpha = 0.6; g.drawImage(cf, px, ground0 - d - ch, cw, ch); g.globalAlpha = 1; } }
      continue;
    }
    if (s.x + s.w + 40 < cam || s.x - 40 > cam + W) continue;
    ground = ground0 - (s.base || 0); const top = ground - s.h;
    if (s.kind === "house") {
      const im = city ? IMG["house" + s.img] : null;
      if (im) { g.drawImage(im, Math.floor(s.x - 14), Math.floor(top - s.h * 0.28), Math.ceil(s.w + 28), Math.ceil(s.h * 1.28)); }
      else { g.fillStyle = idt(pat(g, city ? "t_wood" : "c_brick", 56)) || "#2a2a3a"; g.fillRect(s.x, top, s.w, s.h); }
      g.fillStyle = "rgba(8,8,20,0.55)"; g.fillRect(s.x + 8, top + 10, s.w - 16, s.h - 10); // 剖开看到的屋里：暗一点
      g.fillStyle = "rgba(255,190,110,0.12)"; for (let i = 1; i * 70 < s.h; i++) g.fillRect(s.x + 8, ground - i * 70 - 46, s.w - 16, 40); // 每层的灯光
    } else if (s.kind === "tower") {
      const im = city ? IMG.tower : null;
      if (im) g.drawImage(im, Math.floor(s.x - 20), Math.floor(top - 70), Math.ceil(s.w + 40), Math.ceil(s.h + 70));
      else { g.fillStyle = idt(pat(g, "c_brick", 56)) || "#2a2a3a"; g.fillRect(s.x, top - 30, s.w, s.h + 30); }
      g.fillStyle = "rgba(8,8,20,0.45)"; g.fillRect(s.x + 6, top, s.w - 12, s.h);
    } else if (s.kind === "rampart") {
      g.fillStyle = idt(pat(g, city ? "t_stone" : "c_brick", 60)) || "#333"; g.fillRect(s.x, top, s.w, s.h);
      g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(s.x, top, s.w, s.h);
      g.fillStyle = "rgba(5,5,15,0.85)"; // 拱门（能看穿过去）
      for (let ax = s.x + 30; ax + 60 < s.x + s.w; ax += 110) { g.fillRect(ax, ground - Math.min(80, s.h - 30), 60, Math.min(80, s.h - 30)); g.beginPath(); g.arc(ax + 30, ground - Math.min(80, s.h - 30), 30, Math.PI, 0); g.fill(); }
      g.fillStyle = city ? "#3b4470" : "#3a3f46"; for (let cx = s.x; cx < s.x + s.w; cx += 28) g.fillRect(cx, top - 14, 16, 14); // 垛口
    }
  }
  g.restore();
}

/* 传送门：一圈转着的光，站进去就去下一夜 */
export function drawPortal(g, portal, ground, cam, time, W) {
  if (!portal) return;
  const x = portal.x - cam, y = ground - portal.h - 52;
  g.save();
  if (x > -80 && x < W + 80) {
    g.translate(x, y); g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(${150 + i * 30},${120 + i * 40},255,${0.55 - i * 0.12})`; g.lineWidth = 5 - i; g.beginPath(); g.ellipse(0, 0, 26 + i * 6, 46 + i * 6, 0, time * (1.5 + i) % (Math.PI * 2), time * (1.5 + i) % (Math.PI * 2) + Math.PI * 1.5); g.stroke(); }
    const gr = g.createRadialGradient(0, 0, 4, 0, 0, 40); gr.addColorStop(0, "rgba(220,200,255,0.9)"); gr.addColorStop(1, "rgba(120,90,255,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 30, 50, 0, 0, Math.PI * 2); g.fill();
  } else { // 屏幕外：边上一个箭头指过去
    const left = x < 0, ax = left ? 22 : W - 22, ay = Math.max(70, Math.min(ground - 20, y));
    g.fillStyle = "rgba(190,160,255,0.9)"; g.beginPath(); g.moveTo(ax + (left ? -12 : 12), ay); g.lineTo(ax + (left ? 8 : -8), ay - 12); g.lineTo(ax + (left ? 8 : -8), ay + 12); g.fill();
    g.font = "bold 12px sans-serif"; g.textAlign = left ? "left" : "right"; g.fillText("传送门", ax + (left ? 12 : -12), ay - 16);
  }
  g.restore();
}

/* ---------- 城堡地宫：照站长画的两张图做的固定地图 ----------
   街面：左边三层的城堡（梯子、错开的楼板）→ 城堡顶层连着城墙走道 → 塔（左右来回往上跳，塔顶有传送门，近路）
   街面有个洞掉进地宫上层（矮墙、木架、补给，台阶爬回去）→ 右边梯子竖井下到墓穴（石棺、补给）→ 竖井口掉进最深处（柱子、蛇的遗骸、传送门）
   d = 一层地宫的高度；街面高 3d（下面依次是地宫上层、墓穴、最深处）。每一跳最多升 64，所有角色单跳都够得着（岩心最低） */
