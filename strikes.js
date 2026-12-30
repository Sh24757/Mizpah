// 出招（2026-12-25）：每个角色照手里的武器各打各的。以前所有人共用一套挥剑角度、共用一道半圆弧光，换谁来打都一个样。
// 只管样子：什么时候算打中、打多远、多少伤害都在 fighter.js / game.js 的招式表里，这里一个数都不碰。
// 经典（classic.js）、平滑、像素、优化版（rig.js）、手绘人偶（illustrated-action.js）共用这一份。源王、森林之子的动作是一帧一帧画好的，只借刀光（见 borrowed）；
// 手绘的塞连斯、王者西蒙动作和刀光都是自己画好的，不走这里。剧情里的人没登记，还是原来的挥法。
//
// 一招 = 几个关键姿势，中间补上。时刻 u：0 按下，1 开始算打中（a0），2 打完（a1），3 收完（T）。招式表改快改慢，动作自己跟着走。
// 每一行：[u, 手往哪伸, 伸多远, 武器朝哪, 身子前倾, 往前挪, 往下挪, 步子多大, 后手往哪伸, 后手伸多远, {其它}]
//   角度用度、按画面算：0 正前，90 正下，-90 正上，180 正后。步子是负的 = 换另一只脚在前。后手伸 0 = 垂着不管。
//   其它：ow 后手那把刀朝哪，rot 整个人转，tuck 收腿（跳起来），ws 武器看着多长（1 = 原样），sh 盾往前推多少
// 一招还可以写：hit 第几拍武器正好挥到人身上（不写 = 1）。判定一开始就打中、还会顿一下，所以让这一拍正好落在判定开始的那一刻，停也停在砍到人的姿势上；
//   cut 哪一段有刀光 [从, 到]，flat 横着扫（武器那一栏变成在水平面上转的角度：180 身后、90 朝着看的人、0 身前），two 两只手一起握，
//   skip 从上一刀的收尾接过来时跳过开头几个姿势（那几个是从站姿把剑提起来用的，接招时再走一遍就多绕一截）
import { ribbonFx, popFx } from "./winter-fx.js?v=1798648159";
import { snowArc, emberArc } from "./winter-hare-fx.js?v=1798648159";
import { AUR, auroraArc, auroraSpikes } from "./winter-aurora-fx.js?v=1798648159";
import { garland, wreath } from "./winter-deer-fx.js?v=1798648159";
import { woolArc, stitchRow, yarnTo, popWool } from "./winter-lamb-fx.js?v=1798648159";
import { wheatArc, digUp, inkLine } from "./harvest-yangu-fx.js?v=1798648159";
import { hornThrust, hornCounter, hornBash } from "./newyear-gaoerde-fx.js?v=1798648159";
import { stabPop, fuse, TRIO } from "./newyear-weijie-fx.js?v=1798648159";
import { wickTongue, wickBlade } from "./lantern-fx.js?v=1798648159";
import { petalArc, cutOf } from "./bloom-selians-fx.js?v=1798648159";
import { silkTail, isFoe } from "./newyear-kairi-fx.js?v=1798648159";
import { restHold } from "./holds.js?v=1798648159";

