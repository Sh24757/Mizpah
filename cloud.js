// 藤希脚下的云（2026-12-25 重做）：风势满了踩着它走。竞技场（fighter.js）、不死长夜（game.js）、所有皮肤共用一份（森林之子脚下是花，不画云，只跟着倾斜）。
// 只管样子，不碰判定。以前云是一坨不动的白团，人在上面原地跑步；现在是云托着人滑：起步翘头、刹车压头、落地压扁再弹回来，跑得越快尾巴拖得越长。
// 每帧：const r = ride(mem, {…}) 推进一步（没在踩云是 null）→ 画人之前 mount(画笔, r, 颜色)：画云，再把画笔抬到云上、跟着云倾斜 → 照常画人 → foam(画笔, r, 颜色)：盖住脚尖。
// 人在云上的姿势在 holds.js 的 tengxi.cloud（手绘皮肤在 ensemble.js），也读这里的 r：v 往前多快（-1~1，负的是倒着滑）、air 离地多少、up 往上 1 往下掉 -1、sq 压扁多少。
const TAU = Math.PI * 2, LIFT = 10; /* 云把人抬多高 */
export const KEEP = 85; /* 风势满才上云；上了以后掉到这个数才下云（松手约半秒），不然一松手云就没了，刹车看不到，走走停停还会一闪一闪 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const soft = (k) => k * k * (3 - 2 * k), pop = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; /* pop：冒出来时先大一点再缩回来 */

/* o：on 这会儿踩不踩云，an 时间，vx vy 速度（画面方向），vz 忍斗里往里往外走，face 朝哪，ground 站在地上，top 跑满是多快，big 大招乘风（云大一圈），wide 云多宽（手绘的人步子大） */
export function ride(mem, o) {
  let r = mem.ride; const top = o.top || 300, dt = r ? o.an - r.an : 0;
  if (!r) { if (!o.on) return null; r = mem.ride = { an: o.an, k: 0, vx: o.vx || 0, tilt: 0, tv: 0, sq: 0, sv: 0, air: o.ground ? 0 : 1, up: 0, big: 0, burst: 0, ground: o.ground, fall: 0 }; }
  else if (dt < 0 || dt > 0.25) Object.assign(r, { k: o.on ? 1 : 0, vx: o.vx || 0, tilt: 0, tv: 0, sq: 0, sv: 0, burst: 9, ground: o.ground }); /* 换回合、好一会儿没画：不接着算 */
  r.an = o.an;
  if (o.ground && !r.ground) { r.sv += 5 + 6 * clamp(r.fall / 600, 0, 1); r.burst = 0; } else if (!o.ground && r.ground) r.sv -= 5; /* 落地压扁，起跳拉长 */
  if (o.on && r.k <= 0) r.burst = 0;
  r.on = !!o.on; r.wide = o.wide || 1; r.ground = !!o.ground; r.fall = o.ground ? 0 : o.vy || 0;
  const vz = Math.abs(o.vz || 0), go = !o.on ? 0 : Math.abs(o.vx || 0) < vz ? o.face * vz * 0.8 : o.vx || 0, ex = (h, t) => 1 - Math.exp(-h / t);
  for (let left = dt > 0 && dt <= 0.25 ? Math.min(dt, 0.1) : 0; left > 1e-6;) {
    const h = Math.min(left, 1 / 120); left -= h;
    r.k = clamp(r.k + (o.on ? h / 0.2 : -h / 0.15), 0, 1);
    r.vx += (go - r.vx) * ex(h, 0.13);
    const acc = clamp((go - r.vx) / top, -1.4, 1.4), v = r.vx / top, sky = clamp((o.vy || 0) / 650, -1, 1) * 0.24 * clamp(v, -1, 1);
    r.tv += (((o.ground ? -0.05 * v - 0.27 * acc : sky - 0.08 * acc) - r.tilt) * 270 - 19 * r.tv) * h; r.tilt += r.tv * h; /* 弹簧：会晃过头一点再回来 */
    r.sv += (-420 * r.sq - 15 * r.sv) * h; r.sq = clamp(r.sq + r.sv * h, -0.45, 0.6);
    r.air += ((o.ground ? 0 : 1) - r.air) * ex(h, 0.06); r.up += ((o.ground ? 0 : clamp(-(o.vy || 0) / 420, -1, 1)) - r.up) * ex(h, 0.07);
    r.big += ((o.big ? 1 : 0) - r.big) * ex(h, 0.15); r.burst += h;
  }
  if (r.k <= 0) { if (!o.on) mem.ride = null; return null; }
  r.v = clamp(r.vx / top * o.face, -1.2, 1.2);
  r.lean = r.tilt * o.face * soft(r.k);
  r.lift = LIFT * soft(r.k) + Math.sin(o.an * 3.1) * 1.3 * r.k * (1 - 0.5 * Math.abs(r.v)) - r.sq * 5;
  return r;
}

