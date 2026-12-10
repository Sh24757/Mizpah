// 立绘纸片人：站长用 GPT 生成的分件图（art/角色_部件.webp），按 rig.js 的骨架角度拼起来动。
// p0 = 连到上一节的关节，p1 = 下一节的关节 / 末端（图片像素坐标）；height = 整个人多高（游戏单位）。
// 有立绘的角色不走像素风，免得细节被糊掉。
export const ART = {"lenie": {"parts": {"head": {"w": 112, "h": 124, "p0": [51.5, 114.1], "p1": [51.5, 7.4]}, "torso": {"w": 74, "h": 170, "p0": [34.8, 149.6], "p1": [28.1, 6.8], "sho": [29.6, 34.0], "tail": [13.3, 122.4]}, "tail": {"w": 74, "h": 141, "p0": [53.3, 8.5], "p1": [8.9, 135.4]}, "upper": {"w": 50, "h": 125, "p0": [25.0, 17.5], "p1": [25.0, 107.5]}, "fore": {"w": 50, "h": 126, "p0": [25.0, 15.1], "p1": [33.0, 108.4]}, "upper2": {"w": 48, "h": 124, "p0": [24.0, 17.4], "p1": [24.0, 106.6]}, "fore2": {"w": 41, "h": 130, "p0": [20.5, 15.6], "p1": [23.0, 114.4]}, "thigh": {"w": 48, "h": 135, "p0": [24.0, 10.8], "p1": [22.6, 125.6]}, "thigh2": {"w": 51, "h": 135, "p0": [26.5, 10.8], "p1": [22.9, 125.6]}, "shin": {"w": 71, "h": 189, "p0": [31.9, 9.5], "p1": [24.8, 156.9]}, "shin2": {"w": 70, "h": 186, "p0": [31.5, 9.3], "p1": [24.5, 154.4]}, "sword": {"w": 50, "h": 234, "p0": [24.8, 62.0], "p1": [24.8, 232.0], "g2": [24.8, 35.0]}}, "px": 544.2, "height": 88}, "selians": {"parts": {"head": {"w": 92, "h": 112, "p0": [50.6, 96.3], "p1": [46.0, 4.5]}, "torso": {"w": 104, "h": 186, "p0": [52.0, 160.0], "p1": [46.8, 5.6], "sho": [43.7, 40.9], "tail": [31.2, 14.9]}, "tail": {"w": 105, "h": 176, "p0": [84.0, 12.3], "p1": [10.5, 170.7]}, "upper": {"w": 72, "h": 106, "p0": [36.0, 14.8], "p1": [36.0, 91.2]}, "fore": {"w": 83, "h": 103, "p0": [16.6, 8.2], "p1": [64.7, 88.6]}, "upper2": {"w": 60, "h": 94, "p0": [30.0, 13.2], "p1": [30.0, 80.8]}, "fore2": {"w": 52, "h": 104, "p0": [15.6, 8.3], "p1": [31.2, 91.5]}, "thigh": {"w": 62, "h": 99, "p0": [27.9, 9.9], "p1": [31.0, 91.1]}, "thigh2": {"w": 56, "h": 96, "p0": [28.0, 9.6], "p1": [28.0, 86.4]}, "shin": {"w": 82, "h": 151, "p0": [36.9, 12.1], "p1": [28.7, 123.8]}, "shin2": {"w": 78, "h": 115, "p0": [31.2, 6.9], "p1": [19.5, 92.0]}, "sword": {"w": 248, "h": 56, "p0": [62.0, 28.2], "p1": [246.0, 28.2], "g2": [33.0, 28.2]}}, "px": 466.8, "height": 95}, "lenie3d": {"parts": {"upper": {"w": 65, "h": 137, "p0": [23.5, 19.0], "p1": [30.0, 104.0]}, "fore": {"w": 146, "h": 104, "p0": [12.0, 71.5], "p1": [124.5, 20.0]}, "upper2": {"w": 54, "h": 127, "p0": [24.0, 14.0], "p1": [26.0, 96.5]}, "fore2": {"w": 123, "h": 70, "p0": [15.0, 25.0], "p1": [103.0, 38.5]}, "thigh": {"w": 82, "h": 170, "p0": [45.5, 19.0], "p1": [28.0, 151.5]}, "shin": {"w": 76, "h": 256, "p0": [49.0, 20.5], "p1": [34.0, 210.5]}, "thigh2": {"w": 56, "h": 172, "p0": [44.0, 19.0], "p1": [36.5, 151.5]}, "shin2": {"w": 98, "h": 235, "p0": [39.0, 21.0], "p1": [34.0, 191.0]}, "head": {"w": 164, "h": 182, "p0": [78.0, 172.5], "p1": [90.5, 2.5]}, "torso": {"w": 144, "h": 238, "p0": [67.5, 227.0], "p1": [77.0, 6.0], "sho": [16.5, 63.5], "shoB": [124.0, 46.0], "hipF": [44.0, 221.0], "hipB": [94.0, 221.0], "tail": [67.5, 196.0]}, "sword": {"w": 82, "h": 435, "p0": [41.0, 116.5], "p1": [41.0, 433.5], "g2": [41.0, 51.5]}}, "px": 761.4, "height": 90}};
const cache = {};
// 背面的手脚画暗一点（预先做好一张暗的图，比每帧 filter 快）
function darken(img) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const x = c.getContext("2d"); x.drawImage(img, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(10,8,20,0.32)"; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// 拿某个角色的立绘：全部加载完才返回，没有立绘或还在加载返回 null（照旧用代码画）
export function artOf(id) {
  const m = ART[id]; if (!m || typeof Image === "undefined") return null;
  let a = cache[id];
  if (!a) {
    a = cache[id] = { m, img: {}, left: 0, ok: false };
    for (const k in m.parts) {
      a.left++;
      const im = new Image(); im.decoding = "async";
      im.onload = () => { a.img[k] = /2$/.test(k) ? darken(im) : im; if (k === "fore") a.img.foreDk = darken(im); /* 双手握剑时后面那只拳头 */ if (--a.left === 0) a.ok = true; };
      im.onerror = () => { a.bad = true; };
      im.src = `./art/${id}_${k}.webp?v=2`;
    }
  }
  return a.ok && !a.bad ? a : null;
}

// ---------- 逐帧动画（站长用 GPT 生成的 sprite sheet，一排 n 格）：art/角色id_anim_动作.webp ----------
// fw × fh 一格，ax = 格子里身体中线（对齐用），脚底 = 格子底边；fps = 每秒几帧
export const ANIM = { lenie: {"run": {"fw": 138, "fh": 172, "n": 8, "ax": 100, "fps": 13}} };
const acache = {};
export function animOf(id, act) {
  const m = ANIM[id] && ANIM[id][act]; if (!m || typeof Image === "undefined") return null;
  const key = id + act; let a = acache[key];
  if (!a) { a = acache[key] = { m, img: new Image(), ok: false }; a.img.onload = () => { a.ok = true; }; a.img.src = `./art/${id}_anim_${act}.webp?v=1`; }
  return a.ok ? a : null;
}