const RAD = Math.PI / 180, TAU = Math.PI * 2, PIV = -25;
export const SHO = [2, -51], SHOB = [-3, -50]; /* 拿武器的肩膀、另一边肩膀 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) * (1 - k);
const mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const go = (p, a, l) => [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];
const rnd = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };

/* ---------- 每个人的招式 ---------- */
const STYLE = {
  /* 乐尼：阔剑。跟塞连斯学的，一板一眼：斜劈、反手上撩、跳起来劈；力气用过头，收尾要晃两下 */
  lenie: {
    l1: { hit: 1.2, cut: [0.6, 1.7], wob: 1, k: [[0.6, -118, 15, -150, -10, -4, 0, 0.35, 120, 14], [1.15, -24, 20, -34, 8, 4, 0, 0.8, 140, 16], [1.65, 42, 19, 56, 17, 11, 0, 1, 155, 18], [2.2, 52, 17, 72, 14, 11, 0, 0.95, 150, 16]] },
    l2: { hit: 1.15, cut: [0.78, 1.7], wob: 1, k: [[0.6, 74, 15, 116, 16, -3, 0, 0.75, 60, 12], [1.15, 10, 20, 18, 6, 5, 0, 0.8, 110, 15], [1.65, -60, 20, -82, -9, 10, -2, 0.6, 150, 18], [2.2, -84, 17, -116, -10, 9, 0, 0.55, 150, 16]] },
    l3: { hit: 1.32, cut: [0.7, 1.8], wob: 1, two: true, k: [[0.4, 60, 12, 100, 14, -3, 0, 0.9], [0.85, -108, 17, -160, -14, 2, -22, 0.4, 0, 0, { tuck: 0.8 }], [1.2, -44, 20, -52, 2, 9, -16, 0.5, 0, 0, { tuck: 0.6 }], [1.7, 44, 19, 50, 26, 16, 0, 1.15], [2.3, 50, 17, 60, 22, 16, 0, 1.1]] },
    skill: { hit: 1.6, cut: [0.6, 1.95], flat: 0.3, two: true, k: [[0.55, 160, 14, 190, -8, -5, 0, 0.6], [1.05, 90, 9, 100, 4, 2, 0, 0.8], [1.6, 0, 20, -8, 18, 12, 0, 1.1], [2.4, -6, 19, -24, 13, 10, 0, 1]] },
    air: { cut: [0.6, 1.9], k: [[0.6, -120, 16, -150, -8, 0, 0, 0.2, 150, 14, { tuck: 0.7 }], [1.3, 0, 20, 0, 12, 0, 0, 0.2, 170, 16, { tuck: 0.8, rot: 150 }], [2, 60, 19, 78, 18, 0, 0, 0.3, 170, 16, { tuck: 0.6, rot: 360 }]] },
    dash: { cut: [1, 1.75], k: [[1, 46, 18, 40, 44, 0, 4, 1.1, 180, 18], [1.4, -12, 21, -22, 26, 7, 3, 1.1, 186, 19], [1.75, -70, 20, -92, 6, 9, 0, 0.8, 176, 17], [2.2, -82, 18, -108, 2, 9, 0, 0.75, 170, 16]] },
    fx: "sword"
  },
  /* 未结：细剑。侧着身子、后手背着，一次出剑连刺三下（正好对上他的三段伤害）；普攻一从上往下点，普攻二从下往上点 */
  weijie: {
    l1: { stab: [-15, 2, 19], ready: [150, 7], deep: 0.95, lean: 9 },
    l2: { stab: [20, 4, -17], ready: [170, 8], deep: 1.25, lean: 16 },
    air: { stab: [58, 44, 30], ready: [-150, 8], deep: 0.2, lean: 20, tuck: 0.7 },
    dash: { stab: [2, 0, -2], ready: [20, 14], deep: 1.25, lean: 34, hold: true },
    l3: { hit: 1.2, cut: [0.9, 1.6], k: [[0.6, 178, 13, 4, -12, -9, 0, 0.7, -8, 20], [1.25, 0, 22, 0, 24, 18, 0, 1.3, 186, 21], [2.1, 0, 22, 0, 24, 19, 0, 1.3, 186, 21]] },
    heavy: { hit: 1.15, cut: [0.95, 1.6], k: [[0.45, 40, 12, -30, 6, -2, 0, 0.6, 60, 12], [0.85, 182, 15, 2, -16, -12, 0, 0.85, -4, 21], [1.2, 0, 22, 0, 28, 22, 0, 1.35, 184, 22], [2.2, 0, 22, 0, 27, 23, 0, 1.35, 184, 22]] },
    fx: "needle"
  },
  /* 塞连斯：双手重剑。从肩后抡下来、拦腰横扫一整圈、举过头顶砸到地上；重击把这三下连起来 */
  selians: {
    l1: { hit: 1.42, cut: [0.8, 1.9], two: true, k: [[0.75, -138, 15, -168, -14, -7, 0, 0.55], [1.25, -52, 18, -62, 2, 2, 0, 0.75], [1.8, 30, 18, 34, 19, 11, 0, 1.05], [2.35, 40, 16, 42, 18, 11, 0, 1.05]] },
    l2: { hit: 1.5, cut: [0.7, 1.9], two: true, flat: 0.3, k: [[0.7, 166, 13, 186, -6, -6, 0, 0.8], [1.2, 100, 9, 108, 4, 0, 0, 0.9], [1.75, 4, 18, -10, 14, 9, 0, 1.1], [2.35, -4, 17, -30, 10, 8, 0, 1.05]] },
    l3: { hit: 1.38, cut: [0.85, 1.85], two: true, slam: 1.7, skip: 1, k: [[0.4, 60, 13, 60, 12, -4, 0, 0.85], [0.85, -100, 19, -176, -16, -2, -9, 0.45, 0, 0, { tuck: 0.25 }], [1.25, -46, 19, -58, 4, 7, -9, 0.6, 0, 0, { tuck: 0.25 }], [1.7, 42, 18, 40, 30, 15, 0, 1.25], [2.45, 44, 17, 42, 29, 15, 0, 1.25]] },
    heavy: ["l1", "l2", "l3"],
    air: { hit: 1.28, cut: [0.6, 1.9], two: true, k: [[0.6, -110, 17, -165, -12, 0, 0, 0.3, 0, 0, { tuck: 0.4 }], [1.3, -20, 19, -20, 8, 4, 0, 0.4, 0, 0, { tuck: 0.5 }], [2, 56, 17, 72, 24, 6, 0, 0.5, 0, 0, { tuck: 0.4 }]] },
    dash: { cut: [1, 1.8], two: true, flat: 0.25, k: [[1, 172, 14, 190, 30, 0, 2, 1], [1.5, 30, 15, 30, 30, 5, 2, 1.1], [2, -2, 19, -16, 24, 6, 2, 1.15]] },
    fx: "great"
  },
  /* 西蒙：弓。站着平射、跪低身子横过弓来射、往后仰着拉满；放完箭，拉弦的手顺势甩开。手指着哪由瞄准决定 */
  ximeng: {
    l1: { bow: { lean: -4, leg: 0.6, pull: 14 } },
    l2: { bow: { lean: 7, leg: 1.2, pull: 13, cant: 0.6, x: 2 } },
    l3: { bow: { lean: -16, leg: 0.95, pull: 19, kick: 6 } },
    air: { bow: { lean: -10, leg: 0.3, pull: 14, tuck: 0.9 } },
    dash: { bow: { lean: -24, leg: 1.4, pull: 12, cant: 0.75 } },
    heavy: { bow: { lean: -22, leg: 0.6, pull: 16, tuck: 0.7, kick: 5 } },
    fx: "bow"
  },
  /* 闲材：一手一把短刀，压着身子近身。右手划下来、左手紧跟着划；下一招两把刀从怀里剪开 */
  xiancai: {
    l1: { hit: 1.02, cut: [0.55, 1.35], cut2: [1.1, 2], k: [[0.55, -116, 13, -100, -4, -5, 0, 0.9, 160, 12, { ow: 200 }], [1.05, -12, 20, 4, 18, 6, 0, 1.15, 232, 13, { ow: 220 }], [1.35, 48, 18, 78, 25, 11, 0, 1.3, 320, 18, { ow: 314 }], [1.9, 86, 13, 128, 28, 14, 0, 1.35, 400, 20, { ow: 422 }], [2.4, 92, 12, 134, 27, 14, 0, 1.35, 408, 19, { ow: 434 }]] },
    l2: { hit: 1.05, cut: [0.6, 1.8], cut2: [0.6, 1.8], k: [[0.6, 48, 9, -16, 26, 2, 0, -1.2, 30, 9, { ow: 24 }], [1.15, -6, 20, -24, 16, 9, 0, -1.2, 24, 19, { ow: 36 }], [1.7, -78, 19, -104, 3, 13, 0, -1.1, 96, 18, { ow: 128 }], [2.3, -88, 17, -118, 3, 13, 0, -1.1, 104, 17, { ow: 136 }]] },
    l3: { hit: 1.4, cut: [0.6, 1.9], cut2: [0.6, 1.9], flat: 0.32, k: [[0.6, 150, 17, 170, 10, -4, 0, 1, -30, 17, { ow: -10 }], [1.2, 60, 15, 60, 18, 6, 0, 1.2, 200, 15, { ow: -120 }], [1.85, 0, 21, -20, 24, 14, 0, 1.3, 180, 19, { ow: -200 }], [2.4, 4, 20, -24, 24, 14, 0, 1.3, 180, 19, { ow: -204 }]] },
    air: { cut: [0.5, 1.9], cut2: [0.5, 1.9], k: [[0.5, 0, 20, 0, 20, 0, 0, 0.2, 180, 20, { ow: 180, tuck: 1 }], [2, 0, 20, 0, 20, 0, 0, 0.2, 180, 20, { ow: 180, tuck: 1, rot: 420 }]] },
    dash: { cut: [1, 1.7], cut2: [1, 1.7], flat: 0.3, k: [[1, 172, 17, 190, 52, 0, 4, 1.2, 190, 17, { ow: -190 }], [1.45, 40, 17, 40, 50, 5, 4, 1.35, -50, 14, { ow: -40 }], [1.8, 6, 21, -16, 48, 6, 4, 1.35, -14, 20, { ow: 20 }], [2.2, 10, 21, -24, 46, 6, 4, 1.35, -18, 20, { ow: 28 }]] },
    heavy: "l3",
    fx: "claw"
  },
  /* 岩心：石剑当锤子用。整块砸到地上、从地里掀起来；石头又重又钝，走的是一格一格的硬角，带着碎石 */
  yanxin: {
    l1: { hit: 1.32, cut: [0.8, 1.75], two: true, slam: 1.65, k: [[0.8, -92, 19, -138, -14, -4, -3, 0.5], [1.2, -34, 20, -36, 6, 4, -3, 0.75], [1.65, 46, 18, 44, 30, 11, 0, 1.25], [1.8, 40, 18, 36, 27, 11, 0, 1.2], [2.35, 44, 18, 43, 29, 11, 0, 1.25]] },
    l2: { hit: 1.32, cut: [0.8, 1.8], two: true, dig: 1.05, k: [[0.8, 128, 19, 152, 20, -7, 0, 1.1], [1.2, 62, 19, 56, 14, 3, 0, 1], [1.75, -48, 20, -52, -14, 12, -2, 0.65], [2.35, -58, 18, -72, -12, 11, 0, 0.6]] },
    l3: { hit: 1.36, cut: [0.8, 1.8], two: true, slam: 1.7, big: 1, skip: 1, k: [[0.35, 70, 12, 80, 16, -3, 0, 1.1], [0.85, -96, 20, -150, -16, 4, -24, 0.5, 0, 0, { tuck: 0.9 }], [1.25, -40, 20, -46, 6, 11, -18, 0.6, 0, 0, { tuck: 0.7 }], [1.7, 46, 18, 46, 32, 18, 0, 1.35], [2.4, 47, 18, 46, 32, 18, 0, 1.35]] },
    heavy: "l3",
    air: { hit: 1.22, cut: [0.6, 1.9], two: true, k: [[0.6, -96, 19, -150, -14, 0, 0, 0.3, 0, 0, { tuck: 0.8 }], [1.2, -20, 20, -24, 10, 3, 0, 0.4, 0, 0, { tuck: 0.6 }], [2, 66, 18, 82, 28, 5, 0, 0.5, 0, 0, { tuck: 0.4 }]] },
    king: { cut: [0.93, 1.85], slam: 1.75, k: [[0.8, -115, 20, -150, 0, -4, 0, 0], [1.02, 30, 22, -40, 0, 4, 0, 0], [1.5, 38, 24, -8, 0, 8, 0, 0], [1.8, 50, 24, 58, 0, 8, 0, 0], [2.4, 52, 24, 62, 0, 8, 0, 0]] }, /* 「源王」皮肤：对着画好的那几帧 */
    dash: { cut: [1, 1.8], two: true, dig: 1.1, k: [[1, 140, 19, 160, 34, 0, 2, 1.1], [1.5, 40, 19, 40, 30, 5, 2, 1.2], [2, -30, 20, -36, 10, 8, 0, 1]] },
    fx: "stone"
  },
  /* 潮琳：玉头短杖，不砍人。点出去、撩起来，像在水里写字；后手跟着舒开。水弹从杖头飞出去 */
  chaolin: {
    l1: { hit: 1.15, cut: [0.62, 1.5], cast: 1, k: [[0.4, 150, 12, 200, -6, -3, 0, 0.35, 20, 13], [0.8, -84, 18, -112, -9, -2, 0, 0.35, 60, 16], [1.2, -4, 21, -6, 10, 6, 0, 0.7, 196, 20], [2.2, 2, 21, 4, 9, 6, 0, 0.7, 200, 20]] },
    l2: { hit: 1.15, cut: [0.7, 1.6], cast: 1, k: [[0.4, 20, 14, 70, 10, 0, 0, 0.5, 170, 16], [0.8, 92, 17, 124, 12, 1, 0, 0.55, 200, 19], [1.25, -18, 21, -34, -6, 6, -1, 0.5, 150, 18], [2.2, -30, 20, -50, -7, 6, 0, 0.5, 150, 18]] },
    fx: "water"
  },
  /* 藤希：藤杖当鞭子抽。手先走、杖头慢半拍，藤条甩出去再收回来；第三下把杖子转成风车，卷起一圈叶子 */
  tengxi: {
    l1: { hit: 1.42, cut: [0.8, 1.8], k: [[0.65, -132, 17, -186, -10, -5, 0, 0.3, 40, 14], [1.1, -40, 20, -112, 6, 4, 0, 0.7, 130, 15], [1.5, 14, 21, -4, 15, 9, 0, 0.95, 172, 19], [2.1, 32, 19, 40, 12, 9, 0, 0.9, 170, 18]] },
    l2: { hit: 1.42, cut: [0.95, 1.8], k: [[0.65, 112, 17, 172, 14, -3, 0, -0.7, 20, 12], [1.1, 36, 20, 104, 8, 4, 0, -0.8, 110, 15], [1.5, -22, 21, 2, -4, 8, -1, -0.7, 160, 18], [2.1, -62, 19, -78, -9, 8, 0, -0.55, 160, 18]] },
    l3: { cut: [0.6, 2], spin: true, k: [[0.6, -20, 17, -120, -6, -2, 0, 0.3, 170, 16], [1, -4, 20, 60, 4, 6, -7, 0.3, 180, 19, { tuck: 0.5 }], [2, 0, 21, 600, 10, 12, -7, 0.3, 190, 20, { tuck: 0.5 }], [2.4, 6, 20, 670, 8, 12, 0, 0.7, 180, 18]] },
    air: { cut: [0.4, 2], spin: true, k: [[0.4, 0, 19, -90, 8, 0, 0, 0.2, 180, 18, { tuck: 0.8 }], [2, 8, 21, 470, 14, 0, 0, 0.2, 190, 19, { tuck: 0.8 }]] },
    child1: { cut: [0.7, 1.8], k: [[0.5, -134, 47, -175, 0, 0, 0, 0], [0.8, -100, 42, -140, 0, 0, 0, 0], [1.05, -12, 43, -70, 0, 0, 0, 0], [1.5, -12, 43, 6, 0, 0, 0, 0], [2.1, 23, 41, 34, 0, 0, 0, 0]] }, /* 「森林之子」皮肤：对着画好的那几帧，手 = 她的杖头 */
    child2: { cut: [0.8, 1.8], k: [[0.5, 41, 41, 150, 0, 0, 0, 0], [0.85, 10, 36, 110, 0, 0, 0, 0], [1.05, -37, 53, 60, 0, 0, 0, 0], [1.5, -37, 53, -34, 0, 0, 0, 0], [2.1, -49, 62, -80, 0, 0, 0, 0]] },
    dash: { cut: [1, 1.8], k: [[1, -150, 18, -190, 34, 0, 2, 1, 170, 18], [1.4, -20, 21, -70, 34, 4, 2, 1.1, 180, 20], [2, 24, 20, 30, 28, 5, 2, 1.1, 185, 20]] },
    heavy: "l3",
    fx: "vine"
  },
  /* 尘洛：杖头当笔，在面前画一个图，画完推出去。普攻一三角、普攻二菱形、第三下八角星 */
  chenluo: {
    l1: { hit: 1.25, glyph: 3 }, l2: { hit: 1.25, glyph: 4 }, l3: { hit: 1.25, glyph: 8 }, air: { hit: 1.25, glyph: 3, tuck: 0.7 }, air2: { hit: 1.25, glyph: 4, tuck: 0.7 },
    dash: { cut: [1, 1.7], k: [[1, 30, 14, -20, 30, 0, 2, 1, 60, 12], [1.35, 0, 21, 0, 32, 5, 2, 1.15, 70, 13], [2, 0, 21, 0, 28, 6, 2, 1.15, 70, 13]] },
    heavy: "l3",
    grab: { hit: 1.12, cut: [0.8, 3], k: [[0.7, 160, 11, -30, -10, -6, 0, 0.6, 70, 13], [1.15, 0, 22, 0, 20, 12, 0, 1.1, 80, 13], [1.8, 0, 22, 0, 20, 13, 0, 1.1, 80, 13], [2.25, 40, 11, -50, 0, 3, 0, 0.6, 60, 12]] },
    fx: "glyph"
  },
  /* 凯里：国王的宽刃弯刀（王剑）。腰板挺直、一只手背在后面，手腕一翻平着划出去，再反手划回来；重击是举刀往前一指 */
  kairi: {
    l1: { hit: 1.3, cut: [0.5, 1.8], flat: 0.36, reach: 5, k: [[0.5, 130, 9, 158, -2, -2, 0, 0.3, 140, 12], [1.1, 40, 14, 70, 3, 4, 0, 0.5, 145, 12], [1.6, -8, 21, -26, 5, 8, 0, 0.65, 150, 13], [2.2, -20, 20, -52, 3, 8, 0, 0.6, 150, 13]] },
    l2: { hit: 1.25, cut: [0.5, 1.8], flat: -0.36, reach: 5, k: [[0.5, -30, 17, 60, 0, 3, 0, 0.5, 140, 12], [0.8, -60, 15, 118, -4, 3, 0, 0.45, 140, 12], [1.2, -14, 19, 40, 2, 7, 0, 0.55, 145, 12], [1.7, 34, 20, -30, 6, 10, 0, 0.7, 150, 13], [2.3, 44, 18, -44, 4, 10, 0, 0.65, 150, 13]] },
    l3: { hit: 1.35, cut: [0.6, 1.9], flat: 0.36, reach: 8, k: [[0.6, 170, 15, 200, -4, -4, 0, 0.3, 40, 12], [1.2, 60, 15, 60, 2, 5, -3, 0.4, 170, 14], [1.8, -20, 21, -60, 4, 12, 0, 0.7, 175, 17], [2.4, -40, 20, -80, 2, 12, 0, 0.65, 170, 16]] },
    heavy: "l3",
    cmd: { cut: [0.9, 3], k: [[0.5, -92, 21, -92, -6, -1, 0, 0.25, 140, 12], [0.95, -92, 21, -94, -6, -1, 0, 0.25, 140, 12], [1.6, -6, 22, -6, 8, 5, 0, 0.75, 150, 13], [2.6, -6, 22, -6, 7, 5, 0, 0.75, 150, 13]] },
    air: { hit: 1.15, cut: [0.4, 1.9], flat: 0.36, reach: 5, k: [[0.4, 160, 16, 200, 4, 0, 0, 0.3, 140, 12, { tuck: 0.5 }], [1.9, -10, 21, -130, 6, 0, 0, 0.4, 150, 13, { tuck: 0.5 }]] },
    dash: { cut: [1, 1.8], flat: 0.3, reach: 5, k: [[1, 150, 12, 170, 22, 0, 1, 1, 150, 13], [1.5, 10, 20, 0, 24, 5, 1, 1.1, 160, 14], [2, -8, 21, -30, 18, 6, 1, 1.05, 160, 14]] },
    fx: "silk"
  },
  /* 高尔德：短矛 + 长盾。躲在盾后面平着捅、举过肩往下扎，第三下拿盾撞；还一矛捅得最深，盾墙收尾顶着盾冲 */
  gaoerde: {
    l1: { hit: 1.15, cut: [0.9, 1.5], k: [[0.7, 172, 13, -4, -5, -7, 0, 0.6, 16, 21], [1.2, 0, 22, 0, 15, 11, 0, 1.15, 24, 21], [1.8, 0, 22, 0, 15, 12, 0, 1.15, 24, 21], [2.4, 120, 9, 0, 6, 6, 0, 0.8, 22, 19]] },
    l2: { hit: 1.15, cut: [0.9, 1.5], k: [[0.7, -148, 15, 16, -8, -6, 0, 0.7, 18, 21], [1.2, -14, 21, 22, 18, 12, 0, 1.2, 40, 20], [1.8, -12, 21, 23, 18, 12, 0, 1.2, 40, 20], [2.4, -120, 12, 12, 2, 6, 0, 0.8, 26, 19]] },
    l3: { hit: 1.22, cut: [0.8, 1.7], bash: true, k: [[0.8, 170, 15, -112, -12, -7, 0, 0.8, 60, 8, { sh: -6 }], [1.3, 178, 18, -128, 20, 15, 0, 1.25, 0, 21, { sh: 13 }], [1.9, 178, 18, -126, 19, 16, 0, 1.25, 0, 21, { sh: 13 }], [2.4, 170, 15, -110, 8, 10, 0, 0.9, 20, 16, { sh: 4 }]] },
    counter: { hit: 1.15, cut: [0.8, 1.7], big: 1, k: [[0.8, 176, 16, -2, -14, -11, 0, 1, 20, 17], [1.2, 0, 22, 0, 26, 21, 0, 1.4, 60, 12], [2, 0, 22, 0, 25, 22, 0, 1.4, 60, 12]] },
    ram: { cut: [0.6, 2.2], bash: true, k: [[0.6, 176, 17, -132, 30, 0, 2, 1.2, 2, 20, { sh: 9 }], [2, 176, 17, -132, 32, 6, 2, 1.3, 2, 21, { sh: 12 }]] },
    air: { hit: 1.15, cut: [0.8, 1.6], k: [[0.7, -120, 16, 40, -6, 0, 0, 0.3, 30, 14, { tuck: 0.6 }], [1.2, 34, 21, 44, 20, 4, 0, 0.4, 30, 14, { tuck: 0.6 }], [2, 34, 21, 44, 20, 4, 0, 0.4, 30, 14, { tuck: 0.6 }]] },
    dash: { cut: [1, 1.8], k: [[1, 160, 12, 0, 30, 0, 2, 1.1, 14, 17], [1.3, 0, 22, 0, 32, 6, 2, 1.3, 20, 17], [2, 0, 22, 0, 30, 7, 2, 1.3, 20, 17]] },
    heavy: "counter",
    fx: "spear"
  },
  /* 岩谷：种了一辈子地，刀也当农具使。第一刀像抡锄头，第二刀像割麦子，第三刀像铲土往上掀；戏刃是把刀藏在身后，忍一口气再拦腰斩出去；止戈举过头顶，一刀到底，砍完人不动 */
  yangu: {
    l1: { hit: 1.2, cut: [0.6, 1.75], two: true, k: [[0.6, -122, 16, -148, -11, -5, 0, 0.45], [1.15, -30, 20, -38, 7, 4, 0, 0.8], [1.7, 40, 19, 50, 21, 11, 0, 1.1], [2.25, 48, 17, 62, 19, 11, 0, 1.05]] },
    l2: { hit: 1.25, cut: [0.6, 1.85], flat: 0.34, k: [[0.6, 158, 14, 196, 12, -4, 1, 0.9, 30, 12], [1.2, 40, 18, 62, 17, 6, 1, 1.05, 130, 14], [1.75, -4, 21, -22, 15, 11, 0, 1.15, 172, 18], [2.3, -12, 19, -44, 12, 11, 0, 1.05, 170, 17]] },
    l3: { hit: 1.2, cut: [0.65, 1.8], two: true, dig: 1.05, k: [[0.6, 104, 18, 138, 20, -5, 1, 1.1], [1.15, 36, 20, 28, 13, 6, 0, 1], [1.75, -56, 20, -66, -8, 11, -2, 0.7], [2.3, -66, 18, -84, -8, 10, 0, 0.65]] },
    air: { hit: 1.15, cut: [0.6, 1.9], two: true, k: [[0.6, -116, 17, -156, -10, 0, 0, 0.3, 0, 0, { tuck: 0.7 }], [1.25, -10, 20, -10, 12, 3, 0, 0.4, 0, 0, { tuck: 0.6 }], [2, 60, 18, 78, 24, 4, 0, 0.5, 0, 0, { tuck: 0.4 }]] },
    dash: { cut: [1, 1.75], flat: 0.24, k: [[1, 168, 15, 188, 46, 0, 4, 1.15, 30, 14], [1.4, 60, 18, 70, 40, 6, 4, 1.25, 150, 15], [1.8, 6, 21, -14, 32, 8, 3, 1.25, 180, 18], [2.2, 4, 20, -26, 28, 8, 2, 1.2, 178, 17]] },
    heavy: { hit: 1.12, cut: [0.94, 1.75], flat: 0.2, long: 1, k: [[0.3, 150, 12, 176, 8, -5, 2, 0.95, 30, 11], [0.86, 160, 13, 190, 17, -8, 4, 1.2, 24, 10], [1.12, 20, 21, 20, 26, 12, 3, 1.35, 150, 16], [1.6, -6, 21, -30, 22, 17, 2, 1.35, 178, 19], [2.3, -8, 20, -38, 20, 17, 2, 1.3, 178, 18]] },
    judge: { hit: 1.18, cut: [0.8, 1.7], two: true, slam: 1.6, still: 1, k: [[0.5, -96, 20, -104, -8, -4, -2, 0.4], [0.88, -98, 21, -112, -10, -5, -3, 0.4], [1.2, -20, 21, -26, 10, 8, 0, 0.9], [1.6, 38, 20, 40, 26, 17, 0, 1.3], [2.65, 39, 19, 42, 26, 17, 0, 1.3]] },
    fx: "reap"
  },
  /* 霍纳：军刀，一步一刀，干净利落。第一刀从肩上斜劈，第二刀反手平着抹过去，第三刀弓步直刺；后手一直背在身后 */
  huona: {
    l1: { hit: 1.18, cut: [0.6, 1.7], k: [[0.55, -106, 17, -130, -5, -3, 0, 0.35, 160, 11], [1.15, -28, 21, -36, 7, 5, 0, 0.8, 166, 12], [1.65, 38, 20, 44, 15, 10, 0, 1, 170, 13], [2.25, 48, 18, 60, 12, 10, 0, 0.95, 168, 12]] },
    l2: { hit: 1.18, cut: [0.6, 1.75], flat: 0.3, k: [[0.6, 150, 14, 188, 12, -3, 0, 0.85, 160, 11], [1.15, 50, 18, 66, 14, 5, 0, 1, 166, 12], [1.7, -2, 21, -16, 12, 10, 0, 1.1, 172, 13], [2.25, -10, 19, -38, 8, 10, 0, 1, 168, 12]] },
    l3: { hit: 1.2, cut: [0.9, 1.6], big: 1, k: [[0.6, 172, 13, 2, -10, -8, 0, 0.7, 160, 12], [1.22, 0, 22, 0, 22, 19, 0, 1.35, 176, 17], [2.1, 0, 22, 0, 22, 20, 0, 1.35, 176, 17]] },
    air: { hit: 1.15, cut: [0.5, 1.85], k: [[0.5, -118, 17, -152, -8, 0, 0, 0.3, 40, 13, { tuck: 0.8 }], [1.2, -8, 21, -12, 10, 3, 0, 0.4, 160, 15, { tuck: 0.7 }], [2, 62, 19, 76, 20, 4, 0, 0.5, 170, 16, { tuck: 0.5 }]] },
    dash: { cut: [1, 1.75], flat: 0.22, k: [[1, 168, 15, 186, 42, 0, 4, 1.15, 160, 14], [1.4, 60, 18, 66, 38, 6, 4, 1.25, 166, 15], [1.8, 6, 21, -14, 30, 8, 3, 1.25, 176, 17], [2.2, 4, 20, -26, 26, 8, 2, 1.2, 174, 16]] },
    /* 插旗：反手从背上抽出来，两手举高，直直往身前的地里一插。横扫：两手攥着杆抡一整圈。站出来：往前跨一大步，把旗举到最高，另一只手张开 */
    heavy: { hit: 1.08, two: true, plant: 1.05, trail: -0.35, k: [[0.42, -122, 16, -108, -9, -5, -2, 0.35], [0.82, -84, 22, -95, -4, 1, -7, 0.35, 0, 0, { tuck: 0.25 }], [1.08, 22, 20, -90, 13, 9, 0, 0.95], [1.5, 40, 17, -90, 17, 12, 0, 1.1], [2.5, 30, 17, -87, 11, 11, 0, 1]] },
    pull: { hit: 1.3, cut: [0.55, 1.95], flat: 0.2, two: true, long: 1, trail: -0.6, k: [[0.5, 170, 15, 206, -6, -5, 0, 0.95], [1.05, 92, 11, 100, 6, 2, 0, 1.05], [1.7, -4, 21, -18, 15, 11, 0, 1.2], [2.4, -14, 19, -62, 7, 10, 0, 1.05]] },
    stand: { hit: 1.12, shout: 1.05, trail: -0.2, k: [[0.5, 64, 14, -72, 12, -6, 3, 0.6, 120, 10], [1.12, -56, 21, -88, -5, 16, 0, 1.25, 168, 18], [1.8, -62, 22, -91, -8, 18, 0, 1.25, 170, 19], [2.6, -60, 21, -90, -5, 17, 0, 1.15, 168, 17]] },
    fx: "saber"
  },
  /* 梅墨：一支齐肩高的大笔，写字就是出招。第一笔是撇，从肩后往斜下带；第二笔反手往上挑；第三笔两手握着横着拉出一长道；落笔举过头顶，整支笔按到地上，墨溅一地 */
  meimo: {
    l1: { hit: 1.18, cut: [0.6, 1.8], k: [[0.6, -124, 16, -158, -8, -4, 0, 0.35, 30, 14], [1.15, -30, 21, -40, 6, 4, 0, 0.75, 120, 13], [1.75, 48, 20, 54, 17, 9, 0, 1, 165, 16], [2.3, 56, 18, 72, 14, 9, 0, 0.95, 160, 15]] },
    l2: { hit: 1.18, cut: [0.6, 1.8], k: [[0.6, 98, 17, 128, 15, -3, 0, 0.9, 40, 12], [1.15, 18, 21, 20, 5, 5, 0, 0.85, 120, 13], [1.75, -58, 21, -66, -7, 9, -2, 0.65, 170, 17], [2.3, -70, 18, -92, -6, 8, 0, 0.6, 165, 15]] },
    l3: { hit: 1.2, cut: [0.65, 1.85], flat: 0.3, two: true, long: 1, k: [[0.6, 160, 14, 196, 8, -5, 0, 0.85], [1.15, 60, 16, 74, 12, 4, 0, 1], [1.8, 2, 21, -20, 18, 12, 0, 1.2], [2.35, -4, 20, -30, 15, 12, 0, 1.15]] },
    air: { hit: 1.15, cut: [0.5, 1.85], k: [[0.5, -118, 17, -160, -8, 0, 0, 0.3, 40, 15, { tuck: 0.8 }], [1.2, -8, 21, -10, 10, 3, 0, 0.4, 160, 16, { tuck: 0.7 }], [2, 62, 19, 74, 20, 4, 0, 0.5, 170, 17, { tuck: 0.5 }]] },
    dash: "l1",
    heavy: { hit: 1.22, cut: [0.8, 1.7], two: true, slam: 1.62, k: [[0.45, -88, 20, -96, -7, -3, -2, 0.35], [0.88, -100, 21, -118, -11, -4, -4, 0.35], [1.22, -18, 21, -22, 12, 8, 0, 0.9], [1.62, 46, 19, 52, 28, 14, 0, 1.25], [2.6, 48, 18, 54, 28, 14, 0, 1.25]] },
    fx: "brush"
  },
  /* 普利斯：缝衣针。一针扎下去，提手把红线抽紧；反过来从下往上挑一针。红线跟着手走，扎过的地方留下针脚 */
  pulis: {
    l1: { hit: 1.12, cut: [0.6, 1.4], pull: 1.45, k: [[0.6, -98, 18, 34, -8, -3, 0, 0.4, 50, 12], [1.15, 22, 20, 46, 18, 8, 0, 1, 90, 11], [1.45, 24, 20, 47, 19, 9, 0, 1, 90, 11], [2.05, -96, 20, -40, -6, 5, 0, 0.6, 70, 13], [2.35, -96, 19, -46, -6, 5, 0, 0.6, 70, 13]] },
    l2: { hit: 1.12, cut: [0.6, 1.4], pull: 1.45, k: [[0.6, 96, 17, -28, 18, -2, 0, -0.9, 40, 11], [1.15, -8, 21, -30, 2, 8, 0, -0.8, 110, 12], [1.45, -10, 21, -31, 1, 9, 0, -0.8, 110, 12], [2.05, 150, 17, -10, -8, 4, 0, -0.6, 80, 13], [2.35, 150, 16, -8, -8, 4, 0, -0.6, 80, 13]] },
    l3: { hit: 1.2, cut: [0.8, 1.6], pull: 1.7, long: 1, k: [[0.45, 80, 12, 10, 12, -2, 0, 0.8, 60, 12], [0.85, 176, 17, 0, -14, -9, 0, 0.8, 10, 14], [1.25, 0, 22, 0, 24, 18, 0, 1.3, 110, 12], [1.7, 0, 22, 0, 24, 18, 0, 1.3, 110, 12], [2.4, -120, 18, -30, -8, 8, 0, 0.7, 60, 14]] },
    heavy: "l3",
    air: { hit: 1.12, cut: [0.5, 1.4], pull: 1.5, k: [[0.5, -90, 18, 60, -6, 0, 0, 0.2, 60, 12, { tuck: 0.6 }], [1.2, 60, 20, 66, 22, 4, 0, 0.3, 60, 12, { tuck: 0.6 }], [2, -70, 19, 10, 0, 2, 0, 0.3, 60, 12, { tuck: 0.6 }]] },
    dash: { cut: [1, 1.6], pull: 1.7, long: 1, k: [[1, 150, 13, 4, 34, 0, 3, 1.1, 170, 16], [1.35, 0, 21, 2, 36, 5, 3, 1.3, 178, 18], [2, 2, 21, 4, 30, 6, 3, 1.3, 178, 18]] },
    fx: "thread"
  },
  /* 喜灵：握着杖身，用弯钩把一团光甩出去。从身后贴着地捞起来一抛、举过头顶往前一扣、转一圈再甩出去；手会跟着瞄准的方向抬高放低（aims）。
     拐杖插在别处时是同样的动作，空着手丢 */
  xiling: {
    l1: { cut: [0.62, 1.7], k: [[0.5, 128, 15, 150, 12, -4, 0, 0.7, -40, 15], [0.78, 74, 19, 78, 6, 0, 0, 0.8, -80, 16], [1.02, 2, 21, -8, -5, 5, 0, 0.9, 165, 18], [1.6, -34, 20, -52, -9, 7, 0, 0.8, 170, 18], [2.2, -40, 18, -58, -7, 5, 0, 0.7, 165, 16]] },
    l2: { cut: [0.6, 1.7], k: [[0.5, -122, 16, -168, -12, -4, 0, -0.5, 30, 15], [0.8, -70, 19, -92, -4, 1, 0, -0.6, 60, 16], [1.02, -8, 21, -4, 8, 6, 0, -0.8, 150, 17], [1.6, 36, 20, 48, 15, 9, 0, -0.85, 175, 18], [2.2, 44, 18, 56, 12, 7, 0, -0.75, 170, 16]] },
    l3: { cut: [0.45, 1.8], spin: 1, k: [[0.3, -30, 18, -170, -4, -3, 0, 0.3, 160, 15], [0.7, -60, 20, 40, -8, 0, -6, 0.3, 190, 18, { tuck: 0.5 }], [1.02, -2, 22, 356, 8, 8, -4, 0.7, 185, 20, { tuck: 0.2 }], [1.6, 10, 21, 384, 13, 13, 0, 1.1, 180, 20], [2.3, 14, 19, 392, 10, 11, 0, 1, 175, 17]] },
    air: { cut: [0.5, 1.7], k: [[0.45, -118, 17, -160, -8, 0, 0, 0.3, 40, 16, { tuck: 0.9 }], [1.02, -4, 21, -4, 8, 3, 0, 0.4, 175, 18, { tuck: 0.8 }], [1.8, 40, 20, 52, 14, 4, 0, 0.4, 185, 19, { tuck: 0.8 }]] },
    dash: "l1", heavy: "l3",
    aims: true, fx: "orb"
  }
};

