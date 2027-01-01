/* 贝克的长枪（经典、平滑、像素、选角都用这一份，3D 在 brawl-men.js）：一人半高的白蜡杆，柳叶枪头，枪头底下一对小翅（守桥的时候卡住对面的矛），翅下系一条灯火色的布。
   坐标跟 classic.js 的武器一样：手在 y=17，往 +y 是枪尖，len 是枪尖的 y。win 0～1：大招开着，枪长出三成，枪头烧亮。 */
const PI = Math.PI;
export const SPEAR_WOOD = "#9a7a50", LAMP = "#f08a3c";
const shape = (g, c, P) => { g.fillStyle = c; g.beginPath(); P.forEach((p, i) => { if (!i) g.moveTo(p[0], p[1]); else if (p.length > 2) g.quadraticCurveTo(p[0], p[1], p[2], p[3]); else g.lineTo(p[0], p[1]); }); g.closePath(); g.fill(); };
export const spearLen = (len, win = 0) => len + (len - 17) * 0.3 * win;
export function drawSpear(g, len0, { an = 0, win = 0, tail = 36, steel = "#d5dde2", sway = 1 } = {}) {
  const T = spearLen(len0, win), blur = g.shadowBlur, a = T - 29, butt = 17 - tail;
  g.shadowBlur = 0; g.lineCap = "butt";
  g.strokeStyle = "#5f482c"; g.lineWidth = 4.2; g.beginPath(); g.moveTo(0, butt + 2); g.lineTo(0, a + 4); g.stroke();
  g.strokeStyle = SPEAR_WOOD; g.lineWidth = 2.9; g.beginPath(); g.moveTo(-0.2, butt + 2); g.lineTo(-0.2, a + 4); g.stroke();
  g.strokeStyle = "rgba(255,240,206,0.5)"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-1, butt + 4); g.lineTo(-1, a); g.stroke();
  g.strokeStyle = "#6e757c"; g.lineWidth = 4.8; g.beginPath(); g.moveTo(0, butt); g.lineTo(0, butt + 6); g.stroke(); /* 枪尾的铁箍 */
  g.strokeStyle = "#54402a"; g.lineWidth = 4.9; for (const y of [butt + 20, 9]) { g.beginPath(); g.moveTo(0, y); g.lineTo(0, y + 8); g.stroke(); } /* 两只手握的地方缠着皮条 */
  for (const [x, l, w, ph, c] of [[2.2, 21, 3.4, 1.3, "#c8642a"], [-1.6, 26, 4, 0, LAMP]]) { const s = Math.sin(an * 5 + ph) * 4 * sway, s2 = Math.sin(an * 5 + ph - 1) * 6 * sway; /* 灯火色的布：两条，往后飘 */
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, a + 1); g.quadraticCurveTo(x - 7 - s, a - l * 0.5, x - 5 + s2, a - l); g.stroke(); }
  g.fillStyle = LAMP; g.fillRect(-3, a - 2, 6, 4.4);
  g.strokeStyle = "#7d868e"; g.lineWidth = 4.6; g.beginPath(); g.moveTo(0, a + 2); g.lineTo(0, a + 9); g.stroke(); /* 枪头的套筒 */
  for (const s of [-1, 1]) shape(g, "#8d979f", [[s * 1.6, a + 4], [s * 7, a + 4.6, s * 9.4, a + 11.5], [s * 5.6, a + 8.8, s * 1.6, a + 9.4]]); /* 一对小翅 */
  if (win > 0) { const A = g.globalAlpha; for (const [k, c, o] of [[2.5, "#ff9a3c", 0.26], [1.75, "#ffc46a", 0.42]]) { g.globalAlpha = A * win * o * (0.86 + 0.14 * Math.sin(an * 17)); const w = 5.6 * k, t = T + 6 * k; shape(g, c, [[0, a + 2], [w, a + 8, w * 0.9, a + 16], [w * 0.5, T - 4, 0, t], [-w * 0.5, T - 4, -w * 0.9, a + 16], [-w, a + 8, 0, a + 2]]); } g.globalAlpha = A; }
  g.shadowColor = win > 0 ? "#ffb454" : g.shadowColor; g.shadowBlur = Math.max(blur, 16 * win);
  const mid = a + 15; shape(g, win > 0.5 ? "#fff0c4" : steel, [[-1.6, a + 8], [-5.8, a + 11, -4.9, mid + 2], [-3, T - 6, 0, T], [3, T - 6, 4.9, mid + 2], [5.8, a + 11, 1.6, a + 8]]); g.shadowBlur = 0;
  shape(g, win > 0.5 ? "#ffcf74" : "#9fabb4", [[0, a + 8], [1.6, a + 8], [5.8, a + 11, 4.9, mid + 2], [3, T - 6, 0, T]]);
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-4.4, mid + 1); g.quadraticCurveTo(-2.8, T - 7, -0.3, T - 1.5); g.stroke();
  g.lineCap = "round"; g.shadowBlur = blur;
}
/* 胸前、腰包上的标记：一座拱桥，桥上一盏灯。x、y 是桥面中间，s 多大 */
export function bridgeMark(g, x, y, s = 1, { stone = "#4c6670", lamp = LAMP, bare = false } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = stone; g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(0, -3.4, 7, 0); g.lineTo(7, 6); g.lineTo(4.6, 6); g.arc(0, 6, 4.6, 0, PI, true); g.lineTo(-7, 6); g.closePath(); g.fill();
  if (!bare) { g.fillStyle = lamp; g.beginPath(); g.moveTo(0, -10.4); g.quadraticCurveTo(3.4, -6, 0, -3.2); g.quadraticCurveTo(-3.4, -6, 0, -10.4); g.fill(); }
  g.restore();
}
