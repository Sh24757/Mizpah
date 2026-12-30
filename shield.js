// 护盾分两种（竞技场和故事模式共用）：
//  底盾：barrier 里除了叠层以外的部分，由 barrierT 计时，到时间整块消失（六生相、遁地、焚卷等给的盾）
//  叠层：o.layers = [{ v, t }]，塞连斯重击三下全中给的 10%，可以一层层叠；每层各自 5 秒，到时间只消失这一层
const sumL = (o) => (o.layers || []).reduce((s, l) => s + l.v, 0);
export function addLayer(o, v, dur = 5) { (o.layers ||= []).push({ v, t: dur }); o.barrier = (o.barrier || 0) + v; }
// 底盾：取大的（add = true 时直接加上去，比如焚卷）
export function setBase(o, v, dur = 5, add = false) { const L = sumL(o), base = Math.max(0, (o.barrier || 0) - L); o.barrier = L + (add ? base + v : Math.max(base, v)); o.barrierT = dur; }
export function tickShield(o, dt) {
  if (o.barrierT > 0) { o.barrierT -= dt; if (o.barrierT <= 0) { o.barrierT = 0; o.barrier = Math.min(o.barrier || 0, sumL(o)); } } // 底盾到时间：只剩叠层
  else if ((o.barrier || 0) > sumL(o)) o.barrier = sumL(o);
  if (o.layers && o.layers.length) {
    for (const l of o.layers) l.t -= dt;
    const gone = o.layers.filter((l) => l.t <= 0); if (gone.length) { o.layers = o.layers.filter((l) => l.t > 0); o.barrier = Math.max(0, (o.barrier || 0) - gone.reduce((s, l) => s + l.v, 0)); }
  }
}
// 盾挨了 a 点：先扣快到期的那块
export function absorb(o, a) {
  o.barrier = Math.max(0, (o.barrier || 0) - a);
  const parts = (o.layers || []).map((l) => ({ l, t: l.t })), base = Math.max(0, (o.barrier + a) - sumL(o));
  if (base > 0) parts.push({ base: true, v: base, t: o.barrierT || 0 });
  parts.sort((p, q) => p.t - q.t);
  for (const p of parts) { if (a <= 0) break; if (p.base) { a -= Math.min(a, p.v); continue; } const k = Math.min(a, p.l.v); p.l.v -= k; a -= k; }
  if (o.layers) o.layers = o.layers.filter((l) => l.v > 0.01);
  if (o.barrier <= 0) { o.barrier = 0; o.barrierT = 0; o.layers = []; }
}
/* 底盾整块拿掉，叠层留着（乐尼的破魔清掉梅墨写的那层盾） */
export function dropBase(o) { o.barrier = Math.min(o.barrier || 0, sumL(o)); o.barrierT = 0; }
export const layerCount = (o) => (o.layers || []).length;

