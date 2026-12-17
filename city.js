// 不死长夜的区域皮肤：每局随机一个区域（old = 原来代码画的街区，city = 新分城·长夜，crypt = 旧新分城·大神殿地宫）
// 图是 Gemini 画、抠好绿底放在 art/city/ 里的；图没载完之前退回原来的画法
export const REGIONS = ["old", "city", "crypt"];
export const REGION_NAME = { city: "新分城", crypt: "大神殿地宫" };
const NAMES = ["bg_city", "bg_crypt", "house0", "house1", "house2", "house3", "tower", "barricade", "crate", "jars", "lamp", "flag", "brokenwall", "column", "fence", "tent0", "tent1", "tent2", "t_stone", "t_roof", "t_wood", "c_moss", "c_brick", "c_column", "c_stump", "c_chain", "c_coffin", "c_crack"];
const IMG = {};
let started = false;
export function loadCity() {
  if (started) return; started = true;
  for (const n of NAMES) { const im = new Image(); im.onload = () => (IMG[n] = im); im.src = `art/city/${n}.webp?v=1`; }
}
const ok = (...n) => n.every((k) => IMG[k]);
const pats = {};
function pat(g, k, size) { // 贴图平铺：缩成 size 像素一块
  const key = k + size; if (pats[key]) return pats[key];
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
  // 近处一排房子：用房子图，跟着地面走（固定不动），压暗当背景
  g.save(); g.translate(-cam, 0);
  const r = rnd(seed * 13 + 3);
  for (let x = -100; x < world + 200; ) {
    const k = "house" + Math.floor(r() * 4), im = IMG[k]; const h = ground * (0.3 + r() * 0.08), w = im ? h * im.width / im.height : 120;
    if (im && x + w > cam - 50 && x < cam + W + 50) { g.drawImage(im, Math.floor(x), Math.floor(ground - h), Math.ceil(w), Math.ceil(h)); }
    x += w + 6 + r() * 40;
  }
  g.restore();
  g.fillStyle = "rgba(20,26,60,0.6)"; g.fillRect(0, ground * 0.6, W, ground * 0.4); // 房子压暗，和前面能站的房子分开
}

/* 背景：天空和远景（新分城是代码画 + 房子图；地宫是图），地面贴图。画了返回 true */
export function drawRegionBG(g, region, W, H, ground, cam, world, seed) {
  const bgk = region === "city" ? "bg_city" : "bg_crypt", tile = region === "city" ? "t_stone" : "c_moss";
  if (!ok(bgk, tile)) return false;
  g.save(); g.imageSmoothingEnabled = false;
  g.fillStyle = region === "city" ? "#141832" : "#0b0b12"; g.fillRect(0, 0, W, H);
  if (region === "city") cityBackdrop(g, W, ground, cam, world, seed);
  else {
    const im = IMG[bgk], bh = ground + 40, bw = bh * im.width / im.height, off = -(cam % bw); /* 地宫：图里是近处的柱子，跟着地面一起走 */
    for (let x = off - bw; x < W + bw; x += bw) g.drawImage(im, Math.floor(x), ground + 40 - bh, Math.ceil(bw) + 1, bh);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, W, ground);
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
  const p = pat(g, tile, 64); if (p) { g.fillStyle = p; g.fillRect(cam - 64, ground, W + 128, H - ground + 60); }
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(cam - 64, ground, W + 128, 6);
  g.restore();
  return true;
}

/* 平台：house = 一栋房子（屋顶能站），step = 木栈道 / 石台，wall = 路障。画了返回 true */
export function drawRegionPlat(g, region, pl, x, y, ground, time) {
  const city = region === "city";
  g.save(); g.imageSmoothingEnabled = false;
  const h = ground - y;
  if (pl.kind === "house") {
    const k = city ? `house${Math.abs(Math.round(pl.x / 7)) % 4}` : "c_brick";
    if (!IMG[k]) { g.restore(); return false; }
    if (city) { const im = IMG[k], w = pl.w + 24; g.drawImage(im, Math.floor(x - 12), Math.floor(y - 6), Math.ceil(w), Math.ceil(h + 6)); }
    else { const p = pat(g, "c_brick", 56); g.fillStyle = p; g.fillRect(x, y, pl.w, h); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, y, pl.w, h); }
    const top = pat(g, city ? "t_roof" : "c_moss", 40); if (top) { g.fillStyle = top; g.fillRect(x - 4, y - 4, pl.w + 8, 12); }
  } else if (pl.kind === "wall") {
    const k = city ? "barricade" : "c_stump"; const im = IMG[k]; if (!im) { g.restore(); return false; }
    const w = pl.w + 30; g.drawImage(im, Math.floor(x - 15), Math.floor(y - 8), Math.ceil(w), Math.ceil(h + 8));
  } else {
    const top = pat(g, city ? "t_wood" : "c_moss", 44), side = pat(g, city ? "t_stone" : "c_brick", 48);
    if (!top || !side) { g.restore(); return false; }
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x + 8, y + 14, pl.w - 16, h - 14);
    g.fillStyle = side; g.fillRect(x + 10, y + 14, 14, h - 14); g.fillRect(x + pl.w - 24, y + 14, 14, h - 14); // 两根支柱
    g.fillStyle = top; g.fillRect(x, y, pl.w, 16);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x, y + 14, pl.w, 3);
  }
  if (pl.prize) { // 平台上的补给（和原来一样）
    const col = pl.prize === "heal" ? "#90ffc1" : "#ffe38f";
    g.translate(x + pl.w / 2, y - 22 + Math.sin(time * 3) * 2); g.shadowColor = col; g.shadowBlur = 10;
    g.save(); g.rotate(Math.PI / 4); g.fillStyle = col; g.fillRect(-9, -9, 18, 18); g.restore(); g.shadowBlur = 0;
    g.fillStyle = "#152337"; g.font = "bold 14px sans-serif"; g.textAlign = "center"; g.fillText(pl.prize === "heal" ? "+" : "ϟ", 0, 5);
  }
  g.restore();
  return true;
}
