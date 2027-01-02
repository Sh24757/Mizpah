/* 手机上的大招按键，按皮肤换图案（2027-01-02，站长定的：只有「限定」那一档有，见 开发说明.md「皮肤品质」）。
   图案自己会说话：大招攒到几成，灯就亮到几成，外面那圈也走到几成；好了灯全亮，一蹦一蹦的。按键多大、在哪、怎么按都没动。
   加新的：往 DRAW 里写一个（画在 62 × 62 的格子里），再把皮肤代号加进 controls.js 的 ULT_PICS。controls.js 用到才下载这个文件。 */
import { palOf, glow, drawSheep } from "./yuanxiao-lamps.js?v=1798848859";
const TAU = Math.PI * 2, N = 62, clamp = (v) => Math.max(0, Math.min(1, v));

const DRAW = {
  /* 「元宵」：羊花灯。k 攒了几成，t 时间 */
  yuanxiao(g, k, t) {
    const P = palOf(null), on = k >= 1, hop = on ? Math.abs(Math.sin(t * 5)) * 2.6 : 0;
    drawSheep(g, P, 27.4, 4.6 - hop, { an: t, cord: false, s: 1.32, lit: 0.1 + 1.05 * k * k, gait: on ? "run" : "stand", step: t * 12, happy: on && t % 2.4 < 1.5, blink: !on && t % 3.6 < 0.13 });
    if (!on) { g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(16,11,34,${0.68 - 0.5 * k})`; g.fillRect(0, 0, N, N); g.restore(); } /* 没攒够：灯是暗的 */
    g.save(); g.globalCompositeOperation = "destination-over"; if (on) glow(g, P.lamp[0], 31, 31, 30, 0.7 + 0.18 * Math.sin(t * 6)); g.restore(); return P.lamp;
  }
};

/* cv 按键里的画布，skin 皮肤代号，pct 大招攒了几成（0~1），t 秒 */
export function ultPic(cv, skin, pct, t) {
  const draw = DRAW[skin]; if (!draw) return false; const d = Math.min(3, window.devicePixelRatio || 1); if (cv.width !== N * d) cv.width = cv.height = N * d;
  const g = cv.getContext("2d"), k = clamp(pct); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, N, N); g.lineCap = g.lineJoin = "round"; g.save(); g.beginPath(); g.arc(N / 2, N / 2, 29, 0, TAU); g.clip(); const C = draw(g, k, t); g.restore(); /* 光晕别漏出圆圈 */
  g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.arc(N / 2, N / 2, 28.5, 0, TAU); g.stroke(); if (k > 0.01) { g.strokeStyle = k >= 1 ? C[1] : C[0]; g.beginPath(); g.arc(N / 2, N / 2, 28.5, -TAU / 4, -TAU / 4 + TAU * k); g.stroke(); } /* 外面一圈：攒了几成 */
  return true;
}