/* 云身：[x, y, 半径, 晃动的拍子]，y 从云面往下算，右边是前头 */
const BODY = [[22, 4, 7.4, 0], [12, 1.6, 9.6, 1.3], [0, 1, 11, 2.4], [-12, 2, 9.8, 3.7], [-22, 4.6, 7.4, 5.1], [6, 6.4, 9.4, 0.8], [-8, 6.8, 9.6, 4.4]];
const TOE = [[18, 3.6, 4.6, 0.4], [9, 2.4, 5.4, 2], [-1, 3.6, 5.6, 3.1], [-10, 2.6, 5.4, 4.6], [-19, 4, 4.6, 5.8]], UNDER = [[14, 7, 5.4], [4, 7.6, 6], [-6, 7.6, 6], [-15, 7, 5.4]]; /* 盖住脚尖的那几团；UNDER 垫在下面，免得鞋底、裙边从缝里漏出来 */
const shade = (g) => { const G = g.createLinearGradient(0, -8, 0, 15); G.addColorStop(0, "#ffffff"); G.addColorStop(0.55, "#f0faec"); G.addColorStop(1, "#c3e8c4"); return G; };
const blobs = (g, list, more = 0) => { g.beginPath(); for (const [x, y, r] of list) { const R = r + more; if (R > 0.2) { g.moveTo(x + R, y); g.ellipse(x, y, R, R * 0.78, 0, 0, TAU); } } g.fill(); };
/* 祥云的卷儿 */
function curl(g, x, y, r, d) { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = Math.PI * 0.95 + i * 0.36, R = r * (1 - i / 17); g.lineTo(x + Math.cos(a) * R * d, y + Math.sin(a) * R * 0.82); } g.stroke(); }
function leaf(g, x, y, r, s) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.8, s, 0); g.quadraticCurveTo(0, s * 0.8, -s, 0); g.fill(); g.restore(); }
const frac = (v) => v - Math.floor(v);