/* ---------- 整理成好算的样子 ---------- */
const F = ["arm", "r", "w", "lean", "x", "y", "leg", "oa", "or", "ow", "rot", "tuck", "ws", "sh"], ANG = new Set(["arm", "w", "lean", "oa", "ow", "rot"]);
const row = (v) => {
  const o = typeof v[v.length - 1] === "object" ? v[v.length - 1] : {}, q = { u: v[0] };
  F.forEach((n, i) => { const d = i < 9 && typeof v[i + 1] === "number" ? v[i + 1] : o[n] ?? (n === "ws" ? 1 : 0); q[n] = ANG.has(n) ? d * RAD : d; });
  return q;
};
for (const id in STYLE) for (const n in STYLE[id]) { const m = STYLE[id][n]; if (m && m.k) m.k = m.k.map(row); }

const len = (ch) => ch.look === "knight" ? 62 : ch.bladeLen || 40;
/* 站着时手和武器在哪：出招从这里起、收回到这里。十二个人各有各的拿法（holds.js），下面这几个是没登记的人、借刀光的皮肤用的 */
const rest = (arm, r, w, leg, oa, or) => ({ arm: arm * RAD, r, w: w * RAD, lean: 0, x: 0, y: 0, leg, oa: oa * RAD, or, ow: oa * RAD, rot: 0, tuck: 0, ws: 1, sh: 0 });
const REST = { classic: rest(157, 17, 157, 0, 150, 8), rig: rest(6, 19.8, -43, 0.5, 112, 21), knight: rest(27, 21, -74, 0.5, 36, 20), lenie: rest(6, 19.8, -69, 0.5, 112, 21), gaoerde: rest(23, 20.5, 11, 0.5, 100, 20) };
export const restOf = (ch, classic, bare) => restHold(ch, bare) || (classic ? REST.classic : ch.look === "knight" ? REST.knight : REST[ch.id] || REST.rig);

const near = (a, b) => a + Math.round((b - a) / TAU) * TAU; /* 同一个方向里挑离 b 最近的写法，免得多绕一圈 */
function blend(a, b, k, turn) {
  const q = {};
  for (const n of F) q[n] = lerp(turn && ANG.has(n) && n !== "lean" ? near(a[n], b[n]) : a[n], b[n], k);
  if (a.slide || b.slide) q.slide = lerp(a.slide || 0, b.slide || 0, k); /* 喜灵：手从杖头挪到杖身 */
  return q;
}
/* 腿分得越开，胯越低（和 rig.js 的腿一样长） */
const drop = (leg) => { const l = Math.abs(leg); return 26 - Math.max(13 * (Math.cos(0.12 + 0.85 * l) + Math.cos(0.05 + 0.2 * l)), 13 * (Math.cos(0.15 + 0.75 * l) + Math.cos(0.12 + 0.6 * l))); };
export const settle = (q, ground) => { q.drop = ground ? drop(q.leg) * (1 - q.tuck) : 0; return q; };
/* 身体上的一点挪到画面上：先跟着前倾，再跟着翻身、挪动 */
export function spot(q, p) {
  const c = Math.cos(q.lean), s = Math.sin(q.lean), dy = p[1] - PIV; let x = p[0] * c - dy * s, y = p[0] * s + dy * c + PIV;
  if (q.rot) { const a = Math.cos(q.rot), b = Math.sin(q.rot), Y = y + 40, X = x; x = X * a - Y * b; y = X * b + Y * a - 40; }
  return [x + q.x, y + q.y + q.drop];
}
export const handOf = (q) => go(spot(q, SHO), q.arm + q.rot, q.r), handB = (q) => go(spot(q, SHOB), q.oa + q.rot, q.or);
export const tipOf = (q, L) => go(handOf(q), q.w + q.rot, L * q.ws);

function finish(q, m, ground) {
  if (m.flat) { const a = q.w; q.w = Math.atan2(m.flat * Math.sin(a), Math.cos(a)); q.ws = Math.hypot(Math.cos(a), m.flat * Math.sin(a)); q.wr = a;
    if (q.ow) { const b = q.ow; q.ow = Math.atan2(m.flat * Math.sin(b), Math.cos(b)); q.ows = Math.hypot(Math.cos(b), m.flat * Math.sin(b)); } }
  return settle(q, ground);
}
function keyed(m, u) {
  const k = m.k, n = k.length;
  if (u <= k[0].u) return blend(k[0], k[0], 0);
  if (u >= k[n - 1].u) return blend(k[n - 1], k[n - 1], 0);
  let i = 1; while (k[i].u < u) i++;
  const a = k[i - 1], b = k[i], v = (u - a.u) / (b.u - a.u);
  return blend(a, b, i === 1 ? v * (0.55 + 0.45 * v) : i === n - 1 ? out(v) : v);
}

