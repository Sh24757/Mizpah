// 立绘纸片人：站长用 GPT 生成的分件图（art/角色_部件.webp），按 rig.js 的骨架角度拼起来动。
// p0 = 连到上一节的关节，p1 = 下一节的关节 / 末端（图片像素坐标）；height = 整个人多高（游戏单位）。
// 有立绘的角色不走像素风，免得细节被糊掉。
export const ART = {}; /* 立绘和立绘3D（伪3D）站长说先删掉，以后再做：部件图和元数据都删了，drawArt 代码还留在 rig.js，以后加回元数据就能用 */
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
      im.src = `./art/${id}_${k}.webp?v=3`;
    }
  }
  return a.ok && !a.bad ? a : null;
}

// ---------- 逐帧动画（站长用 GPT 生成的 sprite sheet，一排 n 格）：art/角色id_anim_动作.webp ----------
// fw × fh 一格，ax = 格子里身体中线，by = 脚底线（格子里的 y），u = 每个像素多少游戏单位；file = 借用别的动作的图
/* k = 这张图自己的 [出手开始帧, 出手结束帧]（没有就用 rig.js 的 KEY）；f0 = 下砸落地从第几帧播；ut = 大招画面播多久（秒，默认 0.6）；pw = 下砸起手播多久（秒，默认 0.2） ；lg = 被击飞表没有空翻帧（摔地、躺、爬起按落地时间播） */
export const ANIM = { lenie: {"idle": {"fw": 96, "fh": 301, "n": 6, "ax": 39.7, "by": 293.2, "u": 0.3}, "run": {"fw": 195, "fh": 260, "n": 8, "ax": 123.6, "by": 253.7, "u": 0.3}, "back": {"fw": 172, "fh": 272, "n": 6, "ax": 68.1, "by": 265.7, "u": 0.3}, "jump": {"fw": 197, "fh": 230, "n": 6, "ax": 126.2, "by": 218.7, "u": 0.3}, "flip": {"fw": 316, "fh": 300, "n": 6, "ax": 171.3, "by": 311.5, "u": 0.3}, "flip2": {"fw": 294, "fh": 317, "n": 6, "ax": 153.8, "by": 317.4, "u": 0.3}, "dodge": {"fw": 315, "fh": 222, "n": 6, "ax": 183.0, "by": 219.6, "u": 0.3}, "l1": {"fw": 335, "fh": 284, "n": 6, "ax": 138.8, "by": 281.1, "u": 0.3}, "l2": {"fw": 376, "fh": 365, "n": 6, "ax": 174.0, "by": 362.5, "u": 0.3}, "l3": {"fw": 299, "fh": 371, "n": 8, "ax": 149.9, "by": 368.6, "u": 0.3}, "heavy": {"fw": 505, "fh": 469, "n": 8, "ax": 151.8, "by": 431.4, "u": 0.3}, "dash": {"fw": 426, "fh": 237, "n": 6, "ax": 169.2, "by": 230.6, "u": 0.3}, "air": {"fw": 350, "fh": 286, "n": 6, "ax": 135.0, "by": 270.8, "u": 0.3}, "hover": {"fw": 174, "fh": 457, "n": 4, "ax": 91.4, "by": 392.0, "u": 0.3}, "airwave": {"fw": 296, "fh": 391, "n": 6, "ax": 85.4, "by": 376.2, "u": 0.3}, "plunge": {"fw": 136, "fh": 490, "n": 6, "ax": 60.8, "by": 438.9, "u": 0.3}, "wave": {"fw": 354, "fh": 316, "n": 6, "ax": 113.0, "by": 308.7, "u": 0.3}, "skill": {"fw": 440, "fh": 352, "n": 8, "ax": 212.6, "by": 278.2, "u": 0.3}, "charge": {"fw": 273, "fh": 229, "n": 6, "ax": 140.3, "by": 203.4, "u": 0.3}, "land": {"fw": 291, "fh": 321, "n": 6, "ax": 155.3, "by": 318.2, "u": 0.3}, "slam": {"fw": 258, "fh": 313, "n": 6, "ax": 117.9, "by": 294.8, "u": 0.3}, "hurt": {"fw": 225, "fh": 261, "n": 6, "ax": 115.5, "by": 252.9, "u": 0.3}, "launch": {"fw": 291, "fh": 304, "n": 6, "ax": 156.7, "by": 247.7, "u": 0.3}, "stun": {"fw": 188, "fh": 344, "n": 4, "ax": 82.9, "by": 337.5, "u": 0.3}, "down": {"fw": 285, "fh": 248, "n": 6, "ax": 126.7, "by": 237.0, "u": 0.3}}, selians: {"idle": {"fw": 134, "fh": 331, "n": 6, "ax": 64.0, "by": 323.0, "u": 0.3}, "run": {"fw": 251, "fh": 285, "n": 8, "ax": 139.0, "by": 276.0, "u": 0.3}, "jump": {"fw": 208, "fh": 390, "n": 6, "ax": 113.0, "by": 316.0, "u": 0.3}, "flip": {"fw": 243, "fh": 354, "n": 6, "ax": 118.0, "by": 327.0, "u": 0.3}, "land": {"fw": 263, "fh": 391, "n": 6, "ax": 136.0, "by": 382.0, "u": 0.3}, "dodge": {"fw": 329, "fh": 328, "n": 6, "ax": 223.0, "by": 318.0, "u": 0.3}, "l1": {"fw": 388, "fh": 327, "n": 6, "ax": 152.0, "by": 319.0, "u": 0.3, "k": [3, 4]}, "l2": {"fw": 290, "fh": 401, "n": 6, "ax": 96.0, "by": 392.0, "u": 0.3, "k": [2, 4]}, "l3": {"fw": 318, "fh": 414, "n": 8, "ax": 137.0, "by": 406.0, "u": 0.3, "k": [4, 6]}, "heavy": {"fw": 478, "fh": 379, "n": 8, "ax": 224.0, "by": 368.0, "u": 0.3, "k": [3, 5]}, "air": {"fw": 295, "fh": 352, "n": 6, "ax": 118.0, "by": 331.0, "u": 0.3, "k": [1, 3]}, "plunge": {"fw": 243, "fh": 476, "n": 6, "ax": 102.0, "by": 380.0, "u": 0.3, "pw": 0.1}, "slam": {"fw": 268, "fh": 338, "n": 4, "ax": 108.0, "by": 318.0, "u": 0.3, "f0": 0}, "skill": {"fw": 374, "fh": 540, "n": 8, "ax": 129.0, "by": 525.0, "u": 0.3, "k": [3, 5], "ut": 0.9}, "hurt": {"fw": 294, "fh": 328, "n": 6, "ax": 155.0, "by": 319.0, "u": 0.3}, "stun": {"fw": 149, "fh": 360, "n": 4, "ax": 69.0, "by": 352.0, "u": 0.3}, "down": {"fw": 297, "fh": 332, "n": 6, "ax": 151.0, "by": 320.0, "u": 0.3}, "back": {"fw": 285, "fh": 268, "n": 6, "ax": 119.0, "by": 260.0, "u": 0.3}, "launch": {"fw": 344, "fh": 297, "n": 6, "ax": 154.0, "by": 285.0, "u": 0.3, "lg": 1}, "charge": {"fw": 218, "fh": 335, "n": 6, "ax": 117.0, "by": 326.0, "u": 0.3}} };
const acache = {};
/* 一个角色的所有动作图一次全加载：不然第一次出某个招时图还没下完，会闪一下代码画的小人 */
const pre = {};
export function preloadAnim(id) { if (pre[id] || !ANIM[id]) return; pre[id] = true; for (const a in ANIM[id]) animOf(id, a); }
export function animOf(id, act) {
  const m = ANIM[id] && ANIM[id][act]; if (!m || typeof Image === "undefined") return null;
  const key = id + act; let a = acache[key];
  if (!a) { a = acache[key] = { m, img: new Image(), ok: false }; a.img.onload = () => { a.ok = true; }; a.img.src = `./art/${id}_anim_${m.file || act}.webp?v=4`; }
  return a.ok ? a : null;
}

