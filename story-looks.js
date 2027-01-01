/* 剧情里的人长什么样（2026-12-26）。画法和 rig-looks.js 一样：骨架、动作是公用的，每个人的衣服、头发、手里的东西各画各的。
   坐标：脚底 0，胯 -26，肩 -51，头心 (2,-67) 半径 11，朝右。
   story-data.js 的 CAST 里写 fig: "st-xxx" 就用这里的样子；写 fig: "gaoerde" 这种，就用角色本来的样子。
   head 画脸和头发，torso / over 画上身，skirt 画下摆，back 画背后的披风，hold 画手里拿的东西（fh 前手、bh 后手的位置）。 */
import { addLooks, lookById, tone, fill, line, dot, seg, shaded, cloth, strand, cape, skirt, face, cap, eye, patches, simonFace, girlFace, RAGS, SHADE } from "./rig-looks.js?v=1798839838";
import { ximengHair, ear as roundEar, xiancaiHair, hoodBack, hoodFront, HOOD, ribbonBow, blush, wisps, crown, shade, longEar } from "./hair.js?v=1798839838";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 零件 ---------- */
/* 百衲衣：披在肩上的那一片，和背后垂下来的那一片。小孩穿着太大，拖到小腿 */
function shawl(g, A) {
  const d = "M-14 -43Q-15 -58.6 -2 -59L9 -59Q16 -57.4 15 -45L8 -40.4L1.4 -44.6L-5.6 -38.6Z";
  fill(g, RAGS[3], d); g.save(); g.clip(new Path2D(d)); patches(g, -16, -60, 33, 23, 7.8, false); g.fillStyle = SHADE; g.fillRect(-16, -60, 9, 24); g.restore();
  line(g, "#f3e7c9", 1.3, "M-14 -43L-5.6 -38.6L1.4 -44.6L8 -40.4L15 -45");
}
/* 用碎布拼满一块形状 */
function rags(g, d, x, y, w, h, veil) { g.save(); g.clip(new Path2D(d)); patches(g, x, y, w, h, 8.2, false); if (veil) { g.fillStyle = veil; g.fillRect(x, y, w, h); } g.restore(); }
/* 披着的长发：垂到腰，几绺叠着，发尾分开；脑后系着的发带尾巴跟着飘 */
function longHair(g, A, col, rib) {
  const p = A.H(-7.6, -72), a = A.P.hairA - 0.44, dk = shade(col, "#120c1e", 0.3), o = { wave: 0.1, curl: 0.12 };
  strand(g, A, dk, p, a + 0.26, 42, 11, 2, { ...o, ph: 0.9 }); strand(g, A, dk, p, a - 0.06, 49, 12, 3, { ...o, ph: 0.4 }); strand(g, A, col, p, a + 0.16, 47, 12, 3, o); strand(g, A, col, p, a + 0.02, 44, 12, 2, { ...o, ph: 0.2 }); strand(g, A, shade(col, "#a58ad0", 0.34), p, a + 0.2, 34, 3.4, 0.8, o);
  if (rib) { const q = A.H(-11, -76); strand(g, A, shade(rib, "#8a2f12", 0.3), q, a - 0.2, 17, 3, 2.6, { wave: 0.3, ph: 1.6 }); strand(g, A, rib, q, a + 0.3, 20, 3.2, 2.8, { wave: 0.3, ph: 0.4 }); }
}
/* 坐在地上抱着膝盖：长裙、长袍盖住膝盖，铺到地上，后面也盖住（两条腿各画各的下摆，这个姿势会缺一块）。wave：下摆是波浪边还是平边 */
const satDown = (A) => A.P.y > 14 && A.P.fl1 < 0 && !A.P.rot;
function satGown(g, A, col, hem, wave = true) {
  const y = 0.4 - A.P.y, [ax, ay] = A.T(-8.4, -33), [bx, by] = A.T(9.6, -33), k = [A.hf[0] + Math.cos(A.P.fl1) * 13, A.hf[1] + Math.sin(A.P.fl1) * 13];
  const shape = (c, d, up) => { const l = ax - 5 - d, r = k[0] + 4.4 + d, b = y - up; g.fillStyle = c; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(ax - 1.6, b - 8, l, b); const n = 6; for (let i = 0; i < n; i++) { const p = l + (r - l) * i / n, q = l + (r - l) * (i + 1) / n; g.quadraticCurveTo((p + q) / 2, b + (wave ? (up ? 2 : 1) : 0), q, b); } g.quadraticCurveTo(k[0] + 5 + d * 0.4, k[1] + 5, k[0] + 2.6, k[1] - 2.4); g.quadraticCurveTo(k[0] - 1.4, k[1] - 5, bx, by); g.closePath(); g.fill(); };
  shape(hem, 1.6, 0); shape(col, 0, 2.6);
  g.fillStyle = SHADE; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(ax - 1.6, y - 10, ax - 5, y - 2.6); g.lineTo(ax + 7, y - 2.2); g.quadraticCurveTo(ax + 5.4, y - 10, ax + 6.4, ay); g.closePath(); g.fill();
  g.strokeStyle = SHADE; g.lineWidth = 1.5; for (const [x0, y0, cx, x1] of [[k[0] - 4, k[1] + 1, k[0] - 5, k[0] - 7.6], [k[0] + 0.6, k[1] + 1.6, k[0] + 1.2, k[0] - 0.6], [bx - 4, by + 4, bx - 5.6, bx - 8]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, (y0 + y) / 2, x1, y - 3.4); g.stroke(); }
}
const ragCape = (g, A, len = 38, w = 22) => cape(g, A, RAGS[0], len, w, { hem: "rag", n: 5, rag: true, folds: null, x0: -11, x1: 5, floor: true });
/* 百衲衣穿在身上（袍子那一片下摆） */
function ragSkirt(g, A, len, out = 3) {
  const S = skirt(g, A, RAGS[0], { len, out, hem: "rag", n: 5, shade: false }), c = [[1, 5], [3, 2], [4, 1], [7, 6]];
  const q = (t0, t1, k0, k1, col) => { g.fillStyle = col; g.beginPath(); [[t0, k0], [t1, k0], [t1, k1], [t0, k1]].forEach(([t, k], i) => { const p = S.at(t, k); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); };
  for (let i = 0; i < 4; i++) { q(i / 4, (i + 1) / 4, 0, 0.5, RAGS[c[i][0]]); q(i / 4, (i + 1) / 4, 0.5, 0.92, RAGS[c[i][1]]); } q(0, 0.3, 0, 0.92, SHADE);
  g.setLineDash([2, 2]); for (const t of [0.25, 0.5, 0.75]) S.fold(t, "#f0e4c8", 0.9, 0, 0.92); g.setLineDash([]);
}
function ragTorso(g) {
  const d = "M-10.6 -28L-9 -56L10 -56L11.8 -28Z"; g.save(); g.clip(new Path2D(d));
  [[6, 2, 3], [4, 0, 5], [1, 7, 6]].forEach((r, y) => r.forEach((c, x) => { g.fillStyle = RAGS[c]; g.fillRect(-13 + x * 8.4 - (y % 2) * 2.6, -57 + y * 10, 11.4, 10.4); }));
  g.fillStyle = SHADE; g.fillRect(-14, -60, 9, 36); g.setLineDash([2, 2]); line(g, "#f0e4c8", 0.9, "M-14 -47h28M-14 -37h28M-4.6 -57v10M3.8 -57v10M-7.2 -47v10M1.2 -47v10"); g.setLineDash([]); g.restore();
}
/* 头发 */
const crop = (g, C) => { cap(g, C); fill(g, C.hair, "M-11.6 -71L-12 -60L-7 -64L-4.6 -71ZM3 -81L14.4 -74.6L9.6 -73.6L4.4 -71L1.6 -75Z"); };
const beard = (g, col, n = 1) => { fill(g, col, `M-7 -64L-4.4 -61.6L3 -60.4L13.4 -63.4L11.4 -54L${5 + n * 0.6} ${-50 + n * 7}L-2.6 -54Z`); line(g, tone(col, 0.25), 1.1, `M8.6 -60L${6.4 + n * 0.5} ${-54 + n * 5}M3 -59.6L${3.6 + n * 0.4} ${-55 + n * 4}`); };
const stubble = (g) => { g.fillStyle = "rgba(52,40,32,0.26)"; g.beginPath(); g.ellipse(6.4, -59.8, 6, 3.6, -0.15, 0, 7); g.fill(); };
const wrinkle = (g) => line(g, "rgba(96,62,44,0.55)", 0.9, "M11.4 -64.4L13 -63.4M10.8 -70.4L12.8 -70.8");
const ear = (g, C) => { fill(g, C.skin, "M-3 -69L-15.4 -75.4L-5 -61.6Z"); line(g, tone(C.skin, -0.2), 1.1, "M-5 -67L-11.4 -71.6"); };
/* 头巾、束额 */
const band = (g, col) => { line(g, col, 3, "M-11 -73.6Q2 -78.6 13.2 -73"); fill(g, col, "M-10 -75.4L-17 -72L-15.6 -67.6L-10.4 -71Z"); };
/* 头盔：布面铁盔，红缨 */
const helm = (g, metal, plume) => {
  fill(g, plume, "M-3 -84Q-15 -92 -19 -79Q-13 -83 -6 -80Z");
  fill(g, metal, "M-12 -68Q-13.4 -84.6 2 -85Q15.6 -84.4 15.4 -72L10.6 -73.4L-4 -73.4L-5.4 -61.4L-11 -60Z"); line(g, tone(metal, 0.35), 1.6, "M-7 -78Q0 -83 8 -80.4"); line(g, tone(metal, -0.35), 1.4, "M-11.6 -70.6L-4.4 -73.4L15 -72.4"); fill(g, metal, "M10.6 -73.4L13.4 -73L13 -66.4L11.2 -66.6Z");
};
/* 手里竖着拿的长枪 */
const spear = (g, p, wood = "#7a5a3a", tip = "#d8dde6", up = 50) => { seg(g, wood, 2.8, [p[0], Math.min(-1, p[1] + 34)], [p[0], p[1] - up]); g.fillStyle = tip; g.beginPath(); g.moveTo(p[0], p[1] - up - 14); g.lineTo(p[0] + 3.6, p[1] - up - 2); g.lineTo(p[0], p[1] - up + 3); g.lineTo(p[0] - 3.6, p[1] - up - 2); g.closePath(); g.fill(); };

/* 工地上的人：粗布短衣、卷着袖子、腰上一圈布带 */
function worker({ wide = 0, vest, head, strap }) {
  return {
    leg: ["#4a4036", 6 + wide * 0.5, "#3a2e24", "#5c4a38"], arm: (C) => ({ col: C.cloak, w: 6 + wide * 0.6, fore: C.skin, cuff: tone(C.cloak, 0.2) }),
    back() {}, skirt: (g, C, A) => skirt(g, A, C.cloak, { len: 9, out: 2 + wide * 0.4, x0: -10.5 - wide, x1: 11.5 + wide, hem: "rag", n: 4 }),
    torso(g, C) { const w = wide; shaded(g, C.cloak, `M${-11 - w} -27L${-9.6 - w} -56L${10.6 + w} -56L${12 + w} -27Z`); if (vest) { fill(g, vest, `M${-10 - w} -56L${-2} -56L${-3.6} -30L${-11 - w} -30ZM5 -56L${10.6 + w} -56L${11.6 + w} -30L7.4 -30Z`); }
      fill(g, C.skin, "M-1.4 -56L6.4 -56L2.8 -48Z"); line(g, "#8a7350", 3.4, `M${-11 - w} -32L${12 + w} -32`); line(g, "#8a7350", 1.8, "M4 -31L3 -23M6 -31L7.4 -24"); if (strap) line(g, strap, 2.6, `M${9 + w} -53L${-9 - w} -35`); },
    head(g, C, A) { face(g, C); head(g, C, A); }, over() {},
  };
}
/* 兵：胸甲、短战袍、头盔，手里一杆长枪 */
function soldier({ tabard, trim, metal, plume, scarf }) {
  return {
    leg: ["#33303c", 6.4, "#241f28", metal], arm: (C) => ({ col: C.cloak, w: 6.4, cuff: metal }),
    back: (g, C, A) => scarf ? strand(g, A, scarf, A.T(-6, -54), A.P.cloak + 0.3, 30, 7, 5, { wave: 0.2 }) : cape(g, A, C.cloakDark, 24, 17),
    skirt(g, C, A) { const S = skirt(g, A, tabard, { len: 13, out: 2.6, trim: [trim, 2] }); S.fold(0.5, tone(tabard, -0.3), 1.3, 0.1, 0.95); },
    torso(g, C) { shaded(g, C.cloak, "M-11.4 -27L-10 -56L11 -56L12.4 -27Z"); shaded(g, metal, "M-10.4 -56.6L11.4 -56.6L11.4 -42L1.6 -36L-10 -42Z"); line(g, tone(metal, 0.4), 1.4, "M5 -54L9 -54L9 -45"); fill(g, trim, "M-11.4 -35h23.6v4h-23.6z"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 1.9, brow: "#2a2018", tilt: -0.5 }); if (scarf) { fill(g, scarf, "M-11.6 -70Q-13 -84.4 1.6 -85Q15.4 -84.4 15 -73.4L4 -76L-4 -72L-5.6 -60L-11.6 -57Z"); fill(g, tone(scarf, -0.18), "M-4 -63.4L14 -63.6L11.4 -55L3 -52.6L-4 -56Z"); line(g, tone(scarf, 0.3), 1.3, "M-9 -76Q0 -82 12 -77"); } else helm(g, metal, plume); },
    over(g) { fill(g, tone(metal, 0.12), "M-12.6 -47.4Q-13.4 -58.6 -4 -57.8Q-3 -52 -5.4 -47Z"); }, cap(g) { fill(g, tone(metal, 0.2), "M-7 2.6Q-8 -6.6 0 -7.2Q7.6 -6.6 7 2.6Q0 5 -7 2.6Z"); line(g, tone(metal, -0.35), 1.2, "M-7 -1Q0 1.6 7 -1"); },
    hold(g, C, A, fh) { if (A.s.char.prop !== "none") spear(g, fh); },
  };
}

