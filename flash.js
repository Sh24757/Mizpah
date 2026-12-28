/* 挨打闪白（2026-12-29 重做）。以前是把画笔的滤镜打开再画人：人身上一两百笔，每一笔都要整屏过一遍滤镜，挨打那几帧特别慢，零件越多的皮肤越卡。
   现在先把人画到一张小画布上，画完整张只过一次滤镜。画出来的样子跟以前一样。
   用法：const f = flashOn(画笔, 亮几倍); 画笔 = f.ctx; … 照常画 …; 画笔 = 原来的; flashOff(画笔, f)
   小画布比屏幕小，左上角在屏幕的哪个像素记在 f.ctx.flashAt：要自己算屏幕位置的（winter-deer-fx.js 的绳子）得把它减掉。 */
let cv = null, pen = null;
export function flashOn(ctx, k) {
  const m = ctx.getTransform(), C = ctx.canvas; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of [[-250, -260], [250, -260], [-250, 140], [250, 140]]) { const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } /* 人连武器、特效大约这么大一块 */
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); const w = Math.max(1, Math.min(C.width, Math.ceil(x1)) - x0), h = Math.max(1, Math.min(C.height, Math.ceil(y1)) - y0);
  if (!cv) { cv = document.createElement("canvas"); cv.width = cv.height = 1; pen = cv.getContext("2d"); } if (cv.width < w) cv.width = w; if (cv.height < h) cv.height = h;
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.globalCompositeOperation = "source-over"; pen.shadowBlur = 0; pen.filter = "none"; pen.setLineDash([]); pen.clearRect(0, 0, w + 1, h + 1);
  pen.save(); pen.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0); pen.globalAlpha = ctx.globalAlpha; for (const q of ["lineCap", "lineJoin", "lineWidth", "miterLimit", "font", "textAlign", "textBaseline"]) pen[q] = ctx[q]; pen.flashAt = [x0, y0];
  return { ctx: pen, x0, y0, w, h, k };
}
export function flashOff(ctx, f) {
  f.ctx.restore(); f.ctx.flashAt = null; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.shadowBlur = 0; ctx.filter = `brightness(${f.k})`; ctx.drawImage(cv, 0, 0, f.w, f.h, f.x0, f.y0, f.w, f.h); ctx.restore();
}