/* 未结：三下刺。每一下手臂伸直再收回一半，身子越压越低 */
const poke = (m, i) => m.stab[i % m.stab.length]; /* 第几下往哪刺；天赋「第四刺」多出来的一下接着用第一个角度 */
function stabs(m, H, t, ground) {
  const n = H.length, d = n > 1 ? H[1] - H[0] : 0.08, i = clamp(H.filter((h) => t >= h).length - 1, 0, n - 1), k = (t - H[i]) / d;
  const e = t < H[0] ? 0 : m.hold ? 1 : k < 0.28 ? out(k / 0.28) : k < 0.62 || i === n - 1 ? 1 : 1 - 0.8 * smooth(clamp((k - 0.62) / 0.38, 0, 1));
  const next = i < n - 1 && k > 0.62 ? smooth(clamp((k - 0.62) / 0.38, 0, 1)) : 0, a = lerp(poke(m, i), poke(m, Math.min(n - 1, i + 1)), next) * RAD, p = clamp((t - H[0]) / (d * n), 0, 1);
  const q = blend(REST.classic, REST.classic, 0);
  q.arm = lerp(near(m.ready[0] * RAD, a), a * 0.8, e); q.r = lerp(m.ready[1], 22, e); q.w = a; q.lean = lerp(-4, m.lean, 0.45 + 0.55 * e) * RAD;
  q.x = lerp(-3, 7 + 6 * p, e * 0.6 + 0.4); q.leg = m.deep * lerp(0.7, 1, p); q.oa = 196 * RAD; q.or = 20; q.tuck = m.tuck || 0;
  return finish(q, m, ground);
}
/* 尘洛：杖头照着图走笔 */
const inkAt = (u) => clamp((u - 0.12) / 0.98, 0, 1);
function corners(n) { /* 多边形的角；八 = 一笔画完的八角星 */
  return Array.from({ length: n + 1 }, (_, i) => -Math.PI / 2 + (i * (n === 8 ? 3 : 1) * TAU) / n);
}
const INK = { 3: corners(3), 4: corners(4), 8: corners(8) };
const ink = (n, p, c, R) => { const A = INK[n], f = p * (A.length - 1), i = Math.min(A.length - 2, Math.floor(f)); return mix(go(c, A[i], R), go(c, A[i + 1], R), f - i); };
function draws(m, u, ground, hold) { /* hold：手到杖头多远 */
  const q = blend(REST.classic, REST.classic, 0), p = inkAt(u), push = smooth(clamp((u - 1.1) / 0.5, 0, 1)), back = 1 - push;
  q.lean = lerp(2, 13, push) * RAD; q.x = lerp(-2, 9, push); q.leg = lerp(0.35, 0.95, push); q.tuck = m.tuck || 0; q.oa = lerp(62, 40, push) * RAD; q.or = 13; q.drop = ground ? drop(q.leg) * (1 - q.tuck) : 0;
  const S = spot(q, SHO), c = [47, -52], to = push > 0 ? mix(ink(m.glyph, p, c, 11), [S[0] + 22 + hold, S[1] - 1], push) : ink(m.glyph, p, c, 11), dx = to[0] - S[0], dy = to[1] - S[1], a = Math.atan2(dy, dx);
  q.r = clamp(Math.hypot(dx, dy) - hold, 9, 22); q.arm = a * lerp(1, 0.6, back) + 0.3 * back; const h = handOf(q); q.w = Math.atan2(to[1] - h[1], to[0] - h[0]); q.ws = 1;
  return q;
}

/* 按时间算 u，再算姿势 */
const phase = (t, a0, a1, T) => t < a0 ? t / Math.max(a0, 1e-3) : t < a1 ? 1 + (t - a0) / Math.max(a1 - a0, 1e-3) : 2 + clamp((t - a1) / Math.max(T - a1, 1e-3), 0, 1);
/* 按下 0 → 砍到人 hit → 打完 2；straight 是反过来算 */
const bend = (u, h) => u <= 1 ? u * h : u <= 2 ? h + (u - 1) * (2 - h) : u, straight = (x, h) => x <= h ? x / h : x <= 2 ? 1 + (x - h) / (2 - h) : x;
const timeAt = (u, a0, a1, T) => u <= 1 ? u * a0 : u <= 2 ? a0 + (u - 1) * (a1 - a0) : a1 + (u - 2) * (T - a1);

const TWIN = { l1: ["l1", "l2"], l2: ["l2", "l3"], l3: ["l2", "l3"], air: ["air", "air2"] };
function pick(S, move, M) {
  if (M && M.twin) return TWIN[move] || TWIN.l1; /* 尘洛：一次普攻画两个图 */
  let n = M && M.grab ? "grab" : M && M.cmd ? "cmd" : M && M.ram ? "ram" : move === "l4" ? (S.l4 ? "l4" : "heavy") : move, m = S[n];
  if (n === "ram" && !m) return null;
  if (!m) m = S.l1;
  while (typeof m === "string") m = S[m];
  return m;
}
export const hasStrike = (ch) => !!(ch && STYLE[ch.id]);
export const STRIKE_SKINS = new Set(["classic", "smooth", "pixel", "optimized", "winter", "hare", "aurora", "deer", "lamb", "harvest", "ram", "firework", "parade", "wick", "bloom"]);
/* 源王（岩心）、森林之子（藤希）的动作是一帧一帧画好的，动作不动，只借这里的石头刀光、藤条。源王每一招画的都是抡起来砸地，刀光也一直用砸地那一下。as：借哪一招，武器算多长 */
const BORROW = { sourceKing: { glow: "#ffb04a", as: () => ["king", 30] }, forestChild: { glow: "#a5e36b", as: (m) => m === "l2" ? ["child2", 10] : m === "l1" || m === "dash" ? ["child1", 10] : [m, 24] } };
export function borrowed(skin, s, rig) {
  const B = BORROW[skin]; if (!B || s.st !== "attack" || !s.M || !hasStrike(s.char)) return null;
  const [move, length] = B.as(s.move), q = strikeOf(s.char, move, s.M, s.t || 0, { ground: s.ground, mem: rig, anim: s.anim, pow: s.empowered || s.pow, len: length, rest: REST.rig });
  return q && { q, C: { glow: B.glow } };
}
/* 站长自己试用的几款（逐帧、立绘、3D）没有自己的刀光，还用以前那道半圆 */
const PLAIN = new Set(["anim", "art", "art3d"]);
export const ownSlash = (ch, skin) => hasStrike(ch) && !PLAIN.has(skin);

/* 这一刻的姿势。没登记、或者没有这一招，返回 null（照原来的画）
   o：ground 站在地上，classic 经典小人，mem 记着上一刻姿势的东西（接招时从手停的地方接着走），anim 时间，shotA 弓（光球）指着哪，bare 喜灵的拐杖不在手上，pow 岩心强化，
      chain 已经按了下一下（坦克用）：砍完不收回站姿，剑停在收尾的地方，下一下直接从那儿起手 */
export function strikeOf(ch, move, M, t, o = {}) {
  const S = STYLE[ch && ch.id]; if (!S || !M) return null;
  let m = pick(S, move, M); if (!m) return null;
  const ground = o.ground !== false, R = o.rest || restOf(ch, o.classic, o.bare), L = o.len || (o.bare ? 10 : len(ch)), mem = o.mem; /* rest：站着时的姿势；len：武器多长（手绘的人和这里的身材不一样，见 illustrated-action.js） */
  let T = M.t || 0.3, a0 = M.a0 ?? 0.08, a1 = M.a1 ?? 0.16, t0 = 0, from = R;
  if (a0 >= T) { a0 = T * 0.32; a1 = T * 0.6; } /* 潮琳在闯关里：招式表没有判定时间 */
  if (mem) { /* 上一刀还没收完就接下一刀：从手停的地方接着走 */
    const key = ch.id + move, an = o.anim || 0;
    if (mem.sk !== key || t < mem.st - 1e-4) { mem.sf = mem.sp && an >= mem.sa && an - mem.sa < 0.12 ? mem.sp : null; mem.sv = mem.sf && mem.sc != null; mem.sk = key; mem.sc = null; }
    mem.st = t; mem.hs = null; if (!o.chain) mem.sc = null; else if (mem.sc == null) mem.sc = t; /* 收到一半才按下一下：就停在那一刻 */ if (mem.sf) from = mem.sf;
  }
  let last = true;
  if (Array.isArray(m)) { /* 塞连斯三连：每一下用普攻里的一招，前一下的收尾接后一下的起手 */
    const H = M.hits || [a0], w = M.win || 0.1; let i = 0; while (i < H.length - 1 && t >= H[i] + w) i++;
    const sub = (j) => S[m[j % m.length]]; t0 = i ? H[i - 1] + w : 0; if (i) { from = sub(i - 1).glyph ? draws(sub(i - 1), 2, ground, o.len || 35) : finish(keyed(sub(i - 1), 2), sub(i - 1), ground); }
    a0 = H[i] - t0; a1 = a0 + w; last = i === H.length - 1; T = last ? T - t0 : a1 + 0.001; m = sub(i);
  }
  const hit = m.hit || 1, beat = (time) => bend(phase(time - t0, a0, a1, T), hit), stop = mem && mem.sc != null ? mem.sc : Infinity;
  const raw = (time) => {
    const tt = time - t0, u = beat(time);
    if (m.stab) { const H = M.hits && M.hits.length > 1 ? M.hits : [a0, a0 + (a1 - a0) / 3, a0 + (a1 - a0) * 2 / 3]; const q = stabs(m, H, time, ground), d = H[1] - H[0], end = H[H.length - 1] + d;
      if (time < H[0]) return tie(from, q, out(clamp(time / Math.max(H[0], 1e-3), 0, 1)), ground);
      return time > end - d * 0.2 ? tie(q, R, smooth(clamp((time - end + d * 0.2) / Math.max(T - end + d * 0.2, 0.05), 0, 1)), ground) : q; }
    if (m.glyph) { const q = draws(m, u, ground, o.len || 35); return u < 0.3 ? tie(from, q, out(u / 0.3), ground) : u > 2.3 ? tie(q, R, smooth((u - 2.3) / 0.7), ground) : q; }
    if (m.bow) return shoot(m.bow, tt, a0, T, o, ground);
    const k0 = m.k[mem && mem.sv && m.skip || 0].u, k1 = m.k[m.k.length - 1].u, f = finish(keyed(m, Math.max(u, k0)), m, ground);
    if (S.aims && o.shotA) lift2(f, u, o.shotA);
    if (u < k0) return tie(from, f, out(u / k0), ground);
    return u > k1 && last && k1 < 3 ? tie(f, R, smooth(clamp(((time > stop ? beat(stop) : u) - k1) / (3 - k1), 0, 1)), ground) : f;
  };
  const at = (time) => ground && !m.bow ? above(raw(time), L) : raw(time), q = at(t), u = beat(t);
  if (m.wob && u > 1.7 && u < 2.9) q.w += Math.sin((u - 1.7) * 13) * 0.2 * (2.9 - u) / 1.2; /* 乐尼：收不住，剑尖晃两下 */
  if (m.two) q.two = true;
  if (m.wob && ground) above(q, L);
  if (mem) { mem.sp = q; mem.sa = o.anim || 0; }
  q.fx = { kind: S.fx, m, at, L, t: t - t0, abs: t, t0, a0, a1, T, u, ground, move, M, pow: !!o.pow, win: o.win, px: !!o.px, time: (x) => t0 + timeAt(straight(x, hit), a0, a1, T) };
  return q;
}
/* 喜灵：出手前后，手和拐杖跟着瞄准的方向抬高、放低；o.shotA 是和身体正前方差多少（往身后丢的只看高低） */
function lift2(q, u, a) {
  const e = Math.abs(a) > Math.PI / 2 ? Math.sign(a) * (Math.PI - Math.abs(a)) : a, k = clamp(e, -1.35, 0.9) * smooth(clamp((u - 0.55) / 0.4, 0, 1)) * (1 - smooth(clamp((u - 1.6) / 0.8, 0, 1)));
  q.arm += k * 0.92; q.w += k; q.lean += k * 0.12;
}
/* 武器不扎进地里：武器越竖着，手越往上提（弯着胳膊划过去），还不够再把武器放平一点 */
function above(q, L) {
  if (q.rot) return q;
  lift(q, SHO, "arm", "r", "w", L * q.ws); if (q.ow) lift(q, SHOB, "oa", "or", "ow", 22 * (q.ows ?? 1)); return q;
}
function lift(q, S0, A, R, W, l) {
  if (l < 4) return; const S = spot(q, S0); let h = go(S, q[A], q[R]), y = h[1] + Math.sin(q[W]) * l + 1.5; if (y <= 0) return;
  const up = Math.min(y * Math.sin(q[W]) ** 2, Math.max(0, h[1] - S[1] - 4));
  if (up > 0) { const x = h[0] - S[0], v = h[1] - S[1] - up; q[A] = near(Math.atan2(v, x), q[A]); q[R] = clamp(Math.hypot(x, v), 4, 22); h = go(S, q[A], q[R]); y = h[1] + Math.sin(q[W]) * l + 1.5; }
  if (y > 0) { const a = Math.asin(clamp((-1.5 - h[1]) / l, -1, 1)); q[W] = Math.cos(q[W]) >= 0 ? near(a, q[W]) : near(Math.PI - a, q[W]); }
}
function tie(a, b, k, ground) { const q = blend(a, b, k, true); q.drop = ground ? drop(q.leg) * (1 - q.tuck) : 0; if (b.ows || a.ows) q.ows = lerp(a.ows ?? 1, b.ows ?? 1, k); return q; }
/* 西蒙拉弓放箭：弓指着 o.shotA */
function shoot(b, t, a0, T, o, ground) {
  const a = o.shotA || 0, back = Math.abs(a) > Math.PI / 2, d = back ? -1 : 1, k = clamp(t / a0, 0, 1), go1 = clamp((t - a0) / 0.09, 0, 1), end = smooth(clamp((t - a0 - 0.16) / Math.max(T - a0 - 0.16, 0.05), 0, 1));
  const q = blend(REST.classic, REST.classic, 0), rec = Math.sin(Math.PI * clamp((t - a0) / 0.16, 0, 1));
  q.lean = (b.lean * d - (b.kick || 0) * rec * d) * RAD * (1 - end); q.x = ((b.x || 0) - (b.kick || 0) * 0.6 * rec) * d; q.leg = lerp(b.leg, 0.5, end); q.tuck = b.tuck || 0;
  q.r = 21; q.w = a - (b.kick ? 0.16 : 0.07) * rec; q.drop = ground ? drop(q.leg) * (1 - q.tuck) : 0;
  const S = spot(q, SHO), up = ((o.aimY ?? -52) + 21 * Math.sin(a) - S[1]) / 21; q.arm = Math.abs(a) < 1.1 && Math.abs(up) < 0.95 ? lerp(Math.asin(up), 0.7, end) - (a - q.w) : q.w; /* 箭总是从离地 52 的地方飞出去：蹲低了就把手抬到那么高 */
  q.pull = t < a0 ? b.pull * out(k) : 0; q.cant = lerp(b.cant || 1, 1, end);
  q.rel = t < a0 ? 0 : go1; q.oa = q.w + Math.PI - 0.25; q.or = 19; /* 拉弦的手在哪由画弓的人算：没放箭时捏着弦，放完往后甩开（甩到这个位置，收招时从这接着走） */
  return q;
}