const ximeng = lookById("ximeng"), pulis = lookById("pulis"), kairi = lookById("kairi"), xiling = lookById("xiling"), gaoerde = lookById("gaoerde");
/* 费尔的样子（下面拄手杖、提灯两种都用它） */
const FEIER = {
    leg: ["#2a3040", 5.4, "#1c202c", "#5a6a8a"], arm: (C) => ({ col: C.cloak, w: 6, cuff: "#c8b98a" }),
    back(g, C, A) { cape(g, A, C.cloakDark, 42, 22, { trim: ["#c8b98a", 2] }); strand(g, A, C.hair, A.H(-10, -68), A.P.hairA - 0.3, 22, 6.5, 3, { wave: 0.12 }); },
    skirt: (g, C, A) => skirt(g, A, C.cloak, { len: 21, out: 2.4, trim: ["#c8b98a", 2], folds: [0.42, 0.7] }),
    torso(g, C) { shaded(g, C.cloak, "M-10.4 -27L-9 -56L10 -56L11.4 -27Z"); fill(g, "#e6dfcc", "M-0.6 -56L6.6 -56L3.4 -46Z"); line(g, "#c8b98a", 1.4, "M3.4 -46L3.4 -34"); fill(g, C.cloakDark, "M-10.8 -35.4h22.6v4.2h-22.6z"); dot(g, "#c8b98a", 3.4, -33.4, 2.2); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 1.7, brow: C.hair, tilt: 0.5, by: -71.2, mouth: "M9 -60.8L12 -60.6" }); wrinkle(g); cap(g, C); fill(g, C.hair, "M-11.6 -72L-12 -62L-6.6 -65L-4 -71.6ZM3 -81L14 -75L12 -72L5 -74.6Z"); ear(g, C); },
    over(g, C) { fill(g, tone(C.cloak, 0.14), "M-12 -46Q-12.6 -58.6 1 -58.4Q13.4 -58 13.4 -46L6 -43L-4 -43Z"); line(g, "#c8b98a", 1.4, "M-12 -46L-4 -43L6 -43L13.4 -46"); }, under: true,
    hold(g, C, A, fh) { if (A.s.char.prop === "none") return; seg(g, "#4a3424", 2.8, [fh[0] + 1, fh[1] - 5], [fh[0] + 1, -1]); dot(g, "#c8a24c", fh[0] + 1, fh[1] - 6, 3); },
  };
