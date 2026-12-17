// 不死长夜·地图里的道具（新分城 / 大神殿地宫的长关卡）
// 木箱（打碎掉补给或源晶）、水晶（打碎掉源晶）、易碎墙（打开后是藏着宝箱的暗室）、宝箱、祭坛（选一个赐福）、钥匙（拿到才能进传送门）、火把（装饰）
// 道具都用代码画，样子照站长给的那套图标：木箱带叉、紫色水晶、金边宝箱、紫色菱形祭坛、钥匙门。

const FLOOR = new Set(["street", "layer", "floor", "walk", "roof"]);

/* 在生成好的平台上摆道具。out：平台数组（会往里加易碎墙）；deep：每层地宫高；portal：传送门 {x,h} */
export function genProps(out, width, r, deep, portal) {
  const props = [];
  const floors = out.filter((pl) => FLOOR.has(pl.kind) && pl.w >= 90);
  floors.push({ x: 0, w: width, h: 0, kind: "ground" });
  const at = (pl, pad = 40) => pl.x + pad + r() * Math.max(1, pl.w - pad * 2);
  const pick = (f) => { const c = floors.filter(f); return c[Math.floor(r() * c.length)]; };
  const clear = (x, h, d = 70) => !props.some((q) => q.h === h && Math.abs(q.x - x) < d) && Math.abs(x - portal.x) > 120 && x > 160;
  const put = (kind, pl, extra) => { for (let i = 0; i < 6; i++) { const x = at(pl); if (clear(x, pl.h)) { const q = { kind, x, h: pl.h, ...extra }; props.push(q); return q; } } return null; };

  // 木箱：到处都有
  for (let i = 0, n = Math.round(width / 330); i < n; i++) { const pl = floors[Math.floor(r() * floors.length)]; put("crate", pl, { hp: 2, max: 2 }); }
  // 水晶：多在下面几层
  for (let i = 0, n = Math.round(width / 700); i < n; i++) { const pl = pick((p) => p.h <= deep * 2 && (p.kind === "layer" || p.kind === "ground")) || floors[0]; put("crystal", pl, { hp: 3, max: 3 }); }
  // 火把：墙上的装饰
  for (let x = 200; x < width - 100; x += 260 + r() * 260) { const pl = floors.filter((p) => x > p.x && x < p.x + p.w)[Math.floor(r() * 3)]; if (pl) props.push({ kind: "torch", x, h: pl.h, deco: true }); }
  // 祭坛：一张图一两座
  for (let i = 0, n = 1 + (r() < 0.4 ? 1 : 0); i < n; i++) { const pl = pick((p) => p.w >= 160); if (pl) put("altar", pl, {}); }

  if (deep) {
    // 暗室：最底层最左边、墓穴最右边，一道易碎墙挡着，里面一个宝箱
    const room = (x0, x1, h, wallX) => {
      const wall = { x: wallX, w: 30, h: h + deep, base: h, kind: "wall", brk: 3 };
      out.push(wall); props.push({ kind: "bwall", x: wallX + 15, h, wall, hp: 3, max: 3 });
      props.push({ kind: "chest", x: (x0 + x1) / 2, h });
    };
    room(0, 230, 0, 230);
    if (out.some((p) => p.kind === "layer" && p.h === deep && p.x + p.w >= width - 2)) room(width - 230, width, deep, width - 260);
    // 钥匙：和传送门放在上下相反的地方，逼着走一圈
    const keyLow = portal.h > deep;
    const kp = pick((p) => (keyLow ? p.h <= deep : p.h > deep * 2) && p.x + p.w > width * 0.3 && p.x < width * 0.8) || pick((p) => p.w >= 90);
    const kx = Math.max(kp.x + 30, Math.min(kp.x + kp.w - 30, width * (0.35 + r() * 0.4)));
    props.push({ kind: "key", x: kx, h: kp.h });
  }
  return props;
}

