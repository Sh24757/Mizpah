/* 普利斯的元旦皮肤「暖绒」（2026-12-28，羊年第一款）。代号 lamb，登记名 pulis-lamb。骨架、动作、判定都不动，只换样子和特效。
   他本来就是拿针缝补的：缝衣针换成一根大毛衣针，手里牵着的红线换成羊毛线，百衲衣换成一块块织出来的毯子。
   从头到脚一整套：羊毛卷帽子带一对小弯角、耷拉的小羊耳朵，羊毛卷大衣，红围巾挂小铃铛，红手套，靴口一圈毛。原来的衣服一样都不留。
   画法、坐标跟 rig-looks.js 一样；特效在 winter-lamb-fx.js，羊毛、毛线怎么画在 winter-flock.js。 */
import { addLooks, fill, line, dot, shaded, strand, skirt, cape, face, eye } from "./rig-looks.js?v=1798786134";
import { WL, fluff, twist, bell, ramHorn, stamp, woolBall, blanketPic, BLANKET } from "./winter-flock.js?v=1798786134";
import { leash } from "./winter-lamb-fx.js?v=1798786134";

const sin = Math.sin, cos = Math.cos, PI = Math.PI, along = (f, n) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const [WOOL, , WOOLD] = WL.wool, RED = "#cf332f", REDD = "#9c2029", GOLD = "#f2b83e", HAIR = "#3a2a24";
/* 织出来的毯子铺在一块布上：w 半边多宽，len 多长（rig-looks.js 的 cloth 叫，已经裁好形状） */
const knitted = (g, w, len) => { const s = 0.62; for (let x = -w; x < w; x += BLANKET.w * s) g.drawImage(blanketPic(), x, -4, BLANKET.w * s, BLANKET.h * s); g.fillStyle = "rgba(40,8,20,0.16)"; g.fillRect(-w, -4, w * 0.8, len + 20); };
/* 羊耳朵：耷拉着，跑起来往后扬 */
function floppy(g, x, y, a, far) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = WL.edge; g.beginPath(); g.ellipse(6, 0, 7.6, 4, 0, 0, 7); g.fill(); g.fillStyle = far ? "#e0c5a3" : WOOL; g.beginPath(); g.ellipse(6, 0, 6.5, 3, 0, 0, 7); g.fill(); g.fillStyle = far ? "#d9857f" : WL.pink; g.beginPath(); g.ellipse(6.4, 0.5, 4.2, 1.6, 0, 0, 7); g.fill(); g.restore(); }

/* 大毛衣针：浅色木头，针尾一颗金球，手前面绕着几圈红毛线。朝 +y，y1 针尖 */
function needle(g, y1, hot, an) {
  g.lineCap = "round"; g.lineJoin = "round"; stamp(g, "needle" + Math.round(y1), -9, -4, 18, y1 + 10, (q) => {
    const d = `M-2.7 5L-2.9 ${y1 - 13}Q-2 ${y1 - 4} 0 ${y1 + 1}Q2 ${y1 - 4} 2.9 ${y1 - 13}L2.7 5Z`; line(q, "#6b4526", 2.8, d); fill(q, "#f0c78c", d); fill(q, "#fff0cf", `M-1.9 6L-2 ${y1 - 14}L-0.5 ${y1 - 8}L-0.6 6Z`); fill(q, "rgba(150,90,40,0.35)", `M1.4 6L1.5 ${y1 - 13}Q1.2 ${y1 - 5} 0.2 ${y1 - 1}Q2.2 ${y1 - 5} 2.9 ${y1 - 13}L2.7 6Z`);
    dot(q, "#7a4a12", 0, 3.4, 6); dot(q, GOLD, 0, 3.2, 5); dot(q, "#fff0b8", -1.7, 1.4, 1.6); line(q, "#8a5a14", 1.5, "M-3.4 9L3.4 9"); for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(-3.4, 22.6 + i * 2.7); q.quadraticCurveTo(0, 25 + i * 2.7, 3.4, 23.6 + i * 2.7); twist(q, 2); }
  }); if (hot) for (let i = 0; i < 5; i++) { const k = (an * 0.9 + i / 5) % 1, x = sin(i * 2.4 + an * 2) * 9, y = 26 + (y1 - 26) * ((i * 0.37) % 1); g.globalAlpha = 1 - k; dot(g, "#ffd98a", x, y - 10 * k, 3 * (1 - k) + 0.6); dot(g, "#fffaf0", x, y - 10 * k, 1.8 * (1 - k) + 0.3); g.globalAlpha = 1; }
}