/* 西蒙一辈子的头：头发的轮廓在 hair.js（kid 小时候 / teen 牢里 / king 当王 / old 晚年），脸和游戏里是同一张。
   eye 眼睛画多大，tail 后脑勺那一绺 [多长, 多宽]，tie 扎头发的绳子，beard 胡子（0 短，1 长），lines 皱纹几道 */
const simonHead = (kind, { eye: big, tail = [12, 6], tie, beard: hairy, lines = 0, red } = {}) => (g, C, A) => {
  strand(g, A, shade(C.hair, "#120c1e", 0.28), tie ? [-13, -70] : [-9, -66], tie ? A.hair + 0.3 : A.hair, tail[0], tail[1], 1.6, { wave: 0.18 }); if (tie) line(g, tie, 2.8, "M-15.4 -72.4L-17.4 -67.6");
  ximengHair(g, C.hair, kind, "back"); face(g, C); roundEar(g, C.skin); if (red) blush(g, 5.2, -61.4, 0.26); simonFace(g, A, C, big);
  if (lines) wisps(g, "rgba(96,62,44,0.55)", 0.7, lines > 1 ? "M5.6 -65.6Q4.6 -65.2 3.8 -64M5.6 -67Q4.4 -67.2 3.4 -66.6M7 -63.2Q8.6 -62.4 10.2 -62.9M10.4 -74Q11.8 -74.4 13 -73.8" : "M5.6 -65.6Q4.7 -65.3 4 -64.4M7.2 -63.3Q8.6 -62.7 10 -63.1"); if (hairy != null) simonBeard(g, C.hair, hairy);
  ximengHair(g, C.hair, kind, "front"); if (A.s.char.crown) crown(g);
};
/* 胡子：贴着下巴长，上唇那一撇连到嘴角，嘴露在外面。long 1 = 晚年垂到胸口，垂下来那一截（beardTail）画在披肩外面 */
const BEARD = ["M-5 -65.4Q-4.8 -58.4 -0.6 -54.8Q3.2 -51.2 7.8 -50.4Q11.4 -52.6 12.8 -57.4L12.6 -59.6Q10.8 -58.4 9 -59Q6.8 -59.6 5 -60.2Q1.6 -60.4 -1 -62.4Q-3 -63.4 -5 -65.4Z", "M-5.4 -66Q-6.6 -57 -3 -51L10.4 -48.6Q13.4 -53 13 -59.4Q11 -58.2 9 -58.8Q6.8 -59.4 5 -60Q1.6 -60.2 -1 -62.4Q-3.2 -63.6 -5.4 -66Z"];
const LIP = "M13.4 -62.4Q10.6 -63.8 8 -61.9Q5.8 -60.2 3.6 -59.4Q6.4 -57.6 8.6 -59.6Q10.2 -61.4 13.4 -62.4Z";
function simonBeard(g, col, long) {
  fill(g, col, BEARD[long]); wisps(g, shade(col, "#120c1e", 0.26), 0.9, long ? "M-3.4 -61.6Q-2.6 -56 -0.4 -51.4" : "M-2 -61Q0 -57 2.6 -54.8"); fill(g, shade(col, "#120c1e", 0.12), LIP);
}
/* 下巴以下那一截 */
const chin = (long) => (g, C) => {
  const c = C.hair, dk = shade(c, "#120c1e", 0.26), lt = shade(c, "#ffffff", 0.32);
  fill(g, c, long ? "M-3.6 -60.6Q-4.6 -54 -3 -50Q-2.6 -47 -0.4 -45Q-0.2 -41.4 3.6 -36.6Q5.2 -39.6 7 -40.8Q8 -44.4 10.2 -46.2Q13.4 -51 13 -59.4Q11 -58.2 9 -58.8Q6.8 -59.4 5 -60Q1.6 -60.2 -1 -62.4Z" : "M-2.6 -60Q-1.4 -56.4 0.6 -54.2Q3.6 -51.2 7.8 -50.4Q11.4 -52.6 12.8 -57.4L12.6 -59.6Q10.8 -58.4 9 -59Q6.8 -59.6 5 -60.2Q1.6 -60.4 -1 -62.4Z");
  wisps(g, dk, 0.9, long ? "M0 -57Q0 -48.6 2.6 -42M4 -57.4Q4.6 -48 4.4 -40.6M8.8 -57Q9.6 -50 7.2 -43.6" : "M3 -58.6Q3.8 -55.6 5.8 -53M8.8 -57.4Q9.6 -55 9.4 -52.8"); wisps(g, lt, 0.8, long ? "M2 -58Q2 -49 3.4 -41.6M6.4 -57.4Q7 -50 5.8 -43" : "M0.6 -59.4Q2 -56.4 4.2 -54.2"); fill(g, shade(c, "#120c1e", 0.12), LIP);
};
const kidClothes = {
  leg: ["#5c5140", 5.2, "#4a3a2a", "#6f5f48"], arm: (C) => ({ col: C.cloak, w: 5.6, fore: C.skin, cuff: tone(C.cloak, 0.2) }),
  skirt: (g, C, A) => skirt(g, A, C.cloak, { len: 11, out: 2.4, hem: "rag", n: 4, folds: [0.55] }),
  torso(g, C) { shaded(g, C.cloak, "M-10.6 -27L-9 -56L10 -56L11.4 -27Z"); fill(g, C.skin, "M0 -56L6.6 -56L3.6 -50Z"); line(g, "#a08a5e", 2.8, "M-10.6 -33L11.4 -33"); line(g, "#a08a5e", 1.6, "M5 -32L4 -25"); },
};

