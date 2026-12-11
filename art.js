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
export const ANIM = { lenie: {"idle": {"fw": 97, "fh": 301, "n": 6, "ax": 40.0, "by": 293.0, "u": 0.3}, "run": {"fw": 224, "fh": 297, "n": 8, "ax": 150.0, "by": 289.0, "u": 0.3}, "back": {"fw": 148, "fh": 300, "n": 6, "ax": 86.0, "by": 292.0, "u": 0.3}, "jump": {"fw": 191, "fh": 215, "n": 6, "ax": 127.0, "by": 202.0, "u": 0.3}, "flip": {"fw": 316, "fh": 300, "n": 6, "ax": 171.3, "by": 311.5, "u": 0.3}, "flip2": {"fw": 294, "fh": 317, "n": 6, "ax": 153.8, "by": 317.4, "u": 0.3}, "dodge": {"fw": 315, "fh": 222, "n": 6, "ax": 183.0, "by": 219.6, "u": 0.3}, "l1": {"fw": 335, "fh": 284, "n": 6, "ax": 138.8, "by": 281.1, "u": 0.3}, "l2": {"fw": 376, "fh": 365, "n": 6, "ax": 174.0, "by": 362.5, "u": 0.3}, "l3": {"fw": 299, "fh": 371, "n": 8, "ax": 149.9, "by": 368.6, "u": 0.3}, "heavy": {"fw": 498, "fh": 462, "n": 8, "ax": 152.0, "by": 426.0, "u": 0.3}, "dash": {"fw": 338, "fh": 221, "n": 6, "ax": 181.0, "by": 214.0, "u": 0.3}, "air": {"fw": 349, "fh": 288, "n": 6, "ax": 140.0, "by": 271.0, "u": 0.3}, "hover": {"fw": 172, "fh": 463, "n": 4, "ax": 91.0, "by": 398.9, "u": 0.3}, "airwave": {"fw": 295, "fh": 393, "n": 6, "ax": 82.0, "by": 369.8, "u": 0.3}, "plunge": {"fw": 140, "fh": 496, "n": 6, "ax": 64.0, "by": 448.0, "u": 0.3}, "wave": {"fw": 352, "fh": 317, "n": 6, "ax": 117.0, "by": 310.0, "u": 0.3}, "skill": {"fw": 457, "fh": 342, "n": 8, "ax": 221.0, "by": 268.0, "u": 0.3}, "charge": {"fw": 295, "fh": 227, "n": 6, "ax": 162.0, "by": 204.0, "u": 0.3}, "land": {"fw": 291, "fh": 321, "n": 6, "ax": 155.3, "by": 318.2, "u": 0.3}, "slam": {"fw": 256, "fh": 293, "n": 6, "ax": 118.0, "by": 276.0, "u": 0.3}, "hurt": {"fw": 217, "fh": 260, "n": 6, "ax": 108.0, "by": 252.0, "u": 0.3}, "launch": {"fw": 310, "fh": 272, "n": 6, "ax": 164.0, "by": 256.0, "u": 0.3}, "stun": {"fw": 314, "fh": 335, "n": 4, "ax": 210.0, "by": 328.0, "u": 0.3}, "down": {"fw": 280, "fh": 225, "n": 6, "ax": 134.0, "by": 215.0, "u": 0.3}}, selians: {"idle": {"fw": 141, "fh": 348, "n": 6, "ax": 68.0, "by": 339.0, "u": 0.277}, "run": {"fw": 270, "fh": 324, "n": 8, "ax": 137.0, "by": 313.0, "u": 0.277}, "jump": {"fw": 206, "fh": 395, "n": 6, "ax": 113.0, "by": 323.0, "u": 0.277}, "flip": {"fw": 239, "fh": 368, "n": 6, "ax": 116.0, "by": 348.3, "u": 0.277}, "land": {"fw": 247, "fh": 351, "n": 6, "ax": 114.0, "by": 342.0, "u": 0.277}, "dodge": {"fw": 331, "fh": 342, "n": 6, "ax": 224.0, "by": 331.0, "u": 0.277}, "l1": {"fw": 399, "fh": 341, "n": 6, "ax": 156.0, "by": 331.0, "u": 0.277, "k": [3, 4]}, "l2": {"fw": 331, "fh": 403, "n": 6, "ax": 139.0, "by": 393.0, "u": 0.277, "k": [2, 4]}, "l3": {"fw": 318, "fh": 417, "n": 8, "ax": 137.0, "by": 407.0, "u": 0.277, "k": [4, 6]}, "heavy": {"fw": 398, "fh": 380, "n": 8, "ax": 204.0, "by": 368.0, "u": 0.277, "k": [3, 5]}, "air": {"fw": 295, "fh": 356, "n": 6, "ax": 119.0, "by": 333.5, "u": 0.277, "k": [1, 3]}, "plunge": {"fw": 244, "fh": 476, "n": 6, "ax": 105.0, "by": 389.7, "u": 0.277, "pw": 0.1}, "slam": {"fw": 269, "fh": 353, "n": 4, "ax": 110.0, "by": 332.0, "u": 0.277, "f0": 0}, "skill": {"fw": 371, "fh": 542, "n": 8, "ax": 126.0, "by": 526.0, "u": 0.277, "k": [3, 5], "ut": 0.9}, "hurt": {"fw": 284, "fh": 343, "n": 6, "ax": 147.0, "by": 333.0, "u": 0.277}, "stun": {"fw": 149, "fh": 359, "n": 4, "ax": 68.0, "by": 350.0, "u": 0.277}, "down": {"fw": 312, "fh": 363, "n": 6, "ax": 161.0, "by": 349.0, "u": 0.277}, "back": {"fw": 210, "fh": 343, "n": 6, "ax": 116.0, "by": 333.0, "u": 0.277}, "launch": {"fw": 340, "fh": 300, "n": 6, "ax": 151.0, "by": 287.0, "u": 0.277, "lg": 1}, "charge": {"fw": 216, "fh": 331, "n": 6, "ax": 119.0, "by": 321.0, "u": 0.277}} };
const acache = {};
/* 一个角色的所有动作图一次全加载：不然第一次出某个招时图还没下完，会闪一下代码画的小人 */
const pre = {};
export function preloadAnim(id) { if (pre[id] || !ANIM[id]) return; pre[id] = true; for (const a in ANIM[id]) animOf(id, a); }
export function animOf(id, act) {
  const m = ANIM[id] && ANIM[id][act]; if (!m || typeof Image === "undefined") return null;
  const key = id + act; let a = acache[key];
  if (!a) { a = acache[key] = { m, img: new Image(), ok: false }; a.img.onload = () => { a.ok = true; }; a.img.src = `./art/${id}_anim_${m.file || act}.webp?v=7`; }
  return a.ok ? a : null;
}