addLooks({
  "pulis-lamb": { under: true, th: "lamb", hand: RED, yarn: true,
    leg: ["#8f3a35", 6, "#80492f", WOOL], arm: () => ({ col: WOOL, w: 8.2, cuff: RED, cool: "#7a5644" }),
    /* 闪避：整个人团成一个羊毛球 */
    whole(g, C, A) { const a = A.s.lamb; if (A.s.st !== "dodge" || !a) return false; const k = Math.min(1, (A.s.t || 0) / 0.07), f = A.s.face || 1; woolBall(g, 0, -22, 22 * (0.72 + 0.28 * k) * (1 + 0.1 * sin(PI * k)), a.roll * f); return true; },
    back(g, C, A) {
      const w = A.s.lamb ? A.s.lamb.wear : 0; cape(g, A, RED, 37 + 5 * w, 23 + 8 * w, { rag: knitted, folds: [0.3, 0.68], x0: -11, x1: 5, trim: ["#fff1d8", 3] }); /* 背后披着一条小毯子；穿着百衲衣的时候大一圈 */
      const n = A.T(-6, -55), a = A.P.cloak + A.P.lean * 0.5; for (const [d, l, c, ph] of [[0.5, 22, REDD, 0.9], [0.16, 28, RED, 0]]) { strand(g, A, c, n, a + d, l, 5.4, 7, { wave: 0.22, ph }); strand(g, A, "#fff1d8", [n[0] + cos(a + d) * l * 0.78, n[1] + sin(a + d) * l * 0.78], a + d + 0.04, 2.6, 6.8, 7, { wave: 0.02, ph }); }
    },
    skirt(g, C, A) {
      const S = skirt(g, A, RED, { len: 18, out: 3.4, top: -34, x0: -10, x1: 11 }), at = (t, k) => S.at(t, k); S.fold(0.4, REDD, 1.4, 0.4, 0.98); S.fold(0.7, REDD, 1.4, 0.4, 0.98); g.lineJoin = "round"; g.strokeStyle = GOLD; g.lineWidth = 1.7; g.beginPath(); along((t) => at(t, 0.94), 9).forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.stroke(); /* 红底裙，金边 */
      fluff(g, [...along((t) => [...at(t, 0.18), 5.6], 5), ...along((t) => [...at(t, 0.56), 5], 6)], { edge: 0.9, curl: 0.8 }); /* 大衣下摆 */
    },
    torso(g) {
      stamp(g, "lambBody", -20, -66, 40, 44, (q) => {
        shaded(q, WOOL, "M-10.6 -29L-9.4 -56L10 -56L11.4 -29Z"); fluff(q, [[-8, -31, 5], [-2, -30.6, 5], [9.6, -31, 4.6], [-9.6, -38, 5.2], [-3.4, -38.4, 5.6], [10.4, -38.6, 4.8], [-9.4, -45.6, 5.4], [-3, -46, 5.8], [10.2, -46, 5], [-8, -53, 5.2], [-2, -53.6, 5.2], [9, -53, 4.8]], { edge: 1, curl: 0.85 });
        fill(q, REDD, "M2 -57L7.6 -57L8.2 -26L2.4 -26Z"); fill(q, RED, "M2.9 -57L6.9 -57L7.4 -26L3.3 -26Z"); q.lineCap = "round"; for (const y of [-49.4, -42.6, -35.8]) { line(q, "#8a5a14", 3.2, `M1.2 ${y}L8.8 ${y - 0.4}`); line(q, GOLD, 1.8, `M1.2 ${y}L8.8 ${y - 0.4}`); dot(q, "#8a5a14", 5, y - 0.2, 2.2); dot(q, "#ffe08a", 5, y - 0.3, 1.5); } /* 前襟：红底，三粒金盘扣 */
      });
    },
    head(g, C, A) {
      const K = { ...C, hair: HAIR }, w = sin(A.an * (3 + A.run * 9)) * (0.05 + 0.12 * A.run), vy = Math.max(-0.5, Math.min(0.5, (A.s.vy || 0) / 900)); ramHorn(g, 11.4, -80, -0.62, -0.2, true);
      face(g, K); eye(g, A, { h: 2.8, w: 1.85, brow: HAIR, tilt: -0.7, by: -72, blush: true, mouth: "M7.4 -61.6Q9.6 -59 11.8 -61.4" }); g.fillStyle = "rgba(240,110,92,0.36)"; g.beginPath(); g.ellipse(4.4, -62.6, 3, 1.8, 0, 0, 7); g.fill(); dot(g, "rgba(240,110,92,0.36)", 12.6, -64.6, 1.4);
      fill(g, HAIR, "M-10.4 -73Q-11.8 -63 -8.6 -58.6L-4.6 -61.4Q-5.4 -68 -2.6 -72ZM-3 -78L13.4 -78Q15.6 -74.6 15 -71L11.4 -73.4L10.4 -69.6L6.6 -73.2L3.8 -68.8L0.8 -73L-3.6 -69.8Z"); line(g, "#6b5044", 1.2, "M8.8 -76.6Q11.6 -75.6 12.8 -73.2M-7.8 -70Q-8.8 -65 -7 -61.6");
      stamp(g, "lambHat", -20, -100, 42, 40, (q) => { fluff(q, [[-10.2, -75.4, 4.8], [-11.4, -81, 5.2], [-7, -86.6, 5.6], [-0.4, -89.2, 6], [6.4, -87.6, 5.6], [11.6, -83, 5], [13.4, -78.2, 3.8], [-4.6, -80.4, 6], [2.4, -82.2, 6.2], [8.4, -80.4, 4.8], [-6, -75.6, 4], [0, -76.6, 4], [5.6, -76.8, 3.8], [10.6, -76.6, 3.4]], { edge: 1.1, curl: 0.75 }); }); /* 羊毛卷帽子 */
      floppy(g, -7.4, -73.4, 2.05 + w - vy * 0.8 - A.run * 0.25 + 0.5 * A.run, false); ramHorn(g, -1.4, -79.6, 0.92, 0.12, false);
    },
    over(g, C, A) {
      const on = A.s.lamb && A.s.lamb.wear > 0.5; if (on) { g.save(); const d = new Path2D("M-13.6 -39Q-15.4 -58 -2 -58.6L9 -58.6Q16.4 -57 15.6 -41L9 -36.4L1.4 -40.6L-5.8 -34.6Z"); g.lineWidth = 2; g.strokeStyle = "#5e1220"; g.stroke(d); g.clip(d); g.drawImage(blanketPic(), -17, -70, BLANKET.w * 0.5, BLANKET.h * 0.5); g.fillStyle = "rgba(30,6,20,0.22)"; g.fillRect(-17, -60, 9, 28); g.restore(); line(g, "#fff1d8", 1.8, "M-13.6 -39v4M-10 -37.4v4M-5.8 -34.6v4M-2 -37.4v4M1.4 -40.6v4M5 -38.6v4M9 -36.4v4M12.4 -38.6v4M15.4 -41v4"); }
      else fluff(g, [[-11, -52.6, 4.6], [-6.6, -49.6, 4.6], [-1, -48.6, 4.4], [10.6, -49.4, 4.4], [13, -53, 3.8]], { edge: 0.9, curl: 0.8 }); /* 毛领 */
      shaded(g, RED, "M-10 -60.6Q1 -54.6 13.2 -60L13.8 -53.4Q2 -48 -10.6 -54.2Z", -4); line(g, "#fff1d8", 1.7, "M-5 -58.8L-5.8 -52.8M8.6 -58.6L9.4 -52.4"); line(g, REDD, 1, "M-10.6 -54.2Q2 -48 13.8 -53.4"); const s = sin(A.an * (3 + A.run * 11)) * (0.12 + 0.35 * A.run); bell(g, 3.4 + s * 2, -48.4, 4.1, s);
    },
    weapon(g, C, tip, pose, an) { const hot = g.shadowBlur > 8; g.shadowBlur = 0; needle(g, tip, hot, an); },
    off(g, C, A, bh) { if (A.s.lamb && A.s.st !== "ko" && A.s.st !== "dead") leash(g, A.s.lamb, bh, A); } } /* 牵着毛线球的线：从身后那只手出去，画在身子后面 */
});