const KID = { eye: { h: 3, w: 2.1, y: -66, by: -71.2, tilt: 0.05, bw: 1.2 }, tail: [7, 5], red: true };
addLooks({
  "st-kid": { ...kidClothes, back() {}, head: simonHead("kid", KID), over() {} },
  /* 裹着百衲衣的小西蒙：衣服太大，拖到小腿 */
  "st-kid-robe": { ...kidClothes, under: true, back: (g, C, A) => ragCape(g, A, 44, 25), head: simonHead("kid", KID), over: (g, C, A) => shawl(g, A), arm: () => ({ col: RAGS[0], w: 6, fore: RAGS[3], cuff: RAGS[1] }) },
  /* 牢里长大的西蒙：衣服渐渐合身了，头发长了扎在脑后 */
  "st-teen": { ...kidClothes, under: true, back: (g, C, A) => ragCape(g, A, 36, 22), over: (g, C, A) => shawl(g, A), arm: () => ({ col: RAGS[0], w: 6, fore: RAGS[3], cuff: RAGS[1] }),
    head: simonHead("teen", { eye: { h: 2.8, w: 2 }, tail: [19, 6.4], tie: "#a34d3f" }) },
  /* 打仗那些年的西蒙：猎装、箭袋，外面披着百衲衣 */
  "st-ximeng": { ...ximeng, under: true, back: (g, C, A) => ragCape(g, A, 36, 21), over: (g, C, A) => shawl(g, A) },
  /* 西帝国的皇帝：深绿长袍、金边、短胡子。crown: true 才戴王冠 */
  "st-emperor": {
    leg: ["#3a3a30", 6, "#4a3520", "#c9a24c"], arm: (C) => ({ col: C.cloak, w: 6.4, cuff: "#c9a24c" }), under: true,
    back: (g, C, A) => cape(g, A, C.cloakDark, 46, 25, { trim: ["#c9a24c", 2.6], n: 3, floor: true }),
    skirt(g, C, A) { if (satDown(A)) return satGown(g, A, C.cloak, "#c9a24c", false); const S = skirt(g, A, C.cloak, { len: 20, out: 3, trim: ["#c9a24c", 2.4], folds: [0.3, 0.76], floor: true }); S.fold(0.54, "#c9a24c", 2); },
    torso(g, C) { shaded(g, C.cloak, "M-11 -27L-9.6 -56L10.6 -56L12 -27Z"); line(g, "#c9a24c", 2, "M3 -55L3 -33"); fill(g, "#6b4a2c", "M-11.4 -36h23.8v4.8h-23.8z"); fill(g, "#e8c45a", "M0 -36.8h5.6v6.4h-5.6z"); },
    head: simonHead("king", { eye: { h: 2.3, w: 1.8, by: -70.6 }, tail: [15, 8], beard: 0, lines: 1 }), chin: chin(0),
    over(g, C) { fill(g, C.cloakDark, "M-13 -44Q-13.4 -58.6 1 -58.4Q14.2 -58 14.2 -44L5 -40L-4 -40Z"); line(g, "#c9a24c", 1.8, "M-13 -44L-4 -40L5 -40L14.2 -44"); dot(g, "#e8c45a", 3.4, -45.4, 2.6); dot(g, "#3fbf7f", 3.4, -45.4, 1.3); },
  },
  /* 晚年：头发胡子都白了，袍子拖到脚面 */
  "st-old": {
    leg: ["#3a3a30", 5.4, "#4a3520", "#8a7440"], arm: (C) => ({ col: C.cloak, w: 6, wide: 6.5, trim: "#c9a24c" }), under: true,
    back: (g, C, A) => cape(g, A, C.cloakDark, 44, 23, { trim: ["#a88a44", 2], floor: true }),
    skirt(g, C, A) { if (satDown(A)) return satGown(g, A, C.cloak, "#a88a44", false); const S = skirt(g, A, C.cloak, { len: 23, out: 3, trim: ["#a88a44", 2.2], folds: [0.3, 0.76], floor: true }); S.fold(0.54, "#a88a44", 1.8); },
    torso(g, C) { shaded(g, C.cloak, "M-10.4 -27L-9 -56L10 -56L11.4 -27Z"); line(g, "#a88a44", 1.8, "M3 -55L3 -33"); fill(g, "#6b4a2c", "M-10.8 -35.6h22.6v4.4h-22.6z"); },
    head: simonHead("old", { eye: { h: 1.9, w: 1.7, by: -70.4, tilt: 0.14, bw: 1.7 }, tail: [23, 9], beard: 1, lines: 2 }), chin: chin(1),
    over(g, C) { fill(g, C.cloakDark, "M-12.4 -44Q-12.8 -58.6 1 -58.4Q13.6 -58 13.6 -44L5 -40L-4 -40Z"); line(g, "#a88a44", 1.6, "M-12.4 -44L-4 -40L5 -40L13.6 -44"); },
  },

  "st-pulis-plain": { ...pulis, arm: (C) => ({ col: C.cloak, w: 6, cuff: "#c9a24c" }), back(g, C, A) { cape(g, A, C.cloakDark, 34, 20); strand(g, A, C.hair, A.H(-10, -74), A.P.hairA - 0.4, 17, 8, 2, { wave: 0.16 }); },
    skirt(g, C, A) { skirt(g, A, C.cloak, { len: 17, out: 2.6, trim: ["#c9a24c", 2.2], folds: [0.4, 0.72] }); }, torso(g, C) { shaded(g, C.cloak, "M-10.6 -28L-9 -56L10 -56L11.8 -28Z"); line(g, "#c9a24c", 1.8, "M3 -55L3 -34"); fill(g, "#8a6a3a", "M-11 -35.4h23v4.4h-23z"); fill(g, "#e8c45a", "M1 -36h5v5.6h-5z"); } },

  /* 西工：西蒙的爸爸，肩宽，额头上一条旧布带，胡茬 */
  "st-xigong": worker({ wide: 1.6, vest: "#4c3d2e", strap: "#8a6a44", head(g, C, A) { stubble(g); eye(g, A, { h: 2, brow: C.hair, tilt: -0.3, by: -71.8 }); crop(g, C); band(g, "#8f4f3a"); } }),
  "st-worker-a": worker({ head(g, C, A) { eye(g, A, { h: 2, brow: C.hair, tilt: 0.3 }); crop(g, C); fill(g, "#b89a62", "M-18 -73.6Q-8 -77.4 2 -77.4Q13 -77.4 21 -73Q13 -71 2 -72.4Q-9 -71 -18 -73.6Z"); fill(g, "#cfb277", "M-10 -76.4Q-8 -87 2 -87Q12 -87 13 -76Q2 -79 -10 -76.4Z"); line(g, "#8f7440", 1.4, "M-10 -77Q2 -80 13 -76.6"); } }),
  "st-worker-b": worker({ wide: 0.6, vest: "#5a4a58", head(g, C, A) { stubble(g); eye(g, A, { h: 2, brow: C.hair, tilt: -0.1 }); fill(g, "#7d8a78", "M-12 -67Q-14 -83.4 1.4 -83.8Q14.6 -83.4 14.6 -74.4Q3 -79 -4.6 -72.4L-6.6 -63Z"); fill(g, "#7d8a78", "M-11 -70L-18.4 -64L-15.6 -59.6L-9.6 -65.6Z"); line(g, "#a3b09c", 1.3, "M-8 -78Q0 -81.6 10 -78"); } }),
  /* 老工头：花白头发胡子，背有点驼 */
  "st-laogong": worker({ wide: 0.8, strap: "#6b5a44", head(g, C, A) { eye(g, A, { h: 1.8, brow: C.hair, tilt: 0.3, by: -71.4 }); beard(g, C.hair, 0.7); wrinkle(g); crop(g, C); } }),
  /* 当了大臣的老工头：还是那张脸，换了件没穿惯的袍子 */
  "st-minister": {
    leg: ["#4a4036", 6, "#3a2e24", "#5c4a38"], arm: (C) => ({ col: C.cloak, w: 6.2, wide: 6, trim: "#a88a44" }), back() {},
    skirt: (g, C, A) => skirt(g, A, C.cloak, { len: 21, out: 2.8, trim: ["#a88a44", 2], folds: [0.36, 0.7] }),
    torso(g, C) { shaded(g, C.cloak, "M-11.6 -27L-10 -56L11 -56L12.6 -27Z"); line(g, "#a88a44", 1.6, "M4 -55L4 -34"); line(g, "#8a7350", 3.2, "M-11.6 -32L12.6 -32"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 1.7, brow: C.hair, tilt: 0.4, by: -71.2 }); beard(g, C.hair, 1); wrinkle(g); crop(g, C); }, over() {},
  },
  "st-overseer": {
    leg: ["#3a2a26", 6.6, "#1e1614", "#6b4a3a"], arm: (C) => ({ col: C.cloak, w: 7, cuff: "#2a1c18" }), back() {},
    skirt: (g, C, A) => skirt(g, A, C.cloak, { len: 14, out: 3, x0: -12, x1: 13.5, trim: ["#2a1c18", 2], folds: [0.5] }),
    torso(g, C) { shaded(g, C.cloak, "M-12.6 -27L-11 -56L12 -56L14 -27Z"); line(g, "#2a1c18", 2, "M3 -55L3 -34"); fill(g, "#2a1c18", "M-13 -36h27.4v5h-27.4z"); fill(g, "#c9a24c", "M1 -36.6h5.4v6.2h-5.4z"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 1.7, brow: C.hair, tilt: -0.9, by: -71 }); line(g, C.hair, 2.2, "M7 -61.8Q10.6 -63.8 14 -61"); crop(g, C); fill(g, "#4a2c26", "M-13 -74.6L15.4 -74.6L12.4 -84L-9 -84Z"); fill(g, "#2a1814", "M-14.6 -76.4h33v3.6h-33z"); }, over() {},
    hold(g, C, A, fh) { if (A.s.char.prop === "none") return; const w = Math.sin(A.an * 2) * 2; g.strokeStyle = "#2a1c18"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(fh[0], fh[1]); g.bezierCurveTo(fh[0] + 12, fh[1] + 2, fh[0] + 4 + w, fh[1] + 18, fh[0] + 14 + w, fh[1] + 24); g.stroke(); seg(g, "#6b4a2c", 3.6, [fh[0] - 3, fh[1] + 2], [fh[0] + 4, fh[1] - 2]); },
  },
  "st-soldier": soldier({ tabard: "#5a2f38", trim: "#c9a24c", metal: "#8d94a4", plume: "#a8404a" }),        /* 凯里的兵 */
  "st-soldier-west": soldier({ tabard: "#3d5a3a", trim: "#c9b27a", metal: "#8f8f86", plume: "#6f8f58" }),   /* 西蒙这边的兵 */
  "st-soldier-gold": soldier({ tabard: "#a8743a", trim: "#f0dca0", metal: "#c9a45a", scarf: "#e6d2a4" }),   /* 沙漠金国的兵 */
  "st-forest": soldier({ tabard: "#2b4232", trim: "#7d9a62", metal: "#4c4a3a", scarf: "#38543e" }),        /* 森林神殿的人：蒙着脸 */
  /* 火焰神殿来送东西的人：红袍、兜帽，胸口绣着一团火 */
  "st-fire": {
    leg: ["#3a2a28", 5.4, "#241a18", "#c9642c"], arm: (C) => ({ col: C.cloak, w: 5.8, wide: 5, trim: "#e08a3c" }),
    back: (g, C, A) => cape(g, A, C.cloakDark, 36, 21, { trim: ["#e08a3c", 1.8] }),
    skirt: (g, C, A) => skirt(g, A, C.cloak, { len: 22, out: 2.6, folds: [0.4, 0.7], trim: ["#e08a3c", 2] }),
    torso(g, C) { shaded(g, C.cloak, "M-10.4 -27L-9 -56L10 -56L11.4 -27Z"); fill(g, "#f0a24a", "M5 -36.4Q-2.4 -38.4 0.4 -45Q2.6 -43.4 2.6 -46Q3.4 -50.6 7 -52.4Q6 -48 8.6 -45.4Q11.4 -39.4 5 -36.4Z"); fill(g, "#ffe6ac", "M5 -37.6Q2.2 -39.4 3.8 -42.6Q5.6 -45 6.2 -43Q8.4 -40 5 -37.6Z"); fill(g, C.cloakDark, "M-10.8 -34.6h22.6v3.6h-22.6z"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 1.9, brow: C.hair, tilt: 0.3 }); fill(g, C.hair, "M2 -79L13.4 -74.6L9 -72.6L3 -70.8Z"); fill(g, C.cloakDark, "M-12.6 -56.6Q-15.4 -84.8 1.4 -85.6Q14.4 -85.2 15 -76.4Q3 -79.6 -3.6 -71L-5.8 -57Z"); line(g, "#e08a3c", 1.6, "M15 -76.4Q3 -79.6 -3.6 -71L-5.8 -57"); },
    over(g, C) { fill(g, C.cloakDark, "M-12.4 -46.4Q-13 -58.8 1 -58.6Q13.8 -58.2 13.8 -47.4L6.6 -44L-4.6 -44Z"); line(g, "#e08a3c", 1.3, "M-12.4 -46.4L-4.6 -44L6.6 -44L13.8 -47.4"); },
  },
  "st-herald": {
    leg: ["#3a2a26", 5.6, "#241a18", "#c9a24c"], arm: (C) => ({ col: C.cloak, w: 6, wide: 5.5, trim: "#c9a24c" }), back() {},
    skirt: (g, C, A) => skirt(g, A, C.cloak, { len: 20, out: 2.6, trim: ["#c9a24c", 2], folds: [0.5] }),
    torso(g, C) { shaded(g, C.cloak, "M-10.4 -27L-9 -56L10 -56L11.4 -27Z"); fill(g, "#c9a24c", "M-1 -56L6 -56L5 -28L0 -28Z"); fill(g, "#2a1c18", "M-10.8 -35h22.6v4h-22.6z"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 1.9, brow: C.hair, tilt: 0.6, mouth: "M8.6 -60.6L12 -61" }); crop(g, C); fill(g, "#552822", "M-11.6 -74.6L14 -74.6L12.6 -86L-9.6 -86Z"); fill(g, "#c9a24c", "M-11.6 -77.4h25.4v3h-25.4z"); }, over() {},
    hold(g, C, A, fh) { fill(g, "#efe2bd", `M${fh[0] - 3} ${fh[1] - 9}h11v15h-11z`); line(g, "#8a5f3c", 2.4, `M${fh[0] - 4} ${fh[1] - 9}h13M${fh[0] - 4} ${fh[1] + 6}h13`); },
  },
  /* 面具工人：高大，一张旧面具遮住整张脸 */
  "st-mask": worker({ wide: 2.4, vest: "#3a3732", head(g, C) { fill(g, C.hair, "M-10.4 -60L-12.6 -74Q-8 -84 3 -83Q12.6 -82 14.6 -74L6 -76L-4 -73L-5 -61Z"); fill(g, "#cbbfa6", "M-2 -75.6L14 -75.6L15.2 -64L10 -54.4L3 -55.4L-2.4 -63.4Z"); fill(g, "rgba(80,62,40,0.25)", "M-2 -75.6L3.4 -75.6L3 -55.4L-2.4 -63.4Z"); line(g, "#1b1830", 2, "M4.4 -68.2h4.2M10.8 -68.2h2.8"); line(g, "#8f8268", 1.1, "M6 -60.4h6M9.6 -75L8 -70"); } }),

  /* 闲材在王城里：质子穿的素净长衫，收腰，长发披着，只在脑后系一条橙色发带；腰上挂着记录卷，手里一支炭笔 */
  "st-xiancai": {
    leg: ["#3f3350", 5, "#2a2033", "#8f77a4"], arm: (C) => ({ col: C.cloak, w: 5, wide: 5.4, trim: "#e0a35c" }), under: true,
    back(g, C, A) { longHair(g, A, C.hair, C.glow); strand(g, A, "#b0603f", A.T(-7.6, -36), A.P.cloak + 0.04, 24, 4.4, 3.2, { wave: 0.2, ph: 0.6 }); },
    skirt(g, C, A) {
      if (satDown(A)) return satGown(g, A, C.cloak, "#a992bd");
      skirt(g, A, "#a992bd", { len: 25, out: 4.6, x0: -8.4, x1: 9.6, hem: "wave", n: 5, floor: true }); skirt(g, A, C.cloak, { len: 21.6, out: 4.2, x0: -8.4, x1: 9.6, hem: "wave", n: 5, folds: [0.44, 0.64, 0.84], floor: true }); },
    torso(g, C) { shaded(g, C.cloak, "M-8.8 -27Q-6.2 -37 -8 -56L9 -56Q8 -37.6 10.2 -27Z"); fill(g, "#f3e6d0", "M-1 -56.6L8.8 -56.6L4.4 -45.6L1.6 -38.6L-0.6 -38.6L3.2 -46.4Z"); line(g, shade(C.cloak, "#120c1e", 0.3), 1.1, "M-2.4 -56L3 -46.2L-0.8 -38.6"); fill(g, "#c9703a", "M-7.6 -38.8L8.8 -38.8L9.8 -31.6L-8.4 -31.6Z"); line(g, "#f0a868", 1.2, "M-7.8 -36.6L9 -36.6"); fill(g, "#f0c66a", "M2.6 -39.4h3.2v8.4h-3.2z"); fill(g, "#e9dbb8", "M-13 -34h9.6v11.6h-9.6z"); fill(g, "#b89a6a", "M-13.8 -35.2h11.2v2.7h-11.2zM-13.8 -23.6h11.2v2.6h-11.2z"); line(g, "#8f7a56", 1, "M-11 -30h5.6M-11 -27.4h5.6"); },
    head(g, C, A) { face(g, C); girlFace(g, A, C); xiancaiHair(g, C.hair); ribbonBow(g, C.glow, -10.8, -76.6, 0.86); },
    over(g, C) { fill(g, shade(C.cloak, "#cdb6e6", 0.2), "M-10.6 -46.4Q-11.4 -58.8 0 -57.6L2.6 -51.6L6.6 -57.8Q12.4 -57.4 11.8 -47Q7.4 -44.8 3.4 -49.4Q-2.6 -43.6 -10.6 -46.4Z"); fill(g, SHADE, "M-10.6 -46.4Q-11.4 -58.8 0 -57.6Q-5.6 -53.4 -5.6 -45.6Q-8 -45.4 -10.6 -46.4Z"); line(g, "#e0a35c", 1.2, "M-10.6 -46.4Q-2.6 -43.6 3.4 -49.4Q7.4 -44.8 11.8 -47"); dot(g, "#c9703a", 3, -50.6, 2); dot(g, "#ffd0a0", 2.7, -50.9, 1); },
    hold(g, C, A, fh) { if (A.s.char.prop === "none") return; seg(g, "#2a2028", 2, [fh[0] - 2, fh[1] + 3], [fh[0] + 6, fh[1] - 7]); },
  },
  /* 最后那一夜的闲材：披上西蒙的百衲衣，碎布拼的帽子拉起来；远远看着像他，走近了，长发从帽檐里漏出来 */
  "st-xiancai-robe": { ...lookById("xiancai"), backT: null, off: null, over: (g, C, A) => shawl(g, A),
    back(g, C, A) { ragCape(g, A, 38, 22); const p = A.H(-6, -57); strand(g, A, shade(C.hair, "#120c1e", 0.28), p, A.P.hairA - 0.1, 27, 6, 1.4, { wave: 0.18 }); strand(g, A, C.hair, p, A.P.hairA - 0.4, 23, 5, 1.2, { wave: 0.18, ph: 1 }); },
    head(g, C, A) { hoodBack(g, RAGS[0]); rags(g, HOOD.back, -21, -89, 38, 39, "rgba(20,12,30,0.14)"); fill(g, "rgba(26,14,34,0.3)", HOOD.dark); fill(g, "#2a1c20", HOOD.inner); face(g, C); girlFace(g, A, C); hoodFront(g, "#a37c4c", C.hair, { trim: "#e9d3a4" }); g.setLineDash([2, 1.9]); line(g, "#f3e7c9", 0.9, "M12.6 -79.4Q8.6 -83.4 3.8 -83.6Q-6 -82.4 -7.8 -71Q-8.2 -60.4 -3 -53.4"); g.setLineDash([]); } },
  /* 喜灵（还没拿到百衲衣）：披一条旧毯子，拄着弯头拐杖 */
  "st-xiling": { ...xiling, back(g, C, A) { cape(g, A, "#a8743c", 37, 22, { hem: "wave", n: 4, x0: -11, x1: 5 }); for (const [x, y, r] of [[-8, -62, 6.4], [-11, -69, 6.6], [-7.6, -76, 6.8]]) { const p = A.H(x, y); dot(g, tone(C.hair, -0.16), p[0], p[1], r); } },
    over(g) { fill(g, "#b98448", "M-14 -43Q-15 -58.6 -2 -59L9 -59Q16 -57.4 15 -45L8 -40.4L1.4 -44.6L-5.6 -38.6Z"); line(g, "#e6bf82", 1.4, "M-14 -43L-5.6 -38.6L1.4 -44.6L8 -40.4L15 -45"); dot(g, "#ffe9a8", 4, -54, 2.2); },
    hold(g, C, A, fh) { if (A.s.char.prop === "none") return; cane(g, fh); } },
  "st-xiling-robe": { ...xiling, hold(g, C, A, fh) { if (A.s.char.prop === "none") return; cane(g, fh); } },

  /* 老了的凯里：王冠还戴得端正，头发胡子白了 */
  "st-kaili": { ...kairi, head(g, C, A) { face(g, C); eye(g, A, { h: 1.7, brow: C.hair, tilt: 0.8, by: -71.2 }); beard(g, C.hair, 0.9); wrinkle(g); cap(g, C); fill(g, C.hair, "M-11.6 -72L-12.6 -55L-6 -58L-4 -71ZM2 -80L14.8 -73.4L9 -73.4L4 -70.6Z"); fill(g, C.skin, "M-3 -69L-17.4 -76.6L-5 -61.6Z"); line(g, tone(C.skin, -0.2), 1.2, "M-5 -67L-12.4 -72.4");
      fill(g, "#f3d27a", "M-11 -76L-12.4 -88.4L-6 -82L0 -91.4L6 -83L12.4 -88.4L11 -76Z"); fill(g, "#b98a2c", "M-11.2 -78.2h22.4v3.2h-22.4z"); dot(g, "#3fbf7f", 0, -82, 2.1); } },
  /* 费尔：封地上的老领主。灰发束在脑后，深蓝长衣，拄着一根有铜头的手杖 */
  "st-feier": FEIER,
  "st-feier-lamp": { ...FEIER, hold(g, C, A, fh) { const q = Math.sin(A.an * 17) * 1.1 + Math.sin(A.an * 29) * 0.6, x = fh[0] + 1 + q, y = fh[1] + 11; line(g, "#c8a24c", 1.6, `M${fh[0]} ${fh[1] - 1}L${x} ${y - 6}`); g.fillStyle = "rgba(255,206,120,0.3)"; g.beginPath(); g.arc(x, y + 2, 17 + q, 0, 7); g.fill(); fill(g, "#ffe6a4", `M${x - 4.4} ${y - 5}h8.8v13h-8.8z`); line(g, "#8a6a34", 1.8, `M${x - 5.4} ${y - 5.4}h10.8M${x - 5.4} ${y + 8}h10.8M${x - 4.4} ${y - 5}v13M${x + 4.4} ${y - 5}v13`); } },
  /* 救归的人：白围裙，头巾上绣着一道浪 */
  "st-jiugui": {
    leg: ["#4c5a5c", 5.2, "#3a3a34", "#7fb8ae"], arm: (C) => ({ col: C.cloak, w: 5.6, fore: C.skin, cuff: "#e4efe6" }), back() {},
    skirt(g, C, A) { skirt(g, A, C.cloak, { len: 20, out: 2.6, folds: [0.3] }); const S = skirt(g, A, "#eef3ea", { len: 16, out: 2.2, x0: -3, shade: false }); S.fold(0.62, "#cfdcd2", 1.4, 0.1, 0.95); },
    torso(g, C) { shaded(g, C.cloak, "M-10 -27L-8.8 -56L9.8 -56L11 -27Z"); fill(g, "#eef3ea", "M-2 -52L9 -52L10.4 -30L-3 -30Z"); line(g, "#eef3ea", 2, "M-2 -52L-5 -57M9 -52L7 -57"); line(g, "#5fb3a6", 1.8, "M-1 -41Q1.4 -44.4 3.6 -41Q6 -37.6 8.6 -41"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 2.1, brow: C.hair, tilt: 0.4 }); fill(g, C.hair, "M4 -79L13.6 -74.4L9 -73L5 -70.6Z"); fill(g, "#eef3ea", "M-11.6 -60Q-15 -84.4 1.4 -84.4Q12 -84 13.4 -76Q2 -79 -4.4 -71L-6.6 -57.6Z"); line(g, "#5fb3a6", 1.6, "M-8 -76Q-5 -79.6 -2 -77Q1 -74.6 4 -78Q7 -81 10 -78.6"); }, over() {},
  },
  /* 潮琳：几十年过去，头发白了、留长了，换上长裙，披肩还是那圈浪花边（这一身只在剧情里用；平时的样子在 rig-looks.js 的 chaolin）。尖耳朵跟年轻时一样 */
  "st-chaolin": { under: true, hold: null,
    leg: ["#c98f66", 5, "#2b5a58", "#7fe5cf"], arm: (C) => ({ col: "#e4efe6", w: 5.6, wide: 7.5, trim: C.cloak }),
    back(g, C, A) { strand(g, A, C.hair, A.H(-9, -62), A.P.hairA - 0.35, 38, 7.5, 4, { wave: 0.17, curl: 0.3 }); const p = A.H(-10, -61); dot(g, C.glow, p[0], p[1], 3); },
    skirt(g, C, A) { skirt(g, A, C.cloak, { len: 21, out: 4, x0: -9.6, x1: 10.6, hem: "wave", n: 5 }); skirt(g, A, "#e4efe6", { len: 16.5, out: 3, x0: -9.6, x1: 10.6, hem: "wave", folds: [0.5, 0.78] }); },
    torso(g, C) { shaded(g, "#e4efe6", "M-9.6 -28L-8.6 -56L9.6 -56L10.6 -28Z"); fill(g, C.cloakDark, "M-10 -36.4h21.4v4.6h-21.4z"); line(g, C.glow, 1.6, "M4 -33L5 -22M7 -33L9 -24"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 2.1, brow: C.hair, tilt: 0.4, mouth: "M9 -60.6Q10.6 -60 12 -60.8" }); cap(g, C); fill(g, C.hair, "M-11.5 -73Q-14.6 -64 -12.4 -58.6L-7 -59.6Q-6.4 -67 -3 -71ZM3 -81.6L14.6 -76L13.4 -71.6Q9 -75.6 3.4 -71L1 -75Z"); line(g, tone(C.hair, 0.22), 1.3, "M6 -80Q-4 -80 -9 -68M10 -77Q2 -77.6 -4.6 -69");
      line(g, "#e8d9b0", 1.8, "M-15 -80L-5 -70"); dot(g, C.glow, -15.4, -80.4, 2.6); longEar(g, C.skin); dot(g, C.glow, -3.6, -61, 1.5); },
    over(g, C) { fill(g, C.cloak, "M-13 -41Q-13.6 -58.6 1 -58.4Q14.4 -57.6 14.4 -42Q9.4 -36.6 5 -42Q0 -36.6 -4 -42Q-9 -36.6 -13 -41Z"); line(g, C.glow, 1.8, "M-13 -43Q-9 -38.6 -4 -44Q0 -38.6 5 -44Q9.4 -38.6 14.4 -44"); dot(g, tone(C.glow, 0.3), 5, -53, 2.4); } },
  /* 烬伊：黑发，发尾和裙边像烧着的炭，一直没有灭 */
  "st-jinyi": {
    leg: ["#2a1c22", 5, "#1a1216", "#c2502a"], arm: (C) => ({ col: C.cloak, w: 5.4, wide: 8.5, trim: "#ff7a3a" }), under: true,
    back(g, C, A) { cape(g, A, C.cloakDark, 50, 26, { hem: "rag", n: 6, trim: ["#ff8a45", 2.2] }); const p = A.H(-8, -66); cloth(g, A, C.hair, A.H(-12, -72), A.H(-1, -64), A.P.hairA - 0.4, 38, 12, { wave: 0.14, curl: 0.25, hem: "rag", n: 4, trim: ["#ff7a3a", 2.4] }); void p; },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 24, out: 3.4, x0: -9.6, x1: 10.6, hem: "rag", n: 6, trim: ["#ff7a3a", 2.4] }); const f = 0.55 + 0.45 * Math.sin(A.an * 3); g.save(); g.globalAlpha *= 0.35 + 0.3 * f; for (const t of [0.24, 0.52, 0.8]) S.fold(t, "#ff9a4d", 1.4, 0.55, 0.98); g.restore(); },
    torso(g, C) { shaded(g, C.cloak, "M-9.6 -28L-8.6 -56L9.6 -56L10.6 -28Z"); line(g, "#ff7a3a", 1.3, "M4 -54L1 -44L5 -38L2 -30"); fill(g, "#5a1f1c", "M-10 -36h21.4v4h-21.4z"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 2.1, w: 1.7, col: "#c2401c", brow: C.hair, tilt: 0.7, mouth: "M9 -60.8L12 -61" }); cap(g, C); fill(g, C.hair, "M-11.6 -73Q-14.6 -62 -12 -54.6L-6.4 -57Q-6.4 -67 -3 -71ZM3 -81.6L15 -74.6L14.2 -64L11.4 -71.6L4 -72.6L1 -75Z"); line(g, "#ff9a4d", 1.4, "M-10 -78Q0 -85 11 -78.4"); dot(g, "#ffb36b", 11.4, -78.2, 2); },
    over(g, C) { fill(g, C.cloakDark, "M-12.6 -44Q-13 -58.6 1 -58.4Q13.8 -58 13.8 -45L8 -48L2 -40L-5 -47Z"); line(g, "#ff7a3a", 1.5, "M-12.6 -44L-5 -47L2 -40L8 -48L13.8 -45"); },
  },
  /* 东星家的孙女：星图织成的披肩，辫子上别着一颗小星，提一盏灯 */
  "st-star": {
    leg: ["#e6cfae", 4.8, "#3a4468", "#8fa3d8"], arm: (C) => ({ col: C.cloak, w: 5.4, cuff: "#f0dca0" }), under: true,
    back(g, C, A) { strand(g, A, C.hair, A.H(-9, -64), A.P.hairA - 0.3, 26, 7, 3, { wave: 0.18, curl: 0.2 }); const p = A.H(-10, -62); dot(g, "#ffe9a8", p[0], p[1], 2.4); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 18, out: 3.4, x0: -9.4, x1: 10.4, hem: "wave", n: 4, trim: ["#f0dca0", 1.6] }); for (const [t, k] of [[0.2, 0.5], [0.42, 0.75], [0.62, 0.42], [0.84, 0.68]]) { const p = S.at(t, k); dot(g, "#ffe9a8", p[0], p[1], 1.1); } },
    torso(g, C) { shaded(g, C.cloak, "M-9.2 -28L-8.2 -56L9.2 -56L10.2 -28Z"); fill(g, "#f0dca0", "M-9.8 -35.4h20.8v3.4h-20.8z"); },
    head(g, C, A) { face(g, C); eye(g, A, { h: 2.6, w: 1.8, brow: C.hair, by: -72.4, tilt: 0.4, blush: true }); cap(g, C); fill(g, C.hair, "M-11.6 -72L-12.4 -60L-6.6 -63.6L-3.6 -71ZM3 -81.6L15 -75L12.4 -71.4L8 -75L3.6 -70.6L1 -75Z"); },
    over(g, C) { fill(g, C.cloakDark, "M-13 -41Q-13.6 -58.6 1 -58.4Q14.4 -57.8 14.4 -42L1 -36Z"); for (const [x, y] of [[-7, -50], [-1, -44], [5, -51], [10, -46]]) dot(g, "#ffe9a8", x, y, 1.2); line(g, "rgba(255,233,168,0.6)", 0.8, "M-7 -50L-1 -44L5 -51L10 -46"); },
    hold(g, C, A, fh) { if (A.s.char.prop === "none") return; const y = fh[1] + 9; line(g, "#c9a24c", 1.4, `M${fh[0]} ${fh[1]}L${fh[0]} ${y - 4}`); g.fillStyle = "rgba(255,226,150,0.35)"; g.beginPath(); g.arc(fh[0], y + 2, 11, 0, 7); g.fill(); fill(g, "#fff0b8", `M${fh[0] - 3.6} ${y - 4}h7.2v11h-7.2z`); line(g, "#c9a24c", 1.4, `M${fh[0] - 4.4} ${y - 4}h8.8M${fh[0] - 4.4} ${y + 7}h8.8`); },
  },
  /* 手里拿着星之书的：喜灵、东星家的孙女 */
  "st-xiling-book": { ...xiling, back(g, C, A) { cape(g, A, "#a8743c", 37, 22, { hem: "wave", n: 4, x0: -11, x1: 5 }); for (const [x, y, r] of [[-8, -62, 6.4], [-11, -69, 6.6], [-7.6, -76, 6.8]]) { const p = A.H(x, y); dot(g, tone(C.hair, -0.16), p[0], p[1], r); } },
    over(g) { fill(g, "#b98448", "M-14 -43Q-15 -58.6 -2 -59L9 -59Q16 -57.4 15 -45L8 -40.4L1.4 -44.6L-5.6 -38.6Z"); line(g, "#e6bf82", 1.4, "M-14 -43L-5.6 -38.6L1.4 -44.6L8 -40.4L15 -45"); dot(g, "#ffe9a8", 4, -54, 2.2); },
    hold(g, C, A, fh) { starBook(g, fh, A); } },
  /* 西·赛维安：西蒙的养子 */
  "st-son": { ...ximeng, under: false, leg: ["#4a3a2a", 6, "#2f251c", "#6b4a2c"], backT: null, back: (g, C, A) => cape(g, A, C.cloakDark, 40, 22, { trim: ["#c9a24c", 2] }), skirt(g, C, A) { skirt(g, A, C.cloak, { len: 15, out: 2.6, trim: ["#c9a24c", 2], folds: [0.5] }); }, arm: (C) => ({ col: C.cloak, w: 6, cuff: "#c9a24c" }),
    torso(g, C) { shaded(g, C.cloak, "M-11 -27L-9.5 -56L10.5 -56L12 -27Z"); line(g, "#c9a24c", 1.8, "M3 -55L3 -33"); fill(g, "#6b4a2c", "M-11 -35h23.4v4.4h-23.4z"); }, head(g, C, A) { face(g, C); eye(g, A, { h: 2.3, brow: C.hair, tilt: 0.3, by: -72 }); crop(g, C); }, over(g, C) { fill(g, C.cloakDark, "M-12 -46Q-12.6 -58.6 1 -58.4Q13.4 -58 13.4 -46L1 -42Z"); line(g, "#c9a24c", 1.4, "M-12 -46L1 -42L13.4 -46"); } },
  /* 剧情后半段的高尔德：头发白了，盾和面具还是原来的 */
  "st-gaoerde": gaoerde,
  /* 高尔德最后那一夜：身上盖着百衲衣；摘了面具，脸上是金宫留下的缝线 */
  "st-gaoerde-robe": { ...gaoerde, shield: false, hold: null, over(g, C, A) { shawl(g, A); } },
  "st-gaoerde-face": { ...gaoerde, shield: false, hold: null, over(g, C, A) { shawl(g, A); }, head(g, C, A) { face(g, C); fill(g, C.hair, "M-10.4 -60L-12.6 -74Q-8 -84 3 -83Q12.6 -82 14.6 -74L6 -76L-4 -73L-5 -61Z"); eye(g, A, { h: 1.8, brow: C.hair, tilt: 0.2, by: -71 }); wrinkle(g);
    line(g, "rgba(150,78,64,0.75)", 1.3, "M3.4 -76L6.4 -69.6L4.6 -62.4L7.6 -57.2"); line(g, "rgba(150,78,64,0.6)", 1, "M3.6 -73L7.2 -73.8M4.4 -69.4L8 -69.4M3.4 -65.6L7 -65M4 -61.4L7.6 -60.4"); line(g, "rgba(96,62,44,0.55)", 1.1, "M9.4 -60.4Q11.4 -59.2 12.6 -60.6"); } },
});

