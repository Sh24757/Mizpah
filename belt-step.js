/* 忍斗里走了多远（2027-01-01）：脚印、烟尘、纸屑这些按走过的路来掉。左右走看 dx，往里往外走看 fighter.js 记的 zWalk（只有真的在走、真的挪动了才涨，顶着场地边不涨）。
   取大的那个，所以左右走、斜着走跟以前一样多。别的模式没有 zWalk，就只看 dx。a 是那款皮肤自己每帧记的东西 */
export const trod = (o, a, dx) => { const z = o.zWalk || 0, d = Math.max(Math.abs(dx), z - (a.zw ?? z)); a.zw = z; return d; };