/* 打到道具：返回这一下打碎了哪些 */
export function hitProps(props, ground, x0, x1, y0, y1, seen) {
  const broke = []; broke.hits = 0;
  if (!props) return broke;
  for (const q of props) {
    if (!q.hp || q.hp <= 0 || (seen && seen.has(q))) continue;
    const half = q.kind === "bwall" ? 18 : 18, top = ground - q.h - (q.kind === "bwall" ? 110 : 74), bot = ground - q.h;
    if (q.x + half > x0 && q.x - half < x1 && bot > y0 && top < y1) {
      if (seen) seen.add(q);
      q.hp--; q.shake = 0.15; broke.hits++;
      if (q.hp <= 0) { broke.push(q); if (q.wall) q.wall.h = -9999; }
    }
  }
  return broke;
}

export function drawProps(g, props, ground, cam, W, time, locked) {
  if (!props) return;
  for (const q of props) {
    if (q.x < cam - 60 || q.x > cam + W + 60 || q.gone) continue;
    const y = ground - q.h, sx = q.shake > 0 ? Math.sin(time * 90) * 2 : 0;
    g.save(); g.translate(Math.round(q.x - cam + sx), Math.round(y)); /* 世界坐标 → 屏幕 */
    if (q.kind === "crate" && q.hp > 0) {
      g.fillStyle = "#6e5640"; g.fillRect(-15, -30, 30, 30);
      g.strokeStyle = "#3e2e20"; g.lineWidth = 3; g.strokeRect(-14, -29, 28, 28);
      g.beginPath(); g.moveTo(-12, -27); g.lineTo(12, -3); g.moveTo(12, -27); g.lineTo(-12, -3); g.stroke();
      if (q.hp < q.max) { g.strokeStyle = "#1c140c"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-4, -30); g.lineTo(2, -18); g.lineTo(-3, -10); g.stroke(); }
    } else if (q.kind === "crystal" && q.hp > 0) {
      const s = 0.7 + 0.3 * q.hp / q.max;
      g.scale(s, s);
      g.shadowColor = "#b08cff"; g.shadowBlur = 10 + Math.sin(time * 3 + q.x) * 4;
      g.fillStyle = "#a78bfa"; g.beginPath(); g.moveTo(-16, 0); g.lineTo(-10, -22); g.lineTo(-4, 0); g.fill();
      g.fillStyle = "#c4b5fd"; g.beginPath(); g.moveTo(-6, 0); g.lineTo(1, -36); g.lineTo(8, 0); g.fill();
      g.fillStyle = "#8b5cf6"; g.beginPath(); g.moveTo(5, 0); g.lineTo(13, -18); g.lineTo(18, 0); g.fill();
      g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -30); g.lineTo(1, -4); g.stroke();
    } else if (q.kind === "bwall" && q.hp > 0) {
      g.strokeStyle = "rgba(20,14,10,0.9)"; g.lineWidth = 2; g.beginPath();
      g.moveTo(-6, -70); g.lineTo(3, -52); g.lineTo(-4, -38); g.lineTo(6, -22); g.lineTo(-2, -6);
      if (q.hp < q.max) { g.moveTo(3, -52); g.lineTo(12, -46); g.moveTo(-4, -38); g.lineTo(-12, -30); }
      g.stroke();
      const tw = (time * 0.7 + q.x * 0.01) % 4; if (tw < 0.35) { g.fillStyle = `rgba(255,236,190,${0.55 * Math.sin(tw / 0.35 * Math.PI)})`; g.fillRect(-2, -46, 3, 3); g.fillRect(1, -30, 2, 2); } // 隐藏门：只有偶尔从裂缝里漏一点光，不再整面发亮
    } else if (q.kind === "chest") {
      const open = q.open; if (!q.small) g.scale(1.25, 1.25); /* 暗室里的大宝箱大一圈、发紫光 */
      if (!q.small && !open) { g.shadowColor = "#b08cff"; g.shadowBlur = 12 + Math.sin(time * 3) * 5; }
      g.fillStyle = "#7a5a34"; g.fillRect(-18, -22, 36, 22);
      g.strokeStyle = "#e8c06a"; g.lineWidth = 3; g.strokeRect(-17, -21, 34, 20);
      if (open) { g.fillStyle = "#4a3620"; g.fillRect(-18, -34, 36, 8); g.fillStyle = "rgba(255,220,120,0.35)"; g.fillRect(-14, -26, 28, 6); }
      else { g.fillStyle = "#8a6840"; g.beginPath(); g.moveTo(-18, -22); g.quadraticCurveTo(0, -36, 18, -22); g.fill(); g.strokeStyle = "#e8c06a"; g.stroke();
        g.fillStyle = "#e8c06a"; g.fillRect(-4, -20, 8, 8); }
      g.shadowBlur = 0;
    } else if (q.kind === "altar") {
      g.fillStyle = "#4b4f66"; g.fillRect(-26, -10, 52, 10); g.fillStyle = "#5d6280"; g.fillRect(-20, -18, 40, 8);
      g.fillStyle = "#c9a45a"; g.fillRect(-16, -32, 4, 14); g.fillRect(12, -32, 4, 14);
      if (!q.used) { const by = -48 + Math.sin(time * 2.4) * 3; g.shadowColor = "#b08cff"; g.shadowBlur = 16; g.fillStyle = "#b39dff";
        g.beginPath(); g.moveTo(0, by - 16); g.lineTo(12, by); g.lineTo(0, by + 16); g.lineTo(-12, by); g.fill(); g.shadowBlur = 0; }
    } else if (q.kind === "key" && !q.taken) {
      const by = -30 + Math.sin(time * 3) * 3; g.translate(0, by);
      g.shadowColor = "#ffd27a"; g.shadowBlur = 14; g.fillStyle = "#f2c35b";
      g.beginPath(); g.arc(0, -8, 7, 0, Math.PI * 2); g.fill(); g.fillRect(-2, -2, 4, 16); g.fillRect(2, 8, 6, 3); g.fillRect(2, 3, 5, 3);
      g.shadowBlur = 0; g.fillStyle = "#3e2e20"; g.beginPath(); g.arc(0, -8, 3, 0, Math.PI * 2); g.fill();
    } else if (q.kind === "torch") {
      g.fillStyle = "#5a4630"; g.fillRect(-2, -64, 4, 22); g.fillStyle = "#3a3a44"; g.fillRect(-5, -46, 10, 3);
      const fl = Math.sin(time * 12 + q.x) * 2;
      g.fillStyle = "rgba(255,180,80,0.05)"; g.beginPath(); g.arc(0, -70, 40, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffb347"; g.beginPath(); g.moveTo(-6, -64); g.quadraticCurveTo(0, -84 - fl, 6, -64); g.fill();
      g.fillStyle = "#fff1a8"; g.beginPath(); g.moveTo(-3, -64); g.quadraticCurveTo(0, -75 - fl, 3, -64); g.fill();
    }
    g.restore();
  }
  if (locked) { /* 传送门上的锁 */
    const { x, h } = locked, y = ground - h - 60;
    if (x > cam - 60 && x < cam + W + 60) {
      g.save(); g.translate(x - cam, y);
      g.fillStyle = "rgba(10,8,20,0.75)"; g.fillRect(-14, -6, 28, 22); g.strokeStyle = "#e8c06a"; g.lineWidth = 3;
      g.beginPath(); g.arc(0, -6, 8, Math.PI, 0); g.stroke(); g.strokeRect(-14, -6, 28, 22);
      g.fillStyle = "#e8c06a"; g.beginPath(); g.arc(0, 3, 3, 0, Math.PI * 2); g.fill(); g.fillRect(-1.5, 3, 3, 7);
      g.restore();
    }
  }
}