export function mount(g, r, C, px) { /* px：像素皮肤，画在小画布上，光晕会糊成一片，不要 */
  const t = r.an, k = r.k, V = Math.min(1, Math.abs(r.v)), d = r.v < 0 ? -1 : 1, a0 = g.globalAlpha, show = clamp(k * 1.7, 0, 1), size = Math.max(0.05, pop(k)) * (1 + 0.14 * r.big) * r.wide;
  g.translate(0, -r.lift); g.rotate(r.lean);
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  /* 甩在后头的：风线、散开的小云团、几片叶子 */
  if (V > 0.12) {
    const F = clamp((V - 0.12) * 1.5, 0, 1) * show;
    g.strokeStyle = C.glow; g.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { const u = frac(t * 2.3 + i * 0.37), x = -d * (24 + u * 34), y = 9 - i * 5 + Math.sin(i * 5) * 2; g.globalAlpha = a0 * F * 0.6 * Math.sin(Math.PI * u); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - d * 9, y - 1.5, x - d * (13 + 11 * V), y); g.stroke(); }
    for (let i = 0; i < 5; i++) { const u = frac(t * 1.5 + i * 0.2), s = (4.4 - i % 3 * 0.8) * (1 - u) + 0.5; g.globalAlpha = a0 * F * 0.9 * (1 - u); g.fillStyle = i % 2 ? "#dff3df" : "#f6fcf3"; blobs(g, [[-d * (30 + u * (16 + 34 * V)), 5 + Math.sin(i * 7) * 3 - 5 * u * (i % 2), s]]); }
    g.fillStyle = "#8fd06a";
    for (let i = 0; i < 2 + Math.round(r.big * 2); i++) { const u = frac(t * 1.1 + i * 0.43); g.globalAlpha = a0 * F * Math.sin(Math.PI * u); leaf(g, -d * (22 + u * (22 + 34 * V)), 2 - 14 * Math.sin(u * 2.6 + i) * (0.5 + 0.3 * i % 1), t * 5 + i * 2, 3.4); }
  }
  /* 刚冒出来、落地：往两边扑开一圈小云 */
  if (r.burst < 0.32) { const u = r.burst / 0.32, e = 1 - (1 - u) ** 2; g.globalAlpha = a0 * (1 - u) * 0.9; g.fillStyle = "#eef8ec"; blobs(g, [-1, 1].flatMap((s) => [[22, 24, 9, 4], [25, 14, 6, 3.2], [20, 16, 1, 2.6]].map(([x, go, y, R]) => [s * (x + go * e), y - 3 * e, R * (1 - 0.7 * u)]))); }
  /* 云身，跑起来后面拖出尾巴 */
  g.globalAlpha = a0 * show; g.scale(size * (1 + 0.3 * r.sq), size * (1 - 0.45 * r.sq));
  const puff = ([x, y, R, p]) => [x * (1 - 0.05 * V) - d * V * (x * d < 0 ? 5 : 1), y + Math.sin(t * 2.6 + p) * 0.8, R + Math.sin(t * 3.3 + p * 2) * 0.5], body = BODY.map(puff);
  for (let i = 0; i < 4; i++) body.push([-d * (22 + [1, 1.85, 2.5, 3][i] * (3 + 7.5 * V)), 5 + Math.sin(t * 7 - i * 1.1) * (0.6 + 1.6 * V) * (0.4 + i * 0.3) - i * 0.5, (6.6 - i * 1.35) * (0.5 + 0.5 * V)]);
  g.shadowColor = C.glow; g.shadowBlur = px ? 0 : 10 + 8 * r.big; g.fillStyle = px ? "#6fae80" : "#93cf9d"; blobs(g, body, px ? 2 : 1.5); g.shadowBlur = 0;
  g.fillStyle = shade(g); blobs(g, body);
  g.restore();
}
/* 画完人再盖一层：脚尖陷在云里 */
export function foam(g, r) {
  const t = r.an, size = Math.max(0.05, pop(r.k)) * r.wide;
  g.save(); g.globalAlpha *= clamp(r.k * 1.7, 0, 1); g.scale(size * (1 + 0.3 * r.sq), size * (1 - 0.45 * r.sq));
  const list = TOE.map(([x, y, R, p]) => [x, y + Math.sin(t * 2.9 + p) * 0.7, R]);
  g.fillStyle = "#b6dfba"; blobs(g, list.map(([x, y, R]) => [x, y - 0.9, R])); g.fillStyle = shade(g); blobs(g, UNDER); g.fillStyle = "#fbfefa"; blobs(g, list);
  g.strokeStyle = "#93cf9d"; g.lineWidth = 1.4; g.lineCap = "round"; g.lineJoin = "round"; curl(g, 14, 7, 5.6, 1); curl(g, -13, 7.6, 5, -1);
  g.restore();
}
