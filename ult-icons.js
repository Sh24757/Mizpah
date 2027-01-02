/* 手机上的大招按键，按皮肤换图案（2027-01-02，站长定的：只有「限定」那一档有，见 开发说明.md「皮肤品质」）。
   图案自己会说话：大招攒到几成，图案就亮到几成（「元宵」的灯、「货郎」黑板上的字……），外面那圈也走到几成；好了全亮，一蹦一蹦的。按键多大、在哪、怎么按都没动。
   加新的：往 DRAW 里写一个（画在 62 × 62 的格子里），再把皮肤代号加进 controls.js 的 ULT_PICS。controls.js 用到才下载这个文件。 */
import { palOf, glow, drawSheep } from "./yuanxiao-lamps.js?v=1798852592";
import { snowball, snowHead, topHat, stripes, flake } from "./winter-candy.js?v=1798852592";
import { palOf as stagePal, puppet } from "./shadow-puppets.js?v=1798852592";
import { palOf as stallPal, drawBird, fill, line, dot } from "./peddler-wares.js?v=1798852592";
const TAU = Math.PI * 2, N = 62, clamp = (v) => Math.max(0, Math.min(1, v));

const DRAW = {
  /* 「元宵」：羊花灯。k 攒了几成，t 时间 */
  yuanxiao(g, k, t) {
    const P = palOf(null), on = k >= 1, hop = on ? Math.abs(Math.sin(t * 5)) * 2.6 : 0;
    drawSheep(g, P, 27.4, 4.6 - hop, { an: t, cord: false, s: 1.32, lit: 0.1 + 1.05 * k * k, gait: on ? "run" : "stand", step: t * 12, happy: on && t % 2.4 < 1.5, blink: !on && t % 3.6 < 0.13 });
    if (!on) { g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(16,11,34,${0.68 - 0.5 * k})`; g.fillRect(0, 0, N, N); g.restore(); } /* 没攒够：灯是暗的 */
    g.save(); g.globalCompositeOperation = "destination-over"; if (on) glow(g, P.lamp[0], 31, 31, 30, 0.7 + 0.18 * Math.sin(t * 6)); g.restore(); return P.lamp;
  },
  /* 「货郎」：小黑板上写一个「学」，粉笔写到哪就是攒到哪；八哥先蹲在上面打盹，好了叼着上课铃摇 */
  peddler(g, k, t) {
    const P = stallPal(null), on = k >= 1, hop = on ? Math.abs(Math.sin(t * 5)) * 2 : 0; g.translate(30, 39 - hop); g.scale(0.84, 0.84); g.rotate(on ? 0.05 * Math.sin(t * 10) : 0);
    fill(g, P.line, "M-23 -15.5h46v34h-46z"); fill(g, P.wood[0], "M-21.6 -14.1h43.2v31.2h-43.2z"); line(g, P.wood[1], 1.2, "M-21 -13.4h42"); fill(g, P.board, "M-18.6 -11.2h37.2v25.4h-37.2z");
    g.font = "bold 24px 'Kaiti SC','KaiTi','STKaiti','Songti SC','Noto Serif SC',serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = P.chalk; const a = g.globalAlpha; g.globalAlpha = a * 0.2; g.fillText("学", 0, 2); g.globalAlpha = a; const X = -14 + 28 * k; g.save(); g.beginPath(); g.rect(-19, -12, X + 19, 27); g.clip(); g.fillText("学", 0, 2); g.restore();
    if (!on && k > 0.02) { g.save(); g.translate(X, 2 + 5 * Math.sin(t * 7)); g.rotate(0.6); fill(g, P.line, "M-2.4 -6h4.8v11h-4.8z"); fill(g, P.chalk, "M-1.5 -5.1h3v9.2h-3z"); g.restore(); }
    drawBird(g, P, on ? 1 : -3, -14.6, { s: 1.02, tilt: on ? 0.2 * Math.sin(t * 11) : 0.16, hold: on ? "bell" : null, blink: !on && (k < 0.5 || t % 3 < 0.14), fluff: !on && k < 0.5 ? 0.35 : 0, beak: on && t % 1.2 < 0.4 ? 0.6 : 0 });
    if (!on) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(16,11,34,${0.5 - 0.42 * k})`; g.fillRect(0, 0, 999, 999); g.restore(); }
    g.save(); g.globalCompositeOperation = "destination-over"; if (on) glow(g, P.glow[0], 0, -2, 32, 0.75 + 0.16 * Math.sin(t * 6)); g.restore(); void dot; return P.glow;
  },
  /* 「皮影戏」：一块亮幕。攒一点亮一点，每两成走出来一个小皮影人，好了梅墨自己上场亮相 */
  shadow(g, k, t) {
    const P = stagePal(null), on = k >= 1, lit = 0.12 + 0.88 * k * k; g.translate(31, 33); g.fillStyle = P.line; g.fillRect(-26, -19, 52, 36); g.fillStyle = P.red[0]; g.fillRect(-24.6, -17.6, 49.2, 33.2); g.fillStyle = "#2a1712"; g.fillRect(-22, -15, 44, 28);
    g.save(); g.beginPath(); g.rect(-22, -15, 44, 28); g.clip(); const A = g.globalAlpha; g.globalAlpha = A * lit; const G = g.createRadialGradient(0, -2, 2, 0, -2, 30); G.addColorStop(0, "#ffffff"); G.addColorStop(0.5, P.cloth); G.addColorStop(1, P.lamp[1]); g.fillStyle = G; g.fillRect(-22, -15, 44, 28); g.globalAlpha = A;
    ["kairi", "feier", "xiling", "huona", "luoyin"].forEach((id, i) => { const u = Math.max(0, Math.min(1, (k - 0.16 * (i + 1)) * 8)); if (u <= 0) return; puppet(g, P, id, [-17.5, 17.5, -10, 10.4, -3][i] * (on ? 1 : 1), 12 - Math.abs(Math.sin(t * 3 + i)) * 1.4, on && i === 4 ? 0 : 0.3, { sx: i % 2 ? -1 : 1, a: u, flat: true, rot: 0.05 * Math.sin(t * 2.4 + i) }); }); if (on) puppet(g, P, "meimo", 1, 12 - Math.abs(Math.sin(t * 5)) * 2.4, 0.5, { flat: true, rot: 0.08 * Math.sin(t * 5) }); g.restore();
    for (const m of [-1, 1]) { g.fillStyle = P.line; g.fillRect(m * 25.4 - 2, -22, 4, 42); g.fillStyle = P.bamboo[0]; g.fillRect(m * 25.4 - 1.1, -21, 2.2, 40); } g.save(); g.globalCompositeOperation = "destination-over"; glow(g, P.lamp[0], 0, -2, 33, 0.9 * k * k + (on ? 0.1 * Math.sin(t * 6) : 0)); g.restore(); return P.lamp;
  },
  /* 「糖霜」：一颗雪花球，攒一点就堆一点雪人：肚子、胸口、脑袋、礼帽；好了里头下大雪，雪人笑得直抖 */
  winter(g, k, t) {
    const on = k >= 1, sh = on ? Math.sin(t * 22) * 0.9 * (t % 1.6 < 0.5 ? 1 : 0.25) : 0; g.translate(31 + sh, 29); const part = (a, b) => { const u = clamp((k - a) / (b - a)); return u * u * (3 - 2 * u); }, G = g.createRadialGradient(0, -3, 2, 0, 0, 22); G.addColorStop(0, on ? "#5b86c8" : "#33507f"); G.addColorStop(1, on ? "#27407a" : "#18264c");
    for (const [c, d] of [["#3a1626", "M-17 15L17 15L21 27.4L-21 27.4Z"], ["#c23f3f", "M-15.6 16.4L15.6 16.4L19 26L-19 26Z"], ["#8f2b38", "M-15.6 16.4L-9 16.4L-11 26L-19 26Z"], ["#ffd34d", "M-17.4 20.4L17.4 20.4L18.2 23L-18.2 23Z"]]) { g.fillStyle = c; g.fill(new Path2D(d)); } g.fillStyle = "#dff0ff"; g.beginPath(); g.arc(0, 0, 22.4, 0, TAU); g.fill(); g.fillStyle = G; g.beginPath(); g.arc(0, 0, 20.6, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, 20.6, 0, TAU); g.clip(); g.fillStyle = "#cfe3f4"; g.beginPath(); g.ellipse(0, 20 - 3 * k, 24, 7 + 3 * k, 0, 0, TAU); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(2, 21 - 3 * k, 23, 6.4 + 3 * k, 0, 0, TAU); g.fill();
    g.save(); g.translate(0, 15.4); const z = 0.315, hop = on ? Math.abs(Math.sin(t * 9)) * 1.4 : 0, a = part(0.02, 0.28), b = part(0.3, 0.55), c = part(0.57, 0.8), h = part(0.82, 0.97); g.translate(0, -hop); g.scale(z, z); snowball(g, 0.5, -19.6, 20 * a, 0, true); snowball(g, 0.8, -44.6, 15 * b, 0, true); if (c > 0.02) { g.save(); g.translate(2, -62); g.scale(c, c); g.rotate(on ? -0.12 + 0.07 * Math.sin(t * 18) : 0); g.translate(-2, 62); snowHead(g, t, on ? 1 : 0, 0); if (h > 0.02) { g.globalAlpha *= h; stripes(g, "#2f7a4c", "#e2403f"); g.translate(0, -16 * (1 - h)); topHat(g, on ? 0.3 * Math.abs(Math.sin(t * 9)) : 0); } g.restore(); } g.restore();
    for (let i = 0, n = 5 + Math.round(13 * k); i < n; i++) { const r = ((i * 0.618) % 1), p = (t * (on ? 0.9 : 0.22) * (0.7 + 0.6 * r) + i * 0.37) % 1, X = (r - 0.5) * 38 + Math.sin(t * (on ? 5 : 1.4) + i * 2) * (on ? 7 : 2), Y = -21 + 40 * p; if (i % 4 === 0) flake(g, X, Y, 2.6, t + i, 0.9, "#ffffff", 0.9); else { g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.arc(X, Y, 0.7 + 0.6 * r, 0, TAU); g.fill(); } } g.restore();
    g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 17, Math.PI * 1.08, Math.PI * 1.4); g.stroke(); g.beginPath(); g.arc(0, 0, 17, Math.PI * 1.46, Math.PI * 1.52); g.stroke(); if (!on) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(16,11,34,${0.42 - 0.34 * k})`; g.fillRect(0, 0, 999, 999); g.restore(); }
    g.save(); g.globalCompositeOperation = "destination-over"; if (on) glow(g, "#bfe4ff", 0, 0, 33, 0.7 + 0.16 * Math.sin(t * 6)); g.restore(); return ["#8fd0f4", "#ffe9a8"];
  }
};

/* cv 按键里的画布，skin 皮肤代号，pct 大招攒了几成（0~1），t 秒 */
export function ultPic(cv, skin, pct, t) {
  const draw = DRAW[skin]; if (!draw) return false; const d = Math.min(3, window.devicePixelRatio || 1); if (cv.width !== N * d) cv.width = cv.height = N * d;
  const g = cv.getContext("2d"), k = clamp(pct); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, N, N); g.lineCap = g.lineJoin = "round"; g.save(); g.beginPath(); g.arc(N / 2, N / 2, 29, 0, TAU); g.clip(); const C = draw(g, k, t); g.restore(); /* 光晕别漏出圆圈 */
  g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.arc(N / 2, N / 2, 28.5, 0, TAU); g.stroke(); if (k > 0.01) { g.strokeStyle = k >= 1 ? C[1] : C[0]; g.beginPath(); g.arc(N / 2, N / 2, 28.5, -TAU / 4, -TAU / 4 + TAU * k); g.stroke(); } /* 外面一圈：攒了几成 */
  return true;
}