/* ---------- 特效 ---------- */
let BASE = 1; /* 人本来有多透明（无敌时一闪一闪、岩心恒定时半透明），刀光跟着一起 */
const see = (g, v) => { g.globalAlpha = BASE * clamp(v, 0, 1); };
const poly = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); };
const wave = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) { const m = mix(P[i], P[i + 1], 0.5); g.quadraticCurveTo(P[i][0], P[i][1], m[0], m[1]); } const e = P[P.length - 1]; g.lineTo(e[0], e[1]); };
/* 武器尖从哪走到哪：一串 [手, 尖]，尾巴在前、现在在后。k 是还剩多浓。cut2 = 后手那把刀 */
function track(f, n, cut = f.m.cut, second, fade = 0.13) {
  if (!cut) return null;
  const c0 = f.time(cut[0]), c1 = f.time(cut[1]), end = f.t0 + f.T, life = Math.max(0.05, Math.min(fade, end - c1 - 0.005)), t = f.abs;
  if (t <= c0) return null;
  const k = t <= c1 ? 1 : 1 - (t - c1) / life; if (k <= 0) return null;
  const b = Math.min(t, c1), a = lerp(c0, c1, (1 - k) * 0.6), P = [];
  if (b - a < 1e-3) return null;
  for (let i = 0; i <= n; i++) { const q = f.at(lerp(a, b, i / n)), h = second ? handB(q) : handOf(q); P.push([h, go(h, (second ? q.ow : q.w) + q.rot, second ? 22 * (q.ows ?? 1) : f.L * q.ws)]); }
  return { P, k, p: clamp((t - c0) / (c1 - c0), 0, 1), since: t - c1, c0, c1, low: f.ground ? -1 : 1e9 };
}
/* 扫过的一片：外沿是武器尖走过的路，往尾巴收尖。inner 多宽（0~1，1 到手上），more 比武器尖再伸出去多少 */
function sheet(g, R, inner, more = 0, col, alpha, hard) {
  const n = R.P.length - 1, O = R.P.map(([h, t]) => { const l = Math.hypot(t[0] - h[0], t[1] - h[1]) || 1; const p = mix(h, t, 1 + more / l); p[1] = Math.min(p[1], R.low); return p; });
  const I = R.P.map(([h], i) => mix(O[i], h, inner * Math.pow(i / n, 0.75)));
  see(g, alpha * R.k); g.fillStyle = col; if (hard) poly(g, O); else wave(g, O); const J = I.slice(1).reverse(); g.lineTo(J[0][0], J[0][1]);
  if (hard) for (const p of J) g.lineTo(p[0], p[1]); else for (let i = 1; i < J.length - 1; i++) { const m = mix(J[i], J[i + 1], 0.5); g.quadraticCurveTo(J[i][0], J[i][1], m[0], m[1]); }
  g.closePath(); g.fill();
  return { O, I };
}
const edge = (g, P, from, col, w, alpha) => { const s = P.slice(Math.floor((P.length - 1) * from)); if (s.length < 2) return; see(g, alpha); g.strokeStyle = col; g.lineWidth = w; wave(g, s); g.stroke(); };
/* 两头尖的一条光 */
function lance(g, p, a, l, w, col, alpha, fat = 0.7) { const e = go(p, a, l), m = go(p, a, l * fat), nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2; see(g, alpha); g.fillStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(m[0] + nx * 2, m[1] + ny * 2, e[0], e[1]); g.quadraticCurveTo(m[0] - nx * 2, m[1] - ny * 2, p[0], p[1]); g.fill(); }
const star = (g, p, r, a, col, alpha) => { see(g, alpha); g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const q = go(p, a + i * Math.PI / 4, i % 2 ? r * 0.26 : r); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.closePath(); g.fill(); };
const leaf = (g, p, a, l, col, alpha) => { const e = go(p, a, l), m = mix(p, e, 0.5), nx = -Math.sin(a) * l * 0.36, ny = Math.cos(a) * l * 0.36; see(g, alpha); g.fillStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(m[0] + nx * 1.6, m[1] + ny * 1.6, e[0], e[1]); g.quadraticCurveTo(m[0] - nx * 1.6, m[1] - ny * 1.6, p[0], p[1]); g.fill(); };
/* 尘土：贴着地往两边滚开 */
function dust(g, x, age, life, col, size = 1) { const k = age / life; if (k < 0 || k >= 1) return; g.fillStyle = col; for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, s = (5 + rnd(i) * 6) * size; see(g, (1 - k) * 0.5); g.beginPath(); g.arc(x + d * (6 + (14 + rnd(i + 9) * 26) * out(k)) * size, -s * 0.5 - 7 * k * rnd(i + 3), s * (0.5 + 0.6 * k), 0, 7); g.fill(); } }
/* 碎石：崩起来再掉下去 */
function rocks(g, x, y, age, n, col, col2, pow = 1) {
  const life = 0.42; if (age < 0 || age >= life) return;
  for (let i = 0; i < n; i++) { const vx = (rnd(i) - 0.35) * 210 * pow, vy = -(110 + rnd(i + 5) * 170) * pow, X = x + vx * age, Y = Math.min(-2, y + vy * age + 520 * age * age), s = (2.2 + rnd(i + 11) * 3.4) * Math.min(1.5, pow), a = rnd(i + 2) * 6 + age * 9;
    see(g, Math.min(1, (life - age) * 7)); g.fillStyle = i % 3 ? col : col2; g.beginPath(); for (let j = 0; j < 4; j++) { const q = go([X, Y], a + j * Math.PI / 2 + (j % 2) * 0.4, s * (j % 2 ? 0.75 : 1.1)); j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.closePath(); g.fill(); }
}
/* 地上的裂纹 */
function crack(g, x, age, life, w, col) { const k = 1 - age / life; if (age < 0 || k <= 0) return; const e = out(clamp(age / 0.06, 0, 1)); see(g, k * 0.9); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); for (const [d, y] of [[1, 3], [-0.7, 4], [0.5, 7], [-0.35, 7.5]]) { g.moveTo(x, 1); g.lineTo(x + d * w * 0.35 * e, y * 0.4); g.lineTo(x + d * w * 0.6 * e, y); g.lineTo(x + d * w * e, y * 0.7 + 1); } g.stroke(); }

/* 塞连斯重击第三下：从剑砸到的地方，一排石头往前掀到 far 那么远（判定砸多远就画多远），上面推着一道气浪 */
function quake(g, x0, age, far, C, col = ["#8f8474", "#c9bda6", "#cdbfa8", "#fff4e2", "#ffb98a", "#c23a36"]) {
  const life = 0.42; if (age < 0 || age > life) return; const k = age / life, run = out(clamp(age / 0.16, 0, 1)), end = far + 8, n = 6;
  for (let i = 0; i < n; i++) { const p = i / (n - 1), t0 = p * 0.09, b = age - t0; if (b < 0) continue; const x = lerp(x0 - 6, end - 6, p), h = out(clamp(b / 0.06, 0, 1)) * (1 - smooth(clamp((b - 0.16) / 0.16, 0, 1))), H = (30 - Math.abs(p - 0.35) * 18) * h, w = 8 + rnd(i) * 3;
    see(g, 1); g.fillStyle = col[0]; g.beginPath(); g.moveTo(x - w, 1); g.lineTo(x + 4, -H); g.lineTo(x + w, 1); g.fill(); g.fillStyle = col[1]; g.beginPath(); g.moveTo(x - w, 1); g.lineTo(x + 4, -H); g.lineTo(x, 1); g.fill(); }
  const x = lerp(x0, end, run); g.lineCap = "round";
  for (const [d, c, w, al] of [[0, col[3], 4, 0.95], [-9, col[4], 7, 0.55], [-20, col[5], 9, 0.35]]) { see(g, al * (1 - k)); g.strokeStyle = c; g.lineWidth = w * (1 - k * 0.6); g.beginPath(); g.ellipse(x + d - 12, 0, 14, 46 + 14 * run, 0, -Math.PI / 2, 0); g.stroke(); }
  dust(g, x - 8, age, 0.38, col[2], 1.3);
}
/* 未结突刺：冲过去的时候身后拖几道风 */
function gust(g, f, C) {
  const a = f.abs - f.a0, len = f.a1 - f.a0; if (a < 0 || a > len + 0.12) return; const k = a < len ? 1 : 1 - (a - len) / 0.12, L = Math.min(1, a / 0.08) * 105;
  [[-72, 0.7, 2.6], [-55, 1, 5], [-38, 0.85, 3.4], [-20, 0.6, 2.4]].forEach(([y, l, w], i) => { const x = 4 - (i % 2) * 10; lance(g, [x, y], Math.PI, L * l * (0.85 + 0.15 * Math.sin(f.abs * 60 + i)), w * k * 2, i === 1 ? "#ffffff" : C.glow, 0.6 * k, 0.25); });
  if (f.ground) dust(g, -14, a % 0.2, 0.2, "#cfd8e6", 0.6);
}