addLooks({ "st-star-book": { ...lookById("st-star"), hold(g, C, A, fh) { starBook(g, fh, A); } } });

/* 摊开的星之书：深蓝封面，一页一页全是星星 */
function starBook(g, p, A) {
  const x = p[0] + 4, y = p[1] - 4, a = 0.3 + 0.12 * Math.sin((A.an || 0) * 2), q = g.createRadialGradient(x, y - 4, 1, x, y - 4, 20); q.addColorStop(0, `rgba(255,240,180,${a})`); q.addColorStop(1, "rgba(255,240,180,0)"); g.fillStyle = q; g.fillRect(x - 20, y - 24, 40, 40);
  fill(g, "#2f3f7a", `M${x - 11} ${y - 1}L${x} ${y + 5}L${x + 11} ${y - 1}L${x + 11} ${y + 2}L${x} ${y + 8.4}L${x - 11} ${y + 2}Z`); fill(g, "#f4ecd4", `M${x - 10} ${y - 2.4}Q${x - 5} ${y - 6} ${x} ${y + 2.4}Q${x + 5} ${y - 6} ${x + 10} ${y - 2.4}L${x + 10} ${y - 0.4}L${x} ${y + 5.4}L${x - 10} ${y - 0.4}Z`);
  line(g, "#cbbf9c", 0.8, `M${x} ${y + 2.4}L${x} ${y + 5.2}`); for (const [u, v] of [[-7, -2.2], [-4.4, -2.6], [4, -2.4], [7, -2]]) dot(g, "#4a5fa8", x + u, y + v, 0.8);
}
/* 弯头拐杖 */
function cane(g, p) { g.strokeStyle = "#6a4526"; g.lineWidth = 3; g.beginPath(); g.moveTo(p[0] + 2, -1); g.lineTo(p[0] + 1, p[1] - 14); g.bezierCurveTo(p[0], p[1] - 27, p[0] + 13, p[1] - 27, p[0] + 12, p[1] - 16); g.stroke(); g.strokeStyle = "rgba(255,226,170,0.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0] + 1.4, -6); g.lineTo(p[0] + 0.4, p[1] - 14); g.stroke(); }