const FX = {
  /* 阔剑：一整片弯月，外沿一道亮边 */
  sword: { back(g, f, C) {
    const R = track(f, 22); if (!R) return; const big = f.move === "heavy" || f.move === "l3";
    const { O } = sheet(g, R, 0.6, big ? 16 : 5, C.glow, 0.8); sheet(g, R, 0.26, big ? 16 : 5, "#fff3cd", 0.92); edge(g, O, 0.35, "#ffffff", 2.4, R.k * 0.95);
  }, front(g, f, C) { const m = f.m; if (f.ground && (m === STYLE.lenie.l3)) { const a = f.abs - f.time(1.7), q = f.at(f.time(1.75)), x = tipOf(q, f.L)[0]; dust(g, x, a, 0.26, "#d9c49a", 0.9); if (a >= 0 && a < 0.2) { const k = a / 0.2; see(g, 1 - k); g.strokeStyle = C.glow; g.lineWidth = 3 * (1 - k) + 0.5; g.beginPath(); g.ellipse(x, 0, 12 + 34 * out(k), 3 + 5 * k, 0, 0, 7); g.stroke(); } } } },
  /* 细剑：一下一道直光，尖上一颗小星 */
  needle: { front(g, f, C) {
    const m = f.m;
    if (!m.stab) { const c0 = f.time(m.cut[0]), age = f.abs - c0 - 0.012; if (age < 0) return; const life = 0.17, k = 1 - age / life; if (k <= 0) return; const q = f.at(f.abs), h = handOf(q), a = q.w, l = f.M.rx ? Math.max(40, f.M.rx + 8 - h[0]) : 70;
      lance(g, go(h, a, 2), a, l * Math.min(1, age / 0.03), 13 * k, C.glow, 0.55 * k); lance(g, go(h, a, 8), a, (l - 6) * Math.min(1, age / 0.03), 4.5 * k, "#ffffff", 0.95 * k); star(g, go(h, a, l), 15 * (0.5 + 0.5 * k), 0, "#ffffff", k); for (const s of [-1, 1]) lance(g, go(go(h, a, 26), a + Math.PI / 2, s * 9), a, l * 0.55, 3 * k, C.glow, 0.5 * k); return; }
    const H = f.M.hits && f.M.hits.length > 1 ? f.M.hits : [f.a0, f.a0 + (f.a1 - f.a0) / 3, f.a0 + (f.a1 - f.a0) * 2 / 3];
    H.forEach((h0, i) => { const age = f.abs - h0; if (age < 0 || age > 0.12) return; const k = 1 - age / 0.12, q = f.at(h0 + 0.018), h = handOf(q), a = poke(m, i) * RAD, l = f.L + 14;
      lance(g, go(h, a, 4), a, l, 9 * k, C.glow, 0.6 * k); lance(g, go(h, a, 10), a, l - 8, 3.4 * k, "#ffffff", 0.95 * k); star(g, go(h, a, l + 3), 9 * (0.4 + 0.6 * k), 0.2 * i, "#ffffff", k); });
  } },
  /* 重剑：又宽又厚的一大片，砸地有尘土和裂纹 */
  great: { back(g, f, C) {
    const R = track(f, 24, f.m.cut, false, 0.16); if (!R) return;
    sheet(g, R, 0.8, 6, "#c23a36", 0.42); const { O } = sheet(g, R, 0.6, 6, "#ffb98a", 0.55); sheet(g, R, 0.3, 6, "#fff4e2", 0.85); edge(g, O, 0.3, "#ffffff", 3.4, R.k);
  }, front(g, f, C) { if (!f.ground) return; if (f.m.slam) { const a = f.abs - f.time(f.m.slam), x = tipOf(f.at(f.time(f.m.slam + 0.02)), f.L)[0] - 4; if (f.M.dmgs) quake(g, x, a, f.M.slamRx, C); crack(g, x, a, 0.42, f.M.dmgs ? 58 : 30, "#2b2420"); dust(g, x, a, 0.36, "#cdbfa8", 1.25); rocks(g, x, -4, a, 5, "#8f8474", "#c9bda6", 0.8); } else { const a = f.abs - f.time(1.2), q = f.at(f.abs); dust(g, q.x + 10 - 26 * Math.min(1, a * 3), a, 0.24, "#cdbfa8", 0.6); } } },
  /* 弓：放箭那一下，弓前面荡开一圈气 */
  bow: { front(g, f, C) {
    const age = f.t - f.a0; if (age < 0 || age > 0.16) return; const k = age / 0.16, q = f.at(f.abs), h = handOf(q), a = q.w, big = f.move === "l3" || f.move === "heavy", c = go(h, a, 12 + 26 * out(k));
    g.strokeStyle = C.glow; see(g, (1 - k) * 0.9); g.lineWidth = (big ? 3.4 : 2.2) * (1 - k) + 0.4; g.save(); g.translate(c[0], c[1]); g.rotate(a); g.beginPath(); g.ellipse(0, 0, (big ? 7 : 4.5) * (0.5 + k), (big ? 25 : 16) * (0.45 + 0.7 * k), 0, 0, 7); g.stroke(); g.restore();
    for (let i = 0; i < (big ? 5 : 3); i++) { const s = (i - (big ? 2 : 1)) * 7; lance(g, go(go(h, a, 6 + 20 * k), a + Math.PI / 2, s), a, 24 * (1 - k) + 6, 2.4, i % 2 ? C.glow : "#ffffff", (1 - k) * 0.8); }
  } },
  /* 双短刀：两道细爪印，前一道后一道 */
  claw: { back(g, f, C) {
    for (const [cut, second, col] of [[f.m.cut, false, C.glow], [f.m.cut2, true, C.soft || "#ffd0ae"]]) { const R = track(f, 18, cut, second, 0.15); if (!R) continue; const { O } = sheet(g, R, 0.3, second ? 13 : 4, col, 0.75); edge(g, O, 0.3, "#ffffff", 1.8, R.k * 0.95); if (!second) edge(g, R.P.map(([h, t]) => mix(h, t, 0.66)), 0.4, col, 1.6, R.k * 0.75); }
  } },
  /* 石剑：硬角的一块块，砸地崩石头、掀地带土 */
  stone: { back(g, f, C) {
    const R = track(f, 5, f.m.cut, false, 0.15), glow = f.pow ? "#ffb347" : C.glow; if (!R) return; sheet(g, R, 0.72, 4, "#6b5a40", 0.5, true); const { O, I } = sheet(g, R, 0.4, 4, glow, 0.6, true); see(g, R.k * 0.8); g.strokeStyle = "#fff6df"; g.lineWidth = 2.4; g.lineJoin = "miter"; poly(g, O.slice(1)); g.stroke(); see(g, R.k * 0.45); g.lineWidth = 1.3; g.beginPath(); for (let i = 2; i < O.length; i++) { g.moveTo(O[i][0], O[i][1]); g.lineTo(I[i][0], I[i][1]); } g.stroke(); g.lineJoin = "round";
  }, front(g, f, C) {
    if (!f.ground) return; const m = f.m, pw = (m.big ? 1.3 : 1) * (f.pow ? 1.3 : 1), c2 = f.pow ? "#ffb347" : "#d8ccb4";
    if (m.slam) { const a = f.abs - f.time(m.slam), x = tipOf(f.at(f.time(m.slam)), f.L)[0] - 3; crack(g, x, a, 0.5, 26 * pw, f.pow ? "#ff9a3c" : "#3a3024"); dust(g, x, a, 0.32, "#b9a88a", pw); rocks(g, x, -3, a, m.big || f.pow ? 11 : 7, "#8d8372", c2, pw);
      if (m.big && a >= 0 && a < 0.4) { const h = out(clamp(a / 0.07, 0, 1)) * (1 - smooth(clamp((a - 0.2) / 0.2, 0, 1))); for (const [dx, H, w] of [[16, 26, 8], [30, 17, 7], [-13, 14, 6]]) { see(g, 1); g.fillStyle = "#a09684"; g.beginPath(); g.moveTo(x + dx - w, 1); g.lineTo(x + dx + 2, -H * h * pw); g.lineTo(x + dx + w, 1); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(x + dx - w, 1); g.lineTo(x + dx + 2, -H * h * pw); g.lineTo(x + dx - 1, 1); g.fill(); } } }
    if (m.dig) { const a = f.abs - f.time(m.dig), x = 20 + f.at(f.time(m.dig)).x; dust(g, x, a, 0.28, "#b9a88a", 0.8 * pw); rocks(g, x + 8, -3, a, 8, "#8d8372", c2, 1.05 * pw); }
  } },
  /* 玉杖：一条水带，边上起浪，杖头荡开一圈水纹，甩出几滴水 */
  water: { back(g, f, C) {
    const R = track(f, 28, f.m.cut, false, 0.2); if (!R) return; const T = R.P.map((p) => p[1]), n = T.length - 1, N = T.map((p, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const side = (s, w) => T.map((p, i) => { const k = i / n, d = (w * Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.04)) + 1.3 * Math.sin(i * 1.05 + f.abs * 34) * k) * s; return [p[0] + N[i][0] * d, p[1] + N[i][1] * d]; });
    for (const [w, col, al] of [[6.2, "#2f9a94", 0.5], [4.4, C.glow, 0.8], [1.5, "#eafffa", 0.95]]) { const a = side(1, w), b = side(-1, w * 0.55).reverse(); see(g, al * R.k); g.fillStyle = col; wave(g, a); for (const p of b) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); }
  }, front(g, f, C) {
    const age = f.t - f.a0; if (age < 0 || age > 0.24) return; const k = age / 0.24, p = tipOf(f.at(f.t0 + f.a0 + 0.02), f.L), up = f.move === "l2" ? -1 : 0.15;
    g.strokeStyle = C.glow; for (const d of [0, 0.35]) { const e = clamp(k * 1.35 - d, 0, 1); if (!e) continue; see(g, (1 - e) * 0.95); g.lineWidth = 2.6 * (1 - e) + 0.5; g.beginPath(); g.ellipse(p[0] + 7 + 8 * e, p[1], 4 + 7 * e, 7 + 15 * e, 0, 0, 7); g.stroke(); }
    for (let i = 0; i < 6; i++) { const vx = 60 + rnd(i) * 120, vy = (rnd(i + 4) - 0.6) * 130 + up * 50, X = p[0] + vx * age, Y = p[1] + vy * age + 330 * age * age, s = 1.4 + rnd(i + 7) * 1.7; see(g, 1 - k); g.fillStyle = i % 2 ? "#e4fff9" : C.glow; g.beginPath(); g.arc(X, Y, s, 0, 7); g.fill(); }
  } },
  /* 藤杖：藤条从杖头甩出去，长着叶子；转起来是一圈风 */
  vine: { back(g, f, C) {
    if (f.m.spin) { const R = track(f, 20, f.m.cut, false, 0.2); if (!R) return; const q = f.at(Math.min(f.abs, R.c1)), h = handOf(q), a = q.w, r = f.L + 9;
      see(g, R.k * 0.2); g.fillStyle = C.glow; g.beginPath(); g.arc(h[0], h[1], r + 5, 0, 7); g.fill(); g.lineCap = "round";
      for (const [d, rr, w, col] of [[0, r, 4.4, C.glow], [Math.PI, r, 4.4, C.glow], [0.5, r * 0.74, 2.2, "#f2ffe6"], [Math.PI + 0.5, r * 0.74, 2.2, "#f2ffe6"]]) { see(g, R.k * 0.85); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(h[0], h[1], rr, a + d - 1.35, a + d); g.stroke(); }
      for (let i = 0; i < 7; i++) { const b = i * 0.9 - f.abs * 15, rr = r * (0.9 + rnd(i) * 0.6) + (1 - R.k) * 18; leaf(g, go(h, b, rr), b + 1.9, 6 + rnd(i + 3) * 3.5, i % 2 ? "#7dc25c" : "#cdf2a0", R.k); } return; }
    const R = track(f, 22, f.m.cut, false, 0.16); if (!R) return; sheet(g, R, 0.3, 24 * Math.min(1, R.p * 1.6), C.glow, 0.3);
    /* 藤条：离手越远的一节越慢半拍，看着是软的 */
    const n = 12, W = [], grow = Math.sin(Math.PI * clamp(R.p * 0.62 + 0.08, 0, 1)) * (R.since > 0 ? R.k : 1), now = Math.min(f.abs, R.c1 + 0.03);
    for (let i = 0; i <= n; i++) { const s = i / n, q = f.at(Math.max(R.c0 - 0.02, now - 0.034 * s * s)), h = handOf(q); const p = go(h, q.w + q.rot, f.L - 6 + (30 * grow + 6) * s); if (f.ground) p[1] = Math.min(p[1], -1.5); W.push(p); }
    see(g, Math.min(1, R.k * 1.3)); g.strokeStyle = "#4f8a3c"; g.lineWidth = 3.4; wave(g, W); g.stroke(); g.strokeStyle = "#a5dc78"; g.lineWidth = 1.5; wave(g, W); g.stroke();
    for (let i = 3; i <= n; i += 2) { const p = W[i], b = W[i - 1], a = Math.atan2(p[1] - b[1], p[0] - b[0]); leaf(g, p, a + (i % 4 === 3 ? 0.9 : -0.9), 7.5 + (i === n ? 3 : 0), i % 4 === 3 ? "#7dc25c" : "#c3ee9a", Math.min(1, R.k * 1.3)); }
  }, front(g, f) { if (f.m.spin) return; const a = f.abs - f.time(1.25); if (a < 0 || a > 0.22) return; const k = a / 0.22, p = tipOf(f.at(f.time(1.45)), f.L); for (let i = 0; i < 5; i++) { const X = p[0] + 14 + (30 + rnd(i) * 90) * a * 2, Y = p[1] + (rnd(i + 2) - 0.5) * 120 * a * 2 + 40 * a; leaf(g, [X, Y], i + a * 14, 5 + rnd(i + 6) * 3, i % 2 ? "#8fd06a" : "#d8f5b4", 1 - k); } } },
  /* 金纹：画一个图，画完推出去 */
  glyph: { front(g, f, C) {
    const m = f.m, u = f.u;
    if (m.glyph) { const p = inkAt(u), e = clamp((f.abs - f.time(1.1)) / 0.2, 0, 1); if (p <= 0.02 || e >= 1) return; const c = [47 + 34 * out(e), -52], n = m.glyph, A = INK[n], R = 11 + 15 * out(e), N = A.length - 1, al = 1 - e * e;
      g.save(); g.translate(c[0], c[1]); g.rotate(e * (n === 4 ? 0.8 : 0.5)); g.lineJoin = "miter"; g.lineCap = "round";
      const P = []; for (let i = 0; i <= N; i++) { if (i / N <= p) P.push(go([0, 0], A[i], R)); } if (p < 1) P.push(ink(n, p, [0, 0], R));
      for (const [col, w, a] of [["#b8862c", 5, 0.45], [C.glow, 2.8, 1], ["#fffbe8", 1.2, 1]]) { see(g, a * al); g.strokeStyle = col; g.lineWidth = w; if (P.length > 1) { poly(g, P); if (p >= 1) g.closePath(); g.stroke(); } }
      if (e > 0) { see(g, al * 0.3); g.fillStyle = C.glow; poly(g, P); g.fill(); see(g, al * 0.9); g.strokeStyle = C.glow; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R * 1.22, 0, 7); g.stroke(); for (let i = 0; i < N; i++) { const q = go([0, 0], A[i], R * (1.22 + 0.35 * e)); g.fillStyle = "#fffbe8"; g.fillRect(q[0] - 1.8, q[1] - 1.8, 3.6, 3.6); } }
      g.restore(); return; }
    if (f.M.grab) { const t = f.abs, c0 = f.time(0.9), c1 = f.time(2.2); if (t < c0 || t > c1 + 0.05) return; const inn = clamp((t - c0) / 0.07, 0, 1), back = smooth(clamp((t - f.time(1.8)) / Math.max(0.01, c1 - f.time(1.8)), 0, 1)), q = f.at(t), p = tipOf(q, f.L), r = lerp(lerp(30, 16, out(inn)), 7, back), al = Math.min(1, inn * 2) * (1 - 0.6 * back), x = p[0] + 13 * (1 - back), y = p[1];
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4 * inn + back * 1.6); g.lineJoin = "miter"; for (const [col, w, a] of [["#b8862c", 5, 0.4], [C.glow, 2.6, 1], ["#fffbe8", 1, 1]]) { see(g, al * a); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 4; i++) { const s = (i * Math.PI) / 2, X = (a1, b1) => { const c = Math.cos(s), d = Math.sin(s); return [a1 * c - b1 * d, a1 * d + b1 * c]; }, a2 = X(r, r * 0.35), b2 = X(r, r), c2 = X(r * 0.35, r); g.moveTo(a2[0], a2[1]); g.lineTo(b2[0], b2[1]); g.lineTo(c2[0], c2[1]); } g.stroke(); } see(g, al * 0.8); g.strokeRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6); g.restore();
      for (let i = 0; i < 5; i++) { const s = (t * 3 + i / 5) % 1, o = go([x, y], i * 1.3, 40 * (1 - s) + 6); see(g, al * s); g.fillStyle = "#fff0b8"; g.fillRect(o[0] - 1.5, o[1] - 1.5, 3, 3); } return; }
    const age = f.abs - f.time(m.cut[0]); if (age < 0 || age > 0.2) return; const k = 1 - age / 0.2, h = handOf(f.at(f.abs)); lance(g, go(h, 0, 20), 0, 54, 8 * k, C.glow, 0.6 * k); for (let i = 0; i < 3; i++) { const x = h[0] + 34 + i * 13, r = 6 * k + 2; see(g, k); g.strokeStyle = "#fffbe8"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, h[1] - r); g.lineTo(x + r, h[1]); g.lineTo(x, h[1] + r); g.lineTo(x - r, h[1]); g.closePath(); g.stroke(); }
  } },
  /* 弯刀：两道细长的金弧，尾巴上几点星光 */
  silk: { back(g, f, C) {
    if (f.M.cmd) return; const R = track(f, 18, f.m.cut, false, 0.17); if (!R) return; const more = f.m.reach || 14, gold = "#f3d27a"; const { O } = sheet(g, R, 0.24, more, gold, 0.92); edge(g, O, 0.2, "#fffdf0", 1.7, R.k); const R2 = { ...R, P: R.P.map(([h, t]) => [[h[0], h[1] - 3], [t[0], t[1] - 6]]) }; sheet(g, R2, 0.16, more * 0.35, C.glow, 0.75);
  }, front(g, f, C) {
    if (f.M.cmd) { const a = f.abs - f.time(1.05); if (a < 0) return; const life = Math.max(0.12, f.T - f.a0), k = a / life; if (k >= 1) return; const q = f.at(f.abs), p = tipOf(q, f.L); star(g, p, 13 * (1 - k) + 4, a * 5, "#fff6cf", 1 - k); g.strokeStyle = "#f3d27a"; for (const s of [-0.34, 0, 0.34]) lance(g, go(p, s, 7 + 12 * k), s, 34 * (1 - k) + 12, 4 * (1 - k) + 1, s ? C.glow : "#f3d27a", (1 - k) * 0.95); return; }
    const c1 = f.time(f.m.cut[1]), a = f.abs - f.time(1.15); if (a < 0 || a > 0.24) return; const P = [1.2, 1.4, 1.65].map((u) => { const q = f.at(Math.min(c1, f.time(u))), h = handOf(q); return go(h, q.w + q.rot, f.L * q.ws + (f.m.reach || 14)); }); P.forEach((p, i) => { const k = clamp(1 - Math.abs(a - 0.05 - i * 0.045) / 0.075, 0, 1); if (k > 0) star(g, [p[0] + 2, p[1] - 2], 7 * k, 0.4 * i, "#fffbe0", k); });
  } },
  /* 矛：一条直直的长光，两边带风；盾撞是往前顶开的几道弧 */
  spear: { front(g, f, C) {
    const m = f.m;
    if (m.bash) { const c0 = f.time(1.05), a = f.abs - c0; if (a < 0 || (!f.M.ram && a > 0.2)) return; const q = f.at(f.abs), h = handB(q), x = h[0] + 12, k = f.M.ram ? 1 - smooth(clamp((f.u - 1.8) / 0.6, 0, 1)) : 1 - a / 0.2; if (k <= 0) return;
      for (let i = 0; i < 3; i++) { const e = f.M.ram ? (f.abs * 5 + i / 3) % 1 : clamp(a / 0.2 - i * 0.12, 0, 1); see(g, k * (f.M.ram ? 1 - e : 1) * (0.95 - i * 0.22)); g.strokeStyle = i ? C.glow : "#fff6dc"; g.lineWidth = 4.5 - i; g.beginPath(); g.ellipse(x - 14 + 24 * e + i * 6, h[1] + 4, 15, 33 - i * 5, 0, -1.05, 1.05); g.stroke(); }
      if (f.ground) dust(g, q.x + 8, f.M.ram ? (f.abs % 0.24) : a, 0.24, "#cdbfa8", 0.8); return; }
    const a = f.abs - f.time(m.cut[0]) - 0.008, life = m.big ? 0.2 : 0.14; if (a < 0 || a > life) return; const k = 1 - a / life, q = f.at(f.abs), h = handOf(q), w = q.w + q.rot, tip = f.L + 14, more = m.big ? 34 : 14;
    lance(g, go(h, w, 14), w, tip - 14 + more, (m.big ? 17 : 10) * k, C.glow, 0.55 * k, 0.8); lance(g, go(h, w, tip - 16), w, 16 + more, (m.big ? 8 : 5) * k, "#ffffff", 0.95 * k);
    for (const s of [-1, 1]) lance(g, go(go(h, w, 22 - 10 * (1 - k)), w + Math.PI / 2, s * (m.big ? 11 : 7.5)), w, tip * 0.62, 2.6 * k, "#fff6dc", 0.7 * k);
    const c = go(h, w, tip - 6 + 12 * (1 - k)); g.save(); g.translate(c[0], c[1]); g.rotate(w); see(g, k * 0.85); g.strokeStyle = C.glow; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 3 + 3 * (1 - k), (m.big ? 17 : 10) * (0.5 + 0.7 * (1 - k)), 0, 0, 7); g.stroke(); g.restore();
  } },
  /* 针线：针走一道细光，红线从针眼拖出来，抽紧时绷直，扎过的地方留一排针脚 */
  thread: { back(g, f) { const R = track(f, 12, f.m.cut, false, 0.1); if (R && !f.m.long) { sheet(g, R, 0.22, 2, "#fff4dc", 0.6); } },
    front(g, f) {
      const m = f.m, tp = f.time(m.pull), tin = f.time(1.1), t = f.abs, end = f.t0 + f.T, q = f.at(t), h = handOf(q); if (t < f.time(0.7)) return;
      const qs = f.at(Math.min(t, tp)), hs = handOf(qs), a = qs.w + qs.rot, hit = go(hs, a, f.L), out1 = clamp((end - t) / 0.09, 0, 1);
      /* 针脚：顺着扎进去的方向横着缝一排 */
      if (t >= tin) { const n = m.long ? 5 : 3, k = clamp((t - tin) / 0.05, 0, 1), s = a + Math.PI / 2; g.lineCap = "round"; for (let i = 0; i < n; i++) { if (k * n < i) break; const c = m.long ? go(hs, a, f.L - 26 + i * 13) : go(hit, s, (i - 1) * 9); for (const [d, col, w] of [[1, "#7a1f1c", 3.6], [1, "#ef5b4c", 2.2]]) { see(g, out1); g.strokeStyle = col; g.lineWidth = w; const A = m.long ? Math.PI / 2 : a, p = go(c, A - 0.45, 4.6 * d), r = go(c, A - 0.45 + Math.PI, 4.6 * d), p2 = go(c, A + 0.45 + Math.PI, 4.6 * d), r2 = go(c, A + 0.45, 4.6 * d); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(r[0], r[1]); g.moveTo(p2[0], p2[1]); g.lineTo(r2[0], r2[1]); g.stroke(); } } }
      if (t < tp) { const k = clamp(1 - (t - tin) / 0.09, 0, 1); if (t >= tin) { lance(g, go(hs, a, f.L - 22), a, 40, 6 * k, "#ffffff", k * 0.95); star(g, go(hit, a, 5), 9 * k, 0.4, "#fff4dc", k); } }
      /* 红线：还没抽紧时松松地垂着，抽紧了绷成一条直线 */
      const eye = go(h, q.w + q.rot, 1), to = t >= tin ? hit : go(spot(q, SHOB), 1.2, 16), tight = t < tp ? 0 : smooth(clamp((t - tp) / Math.max(0.03, f.time(2.05) - tp), 0, 1)), L = Math.hypot(to[0] - eye[0], to[1] - eye[1]), sag = (1 - tight) * (16 + L * 0.22), c = [(eye[0] + to[0]) / 2 - 6 * (1 - tight), (eye[1] + to[1]) / 2 + sag];
      for (const [col, w] of [["#7a1f1c", 2.8], ["#ef5b4c", 1.6]]) { see(g, out1); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(eye[0], eye[1]); g.quadraticCurveTo(c[0], c[1], to[0], to[1]); g.stroke(); }
      if (tight > 0.05 && tight < 1) { const p = mix(eye, to, 1 - tight); star(g, p, 5, 0, "#ffd6cf", (1 - tight) * out1); }
    } }
};
/* 岩谷的刀：平常是一道灰白的弧，带点土；真伤的时候（f.pow）刀锋是烧红的，外面一道细细的白 */
FX.reap = {
  back(g, f, C) {
    const big = f.m.long || f.m.still, R = track(f, 22, f.m.cut, false, big ? 0.2 : 0.14); if (!R) return; const more = f.m.still ? 46 : f.m.long ? 26 : 15;
    if (f.pow) { sheet(g, R, big ? 0.6 : 0.5, more, "#b8321e", 0.5); sheet(g, R, 0.3, more, C.glow, 0.85); const { O } = sheet(g, R, 0.12, more, "#fff3dc", 0.95); edge(g, O, 0.25, "#ffffff", big ? 3 : 2, R.k); }
    else { sheet(g, R, 0.5, more, "#8c7a5c", 0.5); const { O } = sheet(g, R, 0.24, more, "#efe4cc", 0.85); edge(g, O, 0.35, "#ffffff", 1.9, R.k * 0.95); }
  },
  front(g, f, C) {
    if (f.pow && f.u < 1 && (f.m.long || f.m.still)) { /* 抬手：气往刀上收 */
      const q = f.at(f.abs), h = handOf(q), a = q.w + q.rot, k = clamp(f.u, 0, 1); for (let i = 0; i < 6; i++) { const s = (f.abs * 2.2 + i / 6) % 1, p = go(go(h, a, f.L * q.ws * (0.25 + 0.13 * i)), -Math.PI / 2, 22 * (1 - s)); see(g, s * k * 0.8); g.fillStyle = i % 2 ? "#fff0d8" : C.glow; g.fillRect(p[0] - 1.2, p[1] - 1.2, 2.4, 2.4); } }
    if (!f.ground) return; const m = f.m;
    if (m.slam) { const a = f.abs - f.time(m.slam), x = tipOf(f.at(f.time(m.slam)), f.L)[0] + 8; crack(g, x, a, 0.5, 40, "#5a2a1a"); dust(g, x, a, 0.34, "#c2ad8a", 1.2); }
    if (m.dig) { const a = f.abs - f.time(m.dig), x = 24 + f.at(f.time(m.dig)).x; dust(g, x, a, 0.24, "#b9a27c", 0.7); rocks(g, x + 6, -3, a, 4, "#8a7352", "#c9b48a", 0.7); }
  }
};
/* 霍纳的军刀：一道细而亮的铁光；刻木上有几道，刀光里就拖几根红丝（f.win，没给就当满的）。第三刀是直刺，枪尖似的一道 */
FX.saber = {
  back(g, f, C) {
    if (f.m.big) return; const R = track(f, 22, f.m.cut, false, f.m.long ? 0.2 : 0.14); if (!R) return; const n = R.P.length - 1, win = f.win ?? 5;
    if (f.m.long) { sheet(g, R, 0.62, 58, "#3a5878", 0.55); sheet(g, R, 0.44, 52, "#ddd4bd", 0.8); const { O } = sheet(g, R, 0.12, 60, "#ff9a72", 0.9); edge(g, O, 0.25, "#fff3e2", 2.6, R.k); for (let j = 0; j < win; j++) { const P = R.P.map(([h], i) => mix(O[i], h, (0.17 + j * 0.055) * Math.pow(i / n, 0.75))); edge(g, P, 0.2 + rnd(j) * 0.2, "#cf4a31", 2.2, R.k * 0.9); } return; } /* 横扫：一整面旗抡过去 */
    sheet(g, R, 0.46, 15, "#5f7592", 0.5); const { O } = sheet(g, R, 0.17, 15, "#e4ebf3", 0.92); edge(g, O, 0.3, "#ffffff", 1.8, R.k);
    for (let j = 0; j < win; j++) { const P = R.P.map(([h], i) => mix(O[i], h, (0.2 + j * 0.075) * Math.pow(i / n, 0.75))); edge(g, P, 0.12 + rnd(j + 5) * 0.3, j % 2 ? C.glow : "#cf4a31", 1.5, R.k * 0.85); }
  },
  front(g, f, C) {
    const m = f.m;
    if (m.plant && f.ground) { const a = f.abs - f.time(m.plant), x = 40; crack(g, x, a, 0.55, 30, "#5a2a1a"); dust(g, x, a, 0.36, "#c2ad8a", 1.15); rocks(g, x, -3, a, 6, "#6b5a48", "#b39a78", 0.9); return; }
    if (m.shout) { const a = f.abs - f.time(m.shout), life = 0.42; if (a < 0 || a > life) return; const k = 1 - a / life, e = out(clamp(a / 0.22, 0, 1)); if (f.ground) dust(g, 14, a, 0.34, "#c2ad8a", 1.2); /* 一圈往外冲的气，带着五道红痕 */
      for (const [c, w, r] of [["#cf4a31", 5, 1], ["#ffd9b8", 2.4, 0.93]]) { see(g, k * 0.95); g.strokeStyle = c; g.lineWidth = w * k + 0.6; g.beginPath(); g.ellipse(8, -44, 124 * e * r, 58 * e * r, 0, 0, 7); g.stroke(); }
      for (let i = 0; i < 10; i++) { const A = i * 0.628 + 0.3, d = 30 + 86 * e; lance(g, [8 + Math.cos(A) * d, -44 + Math.sin(A) * d * 0.5], Math.atan2(Math.sin(A) * 0.5, Math.cos(A)), 26 * k + 4, 5 * k, i % 2 ? C.glow : "#ffe3c8", 0.9 * k); } return; }
    if (!m.big) return; const a = f.abs - f.time(m.cut[0]) - 0.008, life = 0.18; if (a < 0 || a > life) return; const k = 1 - a / life, q = f.at(f.abs), h = handOf(q), w = q.w + q.rot, tip = f.L + 16, win = f.win ?? 5;
    lance(g, go(h, w, 16), w, tip + 12, 15 * k, "#5f7592", 0.5 * k, 0.8); lance(g, go(h, w, tip - 26), w, 46, 7 * k, "#ffffff", 0.95 * k);
    for (let j = 0; j < win; j++) { const s = (j % 2 ? 1 : -1) * (3 + j * 2.1); lance(g, go(go(h, w, 18 + rnd(j) * 14 + 16 * (1 - k)), w + Math.PI / 2, s), w, tip * (0.5 + rnd(j + 3) * 0.3), 2.2 * k, j % 2 ? C.glow : "#cf4a31", 0.85 * k); }
  }
};
/* 梅墨的笔：一道浓墨，外沿一圈淡淡的白边（夜里也看得清），里头几丝飞白；笔尖甩出去的墨点飞得比笔远。落笔用掉了书页（f.pow），墨里带梅红 */
FX.brush = {
  back(g, f, C) {
    const big = !!f.m.slam, R = track(f, 22, f.m.cut, false, big ? 0.24 : 0.17); if (!R) return; const more = big ? 42 : f.m.long ? 38 : 30;
    sheet(g, R, big ? 0.62 : 0.5, more + 3, "#dfe6ff", 0.85); if (f.pow) sheet(g, R, 0.56, more + 1, C.glow, 0.8);
    const { O } = sheet(g, R, big ? 0.54 : 0.42, more, "#1f2338", 0.96); sheet(g, R, 0.16, more, "#3f4a78", 0.8);
    const n = R.P.length - 1; for (let j = 0; j < 4; j++) { const P = R.P.map(([h], i) => mix(O[i], h, (0.08 + j * 0.085) * Math.pow(i / n, 0.75))); edge(g, P, 0.05 + rnd(j + 3) * 0.3, j % 2 ? "#dfe6ff" : "#8f9cd0", 1.1, R.k * 0.65); } /* 飞白 */
  },
  front(g, f, C) {
    const m = f.m, c0 = f.time(1.1), age = f.abs - c0;
    if (age > 0 && age < 0.34 && !m.slam) { const q = f.at(Math.min(f.abs, f.time(1.6))), a = q.w + q.rot, p = go(handOf(q), a, f.L + 18); for (let i = 0; i < 7; i++) { const v = 90 + rnd(i) * 150, d = -0.5 + rnd(i + 4), X = p[0] + (0.75 + 0.25 * rnd(i + 8)) * v * age, Y = Math.min(-1, p[1] + d * v * 0.7 * age + 260 * age * age), s = (1.6 + rnd(i + 12) * 2.6) * (1 - age / 0.4); for (const [col, w] of [["#dfe6ff", 1.3], [i % 3 ? "#1f2338" : f.pow ? C.glow : "#3f4a78", 0]]) { see(g, 1 - age / 0.34); g.fillStyle = col; g.beginPath(); g.ellipse(X, Y, (s + w) * 1.35, s + w, a, 0, 7); g.fill(); } } }
    if (!m.slam || !f.ground) return;
    const a = f.abs - f.time(m.slam), life = 0.5; if (a < 0 || a > life) return; const x = tipOf(f.at(f.time(m.slam)), f.L)[0] + 8, k = 1 - a / life, e = out(clamp(a / 0.1, 0, 1)); /* 一滩墨 */
    for (const [col, w] of [["#dfe6ff", 3], [f.pow ? C.glow : "#8f9cd0", 1.4], ["#1f2338", 0]]) { see(g, k * 1.6); g.fillStyle = col; g.beginPath(); g.ellipse(x, 0, 40 * e + w, 7 * e + w, 0, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, r = 3 + rnd(i) * 4; g.beginPath(); g.ellipse(x + d * (34 + rnd(i + 5) * 34) * e, (rnd(i + 2) - 0.5) * 9, (r + w * 0.7) * e, (r * 0.45 + w * 0.6) * e, 0, 0, 7); g.fill(); } }
    for (let i = 0; i < 9; i++) { const vx = (rnd(i) - 0.45) * 260, vy = -(120 + rnd(i + 6) * 190), X = x + vx * a, Y = Math.min(-2, -4 + vy * a + 560 * a * a), s = 2 + rnd(i + 3) * 3.2; if (Y > -3 && a > 0.1) continue; for (const [col, w] of [["#dfe6ff", 1.3], [f.pow && i % 2 ? C.glow : "#1f2338", 0]]) { see(g, k * 1.6); g.fillStyle = col; g.beginPath(); g.arc(X, Y, s + w, 0, 7); g.fill(); } }
  }
};
/* 冬天皮肤：杖头走过的地方是一条红白糖带，出手炸一朵雪花 */
const CANDY = {
  back(g, f) { const R = track(f, 24, f.m.cut, false, 0.2); if (!R || f.L < 20) return; const { O, I } = sheet(g, R, 0.26, 3, "#bfe9ff", 0.35); ribbonFx(g, O, I, Math.min(1, R.k * 1.2)); },
  front(g, f) { const age = f.abs - f.time(1), life = f.move === "l3" ? 0.3 : 0.22; if (age < 0 || age > life) return; const q0 = f.at(f.time(1.02)), p = tipOf(q0, Math.max(10, f.L)); popFx(g, p[0], p[1], age / life, f.move === "l3" ? 1.1 : 0.75, 0.4); }
};
/* 「雪兔」：前一把胡萝卜扬起一道雪浪，后一把拖一道灯火 */
const HARE = {
  back(g, f) { const S = track(f, 22, f.m.cut2, true, 0.2); if (S) { sheet(g, S, 0.5, 9, "#ff8a3c", 0.32); const { O } = sheet(g, S, 0.26, 9, "#ffb866", 0.7); edge(g, O, 0.3, "#fff3d6", 1.8, S.k); see(g, 1); emberArc(g, O, BASE * S.k, S.k); }
    const R = track(f, 26, f.m.cut, false, 0.2); if (R) { sheet(g, R, 0.62, 3, "#a9cdf5", 0.4); const { O, I } = sheet(g, R, 0.36, 5, "#f2f8ff", 0.92); see(g, 1); snowArc(g, O, I, BASE * R.k, R.k); } }
};
/* 「极光」：剑走过的地方挂一片光，里紫、中青、外绿，外沿一根根光柱；跳劈砸到地上冒一排冰刺 */
const AURORA = {
  back(g, f) { const R = track(f, 26, f.m.cut, false, 0.24); if (!R) return; const m = f.move === "heavy" || f.move === "l3" ? 18 : 8; g.globalCompositeOperation = "lighter"; sheet(g, R, 0.84, m, AUR[2], 0.42); sheet(g, R, 0.56, m, AUR[1], 0.4); g.globalCompositeOperation = "source-over"; const { O, I } = sheet(g, R, 0.24, m, AUR[0], 0.78); edge(g, O, 0.3, "#ffffff", 2.4, R.k); see(g, 1); auroraArc(g, O, I, BASE * R.k, R.k, f.abs); },
  front(g, f) { if (!f.ground || f.m !== STYLE.lenie.l3) return; const x = tipOf(f.at(f.time(1.75)), f.L)[0]; see(g, 1); auroraSpikes(g, x - 6, f.abs - f.time(1.7), f.move === "heavy" ? 1.15 : 0.9); }
};
/* 「鹿铃」：藤条换成一串挂着红果、铃铛的松枝；第三下连杖转成一个松枝花环 */
const DEER = {
  back(g, f) {
    if (f.m.spin) { const R = track(f, 20, f.m.cut, false, 0.2); if (!R) return; const q = f.at(Math.min(f.abs, R.c1)), h = handOf(q); see(g, 1); wreath(g, h[0], h[1], f.L + 9, q.w, R.k, f.abs); return; }
    const R = track(f, 22, f.m.cut, false, 0.16); if (!R) return; sheet(g, R, 0.3, 24 * Math.min(1, R.p * 1.6), "#fff0cf", 0.34); const { O } = sheet(g, R, 0.12, 24 * Math.min(1, R.p * 1.6), "#ffffff", 0.3); edge(g, O, 0.35, "#fffaf0", 1.6, R.k);
    const n = 11, W = [], grow = Math.sin(Math.PI * clamp(R.p * 0.62 + 0.08, 0, 1)) * (R.since > 0 ? R.k : 1), now = Math.min(f.abs, R.c1 + 0.03); for (let i = 0; i <= n; i++) { const s = i / n, q = f.at(Math.max(R.c0 - 0.02, now - 0.034 * s * s)), h = handOf(q), p = go(h, q.w + q.rot, f.L - 6 + (30 * grow + 6) * s); if (f.ground) p[1] = Math.min(p[1], -2.5); W.push(p); } /* 跟藤条一样：离手越远的一节越慢半拍 */
    see(g, 1); garland(g, W, Math.min(1, R.k * 1.3), f.abs);
  }
};
/* 「暖绒」：大毛衣针拖着一条羊毛和红毛线扎下去，尖上炸一团毛，扎过的地方织出一排针脚；抽针的时候毛线绷直 */
const LAMB = {
  back(g, f) { const R = track(f, 18, f.m.cut, false, 0.16); if (!R || f.m.long) return; sheet(g, R, 0.34, 4, "#ffe9c8", 0.42); const { O } = sheet(g, R, 0.16, 4, "#fffdf6", 0.8); see(g, 1); woolArc(g, O, R.k, R.k); },
  front(g, f) {
    const m = f.m, tp = f.time(m.pull), tin = f.time(1.1), t = f.abs, end = f.t0 + f.T, q = f.at(t), h = handOf(q); if (t < f.time(0.7)) return;
    const qs = f.at(Math.min(t, tp)), hs = handOf(qs), a = qs.w + qs.rot, hit = go(hs, a, f.L), left = clamp((end - t) / 0.09, 0, 1); see(g, 1);
    if (t >= tin) { const k = clamp((t - tin) / 0.07, 0, 1); if (m.long) stitchRow(g, go(hs, a, f.L - 24), a, 8, k, left, 8); else stitchRow(g, go(hit, a + Math.PI / 2, -11), a + Math.PI / 2, 4, k, left, 7); see(g, 1); if (t < tp) lance(g, go(hs, a, f.L - 24), a, 44, 9 * clamp(1 - (t - tin) / 0.1, 0, 1), "#fffaf0", 0.95 * clamp(1 - (t - tin) / 0.1, 0, 1)); see(g, 1); popWool(g, ...go(hit, a, 4), (t - tin) / 0.24, m.long ? 1.25 : 0.9); }
    const eye = go(h, q.w + q.rot, 8), to = t >= tin ? hit : go(spot(q, SHOB), 1.2, 16), tight = t < tp ? 0 : smooth(clamp((t - tp) / Math.max(0.03, f.time(2.05) - tp), 0, 1)), L = Math.hypot(to[0] - eye[0], to[1] - eye[1]); see(g, 1); yarnTo(g, eye, to, (1 - tight) * (20 + L * 0.3), 2.5, left, -t * 40);
  }
};
/* 「守岁」：矛尖卷出两道羊角似的弯光；还一矛是羊头跟着矛冲出去（存得越多越大）；盾撞是羊头从门板里探出来一顶。盾墙收尾那一冲，整头大公羊在 newyear-gaoerde-fx.js 里画 */
const RAM = {
  front(g, f) {
    const m = f.m; see(g, 1); if (f.M.ram) return;
    if (m.bash) { const a = f.abs - f.time(0.95); if (a < 0 || a > 0.3) return; const h = handB(f.at(f.abs)); hornBash(g, h[0] + 8, h[1] + 4, a / 0.3); if (f.ground) dust(g, h[0], a, 0.26, "#cdbfa8", 0.9); return; }
    const a = f.abs - f.time(m.cut[0]) - 0.008, life = m.big ? 0.24 : 0.17; if (a < 0 || a > life) return; const q = f.at(f.abs), pow = clamp(((f.M.fix || 0) - 16) / 40, 0, 1); if (m.big) hornCounter(g, handOf(q), q.w + q.rot, f.L, a / life, pow); hornThrust(g, handOf(q), q.w + q.rot, f.L, 1 - a / life, m.big, pow);
  }
};
/* 「拜年队」：弯刀后面拖一条大红绸，滚着金边；举刀号令还是原来的金星 */
const BANNER = {
  back(g, f, C) { if (f.M.cmd) return; const R = track(f, 20, f.m.cut, false, 0.2); if (!R) return; const more = f.m.reach || 14, foe = isFoe(C); sheet(g, R, 0.36, more, foe ? "#301a62" : "#8e1218", 0.6); const { O } = sheet(g, R, 0.24, more, foe ? "#6a48c0" : "#e2352a", 0.95); sheet(g, R, 0.07, more, "#ffd35a", 0.95); edge(g, O, 0.25, "#fff6cf", 1.6, R.k); see(g, 1); silkTail(g, O, R.k, f.abs, foe); },
  front(g, f, C) { FX.silk.front(g, f, { ...C, glow: "#ff8a4a" }); }
};
/* 「烟花」：仙女棒点出去三下，尖上「砰、砰、砰」红、金、蓝各炸一朵；重击是一道火窜出去，尽头炸一朵大的 */
const POPS = {
  front(g, f) {
    const m = f.m; see(g, 1);
    if (!m.stab) { const age = f.abs - f.time(m.cut[0]) - 0.012, q = f.at(f.abs), h = handOf(q), l = f.M.rx ? Math.max(40, f.M.rx + 8 - h[0]) : 70; if (age < 0 || age > 0.34) return; const e = go(h, q.w, l * Math.min(1, age / 0.04)); fuse(g, e[0], e[1], q.w, l * 0.9, 1 - age / 0.22, TRIO[0], 1.6); if (age > 0.03) stabPop(g, e[0], e[1], q.w, 1, (age - 0.03) / 0.31, 1.7); return; }
    const H = f.M.hits && f.M.hits.length > 1 ? f.M.hits : [f.a0, f.a0 + (f.a1 - f.a0) / 3, f.a0 + (f.a1 - f.a0) * 2 / 3];
    H.forEach((h0, i) => { const age = f.abs - h0; if (age < 0 || age > 0.24) return; const q = f.at(h0 + 0.018), h = handOf(q), a = poke(m, i) * RAD, e = go(h, a, f.L + 14); if (age < 0.12) fuse(g, e[0], e[1], a, f.L * 0.85, 1 - age / 0.12, TRIO[i % 3]); see(g, 1); stabPop(g, e[0], e[1], a, i, age / 0.24); });
  }
};
/* 「灯芯」：点出去三下，一下一道火舌；重击是一整条火窜出去，尽头烫出一个没合上的圈 */
const WICKS = {
  front(g, f) {
    const m = f.m; see(g, 1);
    if (!m.stab) { const age = f.abs - f.time(m.cut[0]) - 0.012, q = f.at(f.abs), h = handOf(q), l = f.M.rx ? Math.max(40, f.M.rx + 8 - h[0]) : 70; if (age < 0 || age > 0.26) return; const e = go(h, q.w, 6); wickBlade(g, e[0], e[1], q.w, l - 6, age, 0.26); return; }
    const H = f.M.hits && f.M.hits.length > 1 ? f.M.hits : [f.a0, f.a0 + (f.a1 - f.a0) / 3, f.a0 + (f.a1 - f.a0) * 2 / 3];
    H.forEach((h0, i) => { const age = f.abs - h0; if (age < 0 || age > 0.15) return; const q = f.at(h0 + 0.018), h = handOf(q), a = poke(m, i) * RAD, e = go(h, a, 8); wickTongue(g, e[0], e[1], a, f.L + 8, 1 - age / 0.15, i); });
  }
};
/* 「花开」：重剑划过的地方是一道花瓣，外沿一路开着花。重击三下是三种花：蓝的、黄的、红的。砸地冒出来的花在 bloom-selians-fx.js（rowFx） */
const PETALS = {
  back(g, f, C) {
    const R = track(f, 24, f.m.cut, false, 0.17), S = STYLE.selians, big = !!f.m.slam, hv = f.move === "heavy", c = cutOf(C), n = hv ? (f.m === S.l1 ? 2 : f.m === S.l2 ? 3 : 0) : f.m === S.l2 ? 1 : 0; if (!R) return;
    sheet(g, R, 0.74, 7, c[0], 0.42); const { O } = sheet(g, R, 0.5, 7, c[1], 0.78); sheet(g, R, 0.2, 7, c[2], 0.95); edge(g, O, 0.3, "#ffffff", 2.8, R.k * 0.95); see(g, 1); petalArc(g, C, O, R.k, f.abs, n, big);
  },
  front(g, f, C) { if (!f.ground) return; if (f.m.slam) { const a = f.abs - f.time(f.m.slam), x = tipOf(f.at(f.time(f.m.slam + 0.02)), f.L)[0] - 4; if (f.M.dmgs) { const c = cutOf(C); quake(g, x, a, f.M.slamRx, C, ["#66794f", "#a9c07c", "#c9d3b4", c[2], c[1], c[0]]); } crack(g, x, a, 0.42, f.M.dmgs ? 58 : 30, "#33402c"); dust(g, x, a, 0.34, "#c9d3b4", 1.1); } else { const a = f.abs - f.time(1.2), q = f.at(f.abs); dust(g, q.x + 10 - 26 * Math.min(1, a * 3), a, 0.24, "#c9d3b4", 0.55); } }
};
/* 「丰年」：刀走过的地方是一片麦浪；第三刀铲出红薯；戏刃是木匠弹墨线，线多长刀就打多远（f.M.rx） */
const GRAIN = {
  back(g, f) {
    const big = f.m.long || f.m.still, R = track(f, 24, f.m.cut, false, big ? 0.2 : 0.16); if (!R) return; const more = f.m.still ? 40 : f.m.long ? 22 : 13, C = f.pow ? ["#d8361a", "#ff8a34", "#fff0b0"] : ["#e8902a", "#f6bc3c", "#fff2b8"];
    sheet(g, R, 0.62, more, C[0], 0.42); const { O, I } = sheet(g, R, 0.38, more, C[1], 0.8); sheet(g, R, 0.13, more, C[2], 0.95); edge(g, O, 0.35, "#ffffff", 2, R.k * 0.95); see(g, 1); wheatArc(g, O, I, BASE * Math.min(1, R.k * 1.3), R.k, f.abs, f.pow);
  },
  front(g, f) {
    if (f.m.long) { see(g, 1); inkLine(g, f.t / Math.max(f.a0, 0.01), f.t - f.a0, handOf(f.at(f.abs)), f.M.rx || 108, f.abs); } if (!f.ground) return; const m = f.m;
    if (m.slam) { const a = f.abs - f.time(m.slam), x = tipOf(f.at(f.time(m.slam)), f.L)[0] + 6; crack(g, x, a, 0.5, 40, "#5a3216"); dust(g, x, a, 0.34, "#e2c178", 1.2); }
    if (m.dig) { const a = f.abs - f.time(m.dig), x = 24 + f.at(f.time(m.dig)).x; dust(g, x, a, 0.24, "#a8824e", 0.8); see(g, 1); digUp(g, x + 8, a); }
  }
};
FX.orb = {
  /* 光球：弯钩走过的地方留一道暖光，出手那一下炸开一圈光、几点小光往前溅 */
  back(g, f, C) { const R = track(f, 18, f.m.cut, false, 0.16); if (!R || f.L < 20) return; sheet(g, R, 0.42, 3, "#ffb84a", 0.4); const { O } = sheet(g, R, 0.22, 3, C.glow, 0.85); edge(g, O, 0.35, "#fffdf0", 2, R.k); },
  front(g, f, C) {
    const age = f.abs - f.time(1), life = f.move === "l3" ? 0.24 : 0.18; if (age < 0 || age > life) return;
    const k = age / life, q0 = f.at(f.time(1.02)), a = q0.w, p = tipOf(q0, Math.max(10, f.L)), big = f.move === "l3" ? 1.35 : 1;
    star(g, go(p, a, 5), 15 * big * (1 - k) + 2, 0.4 + k, "#fffbe6", 1 - k); see(g, (1 - k) * 0.95); g.strokeStyle = C.glow; g.lineWidth = 3 * (1 - k) + 0.5;
    g.beginPath(); g.arc(p[0], p[1], (6 + 17 * out(k)) * big, 0, 7); g.stroke();
    for (let i = 0; i < 5; i++) { const b = a + (rnd(i) - 0.5) * 1.7, d = (14 + rnd(i + 3) * 26) * out(k) * big; see(g, 1 - k); g.fillStyle = i % 2 ? "#fff4c8" : C.glow; g.beginPath(); g.arc(p[0] + Math.cos(b) * d, p[1] + Math.sin(b) * d, 2.4 * (1 - k * 0.6), 0, 7); g.fill(); }
  }
};
/* 画特效。坐标：脚底 0、朝右（和身体一样）。back = 在人后面（刀光），front = 在人前面（火花、碎石、线） */
export function strikeFx(g, layer, q, C) {
  const f = q && q.fx, e = f && FX[f.kind], wind = !!(f && f.M.rush) && layer === "back"; if (!e || (!e[layer] && !wind)) return;
  g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.shadowBlur = 0; BASE = g.globalAlpha;
  const E = C.th === "winter" && f.kind === "orb" ? CANDY : C.th === "hare" && f.kind === "claw" ? HARE : C.th === "aurora" && f.kind === "sword" ? AURORA : C.th === "deer" && f.kind === "vine" ? DEER : C.th === "lamb" && f.kind === "thread" ? LAMB : C.th === "harvest" && f.kind === "reap" ? GRAIN : C.th === "ram" && f.kind === "spear" ? RAM : C.th === "firework" && f.kind === "needle" ? POPS : C.th === "wick" && f.kind === "needle" ? WICKS : C.th === "parade" && f.kind === "silk" ? BANNER : C.th === "bloom" && f.kind === "great" ? PETALS : e; if (wind) { gust(g, f, C); see(g, 1); } if (E[layer]) E[layer](g, f, C); g.restore();
}
