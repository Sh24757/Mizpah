// 拿武器的姿势（2026-12-25）：站着、跑、跳的时候手里的家伙怎么拿，十二个人各拿各的。以前全员共用一套：经典都拖在身后，平滑、像素、优化版都斜举在身前。
// 只管样子，不碰判定。经典（classic.js）、平滑、像素、优化版（rig.js）共用这一份；手绘皮肤是一张一张画好的，不走这里。出招（strikes.js）从这里起手、收招也回到这里。
//
// 一个姿势（坐标按画面算：脚底 0，朝右，往下是正；角度：0 正前，90 正下，-90 正上，180 正后）：
//   hand 拿武器的手在哪  w 武器朝哪  off 另一只手在哪（不写 = 自然垂着）  two 两只手一起握（grip 后手离前手多远）  lean 身子前倾  leg 步子  y 往下沉多少
//   tail 手后面还露出多长一截杆  behind 武器画在身后，over 压在肩甲上面  stow 武器不在手上，背在身上（写背在哪）  pin 手钉在画面上不跟着呼吸动（拄着地的）  tip 武器尖贴着地拖
//   dash 闪避时武器改成朝哪  ow 后手那把刀朝哪  pull 弓拉开多少  string 后手捏着弦  thread 普利斯两手之间牵着红线
// m：b 呼吸（-1~1）、an 时间、ph 跑步的步子（弧度）、sn = sin(ph)、up 跳起来时 1 往上 -1 往下掉
import { SHO, SHOB, spot, settle, handOf } from "./strikes.js?v=1798912574";
import { skinOf } from "./skins.js?v=1798912574";

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const wob = (m, a, f) => Math.sin(m.an * f) * a;

const YX0 = { fear: 0, hot: 0, run: 0, step: 0, act: null }; /* 「元宵」：还没开始记的时候 */
const CD0 = { act: null, lol: 0, ball: 10, dance: 0, L: { form: 0, big: 0, led: 0, hide: 0, run: 1, mv: 0, step: 0, fall: 0 } }; /* 「糖霜」：同上 */
const DR0 = { act: null, sit: false, star: 0, front: -1, L: { form: 0, big: 0, led: 0, hide: 0, run: 1, mv: 0, step: 0, fall: 0 } }; /* 「鹿铃」：同上 */
const SH0 = { act: null, poseT: 0, L: { form: 0, big: 0, led: 0, run: 1, step: 0, fall: 0 } }; /* 「皮影戏」：同上 */
const STAR0 = { run: 1, step: 0, sit: 0, pull: 0, act: null }; /* 「追星」：同上 */
const KITE0 = { run: 1, step: 0, sit: 0, high: 0, act: null }; /* 「纸鸢」：同上 */
const BOX0 = { run: 1, step: 0, push: 0, blind: 0, act: null }; /* 「纸箱骑士」：同上 */
const LAVA0 = { run: 1, step: 0, sit: 0, act: null }; /* 「熔岩」：同上 */
const HAR0 = { run: 1, step: 0, sit: 0, act: null }; /* 「丰年」：同上 */
const KOI0 = { run: 1, step: 0, sit: 0, hush: 0, act: null }; /* 「锦鲤」：还没开始记的时候 */
const ez = (k) => k * k * (3 - 2 * k), PDL = { form: 0, big: 0, led: 0, hang: 0 }, PD0 = { carry: 0, run: 1, step: 0, sit: 0, bend: 0, act: null, L: PDL }; /* 「货郎」：还没开始记的时候、出招起手收手的时候（拿着秤杆的架势） */
const HOLD = {
  /* 乐尼：跟塞连斯学的中段架势，两只手握着；剑有点沉，剑尖一直晃。跑起来扛在肩上，跳起来举过头顶准备劈 */
  lenie: {
    idle: (m) => ({ hand: [18, -37], w: -58 + wob(m, 4, 2.7) + wob(m, 2, 6.1), two: true, lean: 5, leg: 0.6 }),
    run: (m) => ({ hand: [15, -43 + m.sn], w: -146 + m.sn * 4, off: [-13 - m.sn * 9, -35], lean: 12 }),
    jump: (m) => ({ hand: [5, -72], w: -128 - m.up * 14, two: true, lean: -4, tuck: 0.5 })
  },
  /* 未结：击剑的预备式，剑尖平平指着对手，后手扬在脑后。跑起来把细剑竖在肩前，手背在身后 */
  weijie: {
    idle: (m) => ({ hand: [21, -45], w: -9 + wob(m, 1.5, 2.2), off: [-20, -63], lean: 3, leg: 0.85 }),
    run: (m) => ({ hand: [22, -42 + m.sn * 0.8], w: -84 + m.sn * 3, dash: -14, off: [-13, -36], lean: 14 }),
    jump: (m) => ({ hand: [19, -40], w: 56 - m.up * 16, off: [-19, -64], lean: 12, tuck: 0.35 })
  },
  /* 塞连斯：重剑拄在身前，两手搭在剑柄上。跑起来是重甲冲锋，剑端平了指着前面；跳起来把剑拖到肩后 */
  selians: {
    idle: () => ({ hand: [21, -59], w: 92, two: true, lean: 0, leg: 0.5, pin: true }),
    run: (m) => ({ hand: [13, -36 + m.sn], w: 9 + m.sn * 3, two: true, grip: 9, lean: 19 }),
    jump: (m) => ({ hand: [-2, -70], w: -158 - m.up * 8, two: true, lean: -8, tuck: 0.3 })
  },
  /* 西蒙：弓垂在身侧，另一只手搭在背后的箭袋上，随时抽箭。跑起来弓压低，跳起来朝下搭好箭 */
  ximeng: {
    idle: (m) => ({ hand: [17, -35], w: 28 + wob(m, 1.5, 1.7), off: [-13, -66], lean: 2, leg: 0.5 }),
    run: (m) => ({ hand: [16, -34 + m.sn], w: 62 + m.sn * 4, off: [-11 - m.sn * 11, -37], lean: 17 }),
    jump: (m) => ({ hand: [21, -41], w: 26 - m.up * 8, string: true, pull: 9, lean: 6, tuck: 0.6 })
  },
  /* 闲材：压低身子，一把刀横在脸前，一把反握在腰后。跑起来两把刀往后拖，跳起来像翅膀一样张开 */
  xiancai: {
    idle: (m) => ({ hand: [19, -47], w: -148 + wob(m, 2, 2.4), off: [-18, -37], ow: 165, lean: 17, leg: 1.05 }),
    run: (m) => ({ hand: [-17, -42 + m.sn], w: 192 + m.sn * 4, off: [-24, -52 - m.sn], ow: 170, lean: 33 }),
    jump: (m) => ({ hand: [20, -60], w: -48 + m.up * 10, off: [-22, -61], ow: -132 - m.up * 10, lean: 10, tuck: 1 })
  },
  /* 闲材的「飞帖」：薄刃还是原来的拿法。跳起来改成托着纸鹤。m.ft 是 feitie-fx.js 每帧记的 */
  "xiancai-feitie": {
    idle: (m) => { const Z = (m.ft && m.ft.L) || { hide: 0, led: 0, big: 0, form: 0 }; if (Z.hide > 0.5) return { hand: [12, -40], w: -120, off: [-12, -36], ow: 150, lean: 22, leg: 0.8 }; if (Z.big > 0.5) return { hand: [18, -46], w: -140, off: [-16, -38], ow: 160, lean: 12, leg: 0.9 }; return { hand: [18, -46 + m.b * 0.4], w: -146 + wob(m, 2, 2.2), off: [-17, -37], ow: 164, lean: 16, leg: 1 }; },
    run: (m) => { const Z = (m.ft && m.ft.L) || { led: 0 }; if (Z.led > 0.5) return { hand: [-14, -40], w: 180, off: [-20, -48], ow: 160, lean: 28 }; return { hand: [-16, -42 + m.sn], w: 190 + m.sn * 4, off: [-23, -51 - m.sn], ow: 168, lean: 32 }; },
    jump: (m) => ({ hand: [16, -62], w: -70, off: [-14, -60], ow: -110, lean: 6, tuck: 0 })
  },
  /* 岩心：石剑太沉，剑尖就搁在脚前的地上，一只手搭着剑柄，另一只拳头叉着腰（以前扛在肩上，把肩甲和脸都挡住了）。跑起来在地上拖出火星，跳起来抡到脑后 */
  yanxin: {
    idle: () => ({ hand: [18, -36], w: 57, off: [-16, -38], pin: true, lean: -1, leg: 0.7 }),
    run: (m) => ({ hand: [-12, -34 + m.sn], w: 135, tip: true, off: [16 + m.sn * 5, -40], lean: 21 }),
    jump: (m) => ({ hand: [-15, -55], w: -136 - m.up * 10, off: [16, -47 + m.up * 3], behind: true, lean: -6, tuck: 0.4 })
  },
  /* 岩心的「熔岩」：站着、跑、跳跟他原来一样。走路把石剑扛在肩上；跑起来拖在身后（tip 是贴地贴多少，走到跑慢慢放下来）；
     小动作要用前手的时候，石剑先插在地上（plant：剑柄停在哪，脚底是 0），插身后的画在人后面。m.lava 是 lava-yanxin-fx.js 每帧记的（lava-yanxin-moves.js） */
  "yanxin-lava": {
    idle: (m) => { const y = m.lava || LAVA0, c = y.act, s = ez(y.sit), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], k = c ? c.w : 0, e = ez(k), lean = c ? -1 + (c.lean + 1) * e : -1, leg = 0.7 * (1 - s), H = [18, -36], off = c && c.off ? mix([-16, -38], c.off, e) : [-16, -38], q = { hand: H, w: 57, off, pin: true, lean, leg, y: 17.5 * s }; if (m.lava) y.lean = lean * RAD; if (!c || !c.plant) return q;
      const back = c.plant === "back", at = back ? [-17, -39] : [21, -41], w = back ? 107 : 88, u = ez(Math.min(1, k * 2)), v = ez(Math.max(0, k * 2 - 1)); q.w = 57 + (w - 57) * u; q.behind = back && u > 0.5; q.hand = mix(H, at, u); q.hand[1] -= 6 * Math.sin(Math.PI * u); if (v > 0) { q.plant = at; q.hand = mix(at, c.hand, v); } return q; },
    run: (m) => { const y = m.lava || LAVA0, r = y.run, s = Math.sin(y.step), b = Math.abs(s), mix = (a, c) => a + (c - a) * r, lean = mix(5, 21); if (m.lava) y.lean = lean * RAD; return { hand: [mix(11, -12), mix(-44 + b * 1.4, -34 + s)], w: mix(203 - b * 4, 137), tip: r, drag: false, off: [mix(-10 - s * 8, 16 + s * 5), mix(-34 - b * 1.4, -40)], lean }; },
    jump: (m) => { if (m.lava) m.lava.lean = -6 * RAD; return { hand: [-15, -55], w: -136 - m.up * 10, off: [16, -47 + m.up * 3], behind: true, lean: -6, tuck: 0.4 }; }
  },
  /* 潮琳：玉杖往前斜着端在身前（不挡脸），另一只手垂在披风边上。跑起来杖拖在身后像一条水纹，跳起来两手舒开 */
  chaolin: {
    idle: (m) => ({ hand: [21, -41 + m.b * 0.6], w: -66 + wob(m, 2, 1.6), off: [-14, -36], tail: 22, lean: 1, leg: 0.35 }),
    run: (m) => ({ hand: [-15, -44], w: -163 + wob(m, 5, 5), off: [18, -46 + m.sn * 2], tail: 14, lean: 13 }),
    jump: (m) => ({ hand: [20, -60], w: -46 - m.up * 12, off: [-24, -53], tail: 14, lean: 4, tuck: 0.4 })
  },
  /* 藤希：闲不住，藤杖横在肩膀后头，两只手一左一右搭在上面，身子一颠一颠。跑起来把杖举过头顶晃，跳起来像吊在藤上 */
  tengxi: {
    idle: (m) => ({ hand: [17, -57], stow: [6, -58], w: -173 + wob(m, 4, 2.5), off: [-17, -60], tail: 27, behind: true, lean: -2 + wob(m, 2, 2.5), leg: 0.35, y: 1.4 + Math.abs(Math.sin(m.an * 5)) * -1.4 }),
    run: (m) => ({ hand: [20, -62 + m.sn], w: -66 + m.sn * 17, off: [-16, -44 + m.sn * 3], tail: 17, lean: 11 }),
    jump: (m) => ({ hand: [9, -72], w: -86 + wob(m, 6, 4), off: [-17, -42 + m.up * 5], tail: 26, lean: -9, tuck: 0.9 }),
    /* 踩在云上（m.c 是 cloud.js 算的）：停着时杖横在肩后，左右晃着找平衡；滑起来侧身压低，杖拖在身后当舵，另一只手指着前头；往上冲时缩着，往下掉时两手扬起来。两只脚一直踩在云上，不跑步 */
    cloud: (m) => {
      const { v, air, up, sq } = m.c, k = smooth(Math.max(0, Math.min(1, Math.max(v * 1.25, air)))), s = Math.sin(m.an * 2.2), w = Math.sin(m.an * 7) * k, u = Math.max(0, up), f = Math.max(0, -up);
      const at = (a, b, dx, dy) => [a[0] + (b[0] - a[0]) * k + dx, a[1] + (b[1] - a[1]) * k + 44 * k * (1 - k) + dy], /* 换姿势时手从腰前绕过去，不从肩膀里穿 */ hand = at([17, -57 + s], [-13, -41], 2 * u - 3 * f, 3 * u - 21 * f + w * 0.6);
      return { hand, stow: [6 + (hand[0] - 6) * k, -58 + (hand[1] + 58) * k], w: -173 + s * 6 * (1 - k) - 35 * k + 44 * f - 6 * u + w * 2, off: at([-17, -60 - s], [30, -43], -3 * u - 2 * f, 5 * u - 24 * f - w * 0.6), tail: 27 - 17 * k, behind: k < 0.45,
        lean: s * 4 * (1 - k) + 15 * k + 4 * u - 13 * f - 8 * Math.max(0, -v), leg: 0.75 + 0.35 * k, y: 3 * k + 4 * u - 2 * f + 9 * sq };
    }
  },
  /* 藤希「鹿铃」：一只手拄着手杖，另一只手牵着鹿。风势满了站在雪板上：鹿在前面拉，手就往前伸着绳子，手杖拖在身后当舵（m.c.lead 鹿在哪边：1 前面，-1 后面）。
     2027-01-02 升限定：坐雪橇吹笛子、抓缰绳，跳起来拽着缰绳飞，套着小松树两边举着松枝，小白熊把手杖当鱼竿扛。m.dr 是 winter-deer-fx.js 每帧记的。STAND：手杖插在身后的地上，腾出两只手 */
  "tengxi-deer": {
    idle: (m) => { const y = m.dr || DR0, Z = y.L, c = y.act, S = Math.sin, STAND = { w: -87, plant: [-17, -42], behind: true, tail: 27 };
      if (Z.hide > 0.5) return { hand: [27, -45 + S(m.an * 23)], off: [-24, -46 - S(m.an * 23)], w: -100, stow: [-9, -44], behind: true, tail: 12, lean: 0, leg: 0.3 };
      if (y.sit) return sledge(m, Z);
      if (Z.form === 1) return { hand: [20, -41 + m.b * 0.7], w: -62 + wob(m, 2, 2.6), off: [-19, -35], tail: 20, lean: 3, leg: 0.7 };
      if (c && !c.end) { const t = c.t;
        if (c.id === "feed") return { hand: [25, -46 + 1.2 * S(t * 11)], off: [11, -37], ...STAND, lean: 6, leg: 0.4 };
        if (c.id === "warm") { const k = S(t * 16); return { hand: [15 + k, -54], off: [13 - k, -55], ...STAND, lean: 3, leg: 0.35 }; }
        if (c.id === "toss") { const u = ez(Math.max(0, Math.min(1, (t - 1.05) * 4.4))), v = ez(Math.max(0, Math.min(1, (t - 1.8) * 3))), k = S(t * 17), a = (p, q, n) => p + (q - p) * n; return { hand: [a(a(22 + 1.5 * k, 21, u), 15 + 2.5 * k, v), a(a(-28, -74, u), -60, v)], off: [a(a(15 - 1.5 * k, 13, u), 9 - 2.5 * k, v), a(a(-27, -72, u), -60, v)], ...STAND, lean: 3, leg: 0.4 }; } /* 团雪球、往上一抛、拍手 */
        if (c.id === "nuzzle") return { hand: [25, -55 + S(t * 5)], off: [20, -49], ...STAND, lean: 8, leg: 0.3 };
        if (c.id === "won") return { hand: [20, -50 + 0.7 * S(m.an * 9)], off: [15, -55 + 0.5 * S(m.an * 11)], w: -84, plant: [-30, -42], behind: true, tail: 27, lean: -11, leg: 0.3 };
      }
      const fr = ez((y.front + 1) / 2); return { hand: [20, -42], w: -80 + wob(m, 1.2, 1.7), off: [-18 + 32 * fr, -39 + m.b * 0.6 + 2 * fr], tail: 26, pin: true, lean: -1 + wob(m, 1.6, 2.3), leg: 0.35 }; },
    run: (m) => { const y = m.dr || DR0, Z = y.L, s = Math.sin(Z.step), r = Z.run, S = Math.sin;
      if (Z.hide > 0.5) return { hand: [27, -45 + 1.5 * S(m.an * 17)], off: [-24, -46 - 1.5 * S(m.an * 17)], w: -100, stow: [-9, -44], behind: true, tail: 12, lean: 1 };
      if (y.sit) return sledge(m, Z);
      if (Z.form === 1) return { hand: [20 + 2 * s, -42 - 2 * s], w: -58 + 7 * s, off: [-18 + 4 * s, -37 + 3 * s], tail: 20, lean: 4 + 8 * r };
      const a = Math.max(0, s), b = (p, q) => p + (q - p) * r; return { hand: [b(21 - 3 * s, 17), b(-43 - 7 * a, -45 + s)], w: b(-84 + 15 * s, -52 + s * 8), off: [-20 + 36 * ez((y.front + 1) / 2), -43 - s * 2], tail: b(27, 15), lean: b(6, 11) }; }, /* 走：手杖当登山杖，一下一下戳在雪里 */
    jump: (m) => { const y = m.dr || DR0, up = ez(Math.min(1, (y.star || 0) * 2.2)), t = m.an * 13, a = (p, q) => p + (q - p) * up; return { hand: [a(23, 11 + 5 * Math.sin(t)), a(-47, -79)], w: a(-103, -72 + 12 * Math.sin(t)), stow: up > 0.5 ? undefined : [-10, -46], behind: up <= 0.5, off: [19, -43], tail: up > 0.5 ? 15 : 12, lean: 0, tuck: 0 }; }, /* 抓着缰绳飞；第二跳举起手杖喊一嗓子 */
    cloud: (m) => {
      const { v, air, up, sq } = m.c, k = smooth(Math.max(0, Math.min(1, Math.max(v * 1.25, air)))), f = smooth(((m.c.lead ?? -1) + 1) / 2), s = Math.sin(m.an * 2.2), w = Math.sin(m.an * 9) * k, u = Math.max(0, up), d = Math.max(0, -up), mix = (a, b, q) => a + (b - a) * q;
      return { hand: [mix(20, -13, k) + 2 * u - 3 * d, mix(-43, -42, k) + 26 * k * (1 - k) * -1 + 3 * u - 16 * d + w * 0.6], w: mix(-80 + s, -204, k) + 40 * d - 6 * u + w * 2, off: [mix(-18, 30, f) - 2 * d, mix(-40, -47, f) + 3 * u - 8 * d - w * 0.8], tail: mix(27, 12, k), behind: k > 0.6,
        lean: s * 2 * (1 - k) + (4 - 14 * f) * k + 3 * u - 7 * d - 8 * Math.max(0, -v), leg: 0.6 + 0.5 * k, y: 4 * k + 4 * u - 2 * d + 9 * sq };
    }
  },
  /* 尘洛：杖子当手杖拄在身前，另一只手绕到背后托着那本书。跑起来把杖夹在胳膊下面，跳起来杖往前上方一挑 */
  chenluo: {
    idle: (m) => ({ hand: [21, -37], w: -76, off: [-17, -35 + m.b * 0.4], tail: 36, pin: true, lean: 1, leg: 0.3 }), /* 杖往外斜一点，杖头不挡脸 */
    run: (m) => ({ hand: [11, -36 + m.sn * 0.8], w: -14 + m.sn * 3, off: [-12 - m.sn * 7, -36], tail: 24, lean: 9 }),
    jump: (m) => ({ hand: [21, -48], w: -58 - m.up * 8, off: [-18, -42 + m.up * 3], tail: 20, lean: 3, tuck: 0.3 })
  },
  /* 尘洛的「怪盗」：手杖拄在身前，后手在背后捏着一把卡。跑起来压低身子，手杖反拿着贴在身后，另一只手在前面探路；跳起来杖往上一举，披风张开 */
  "chenluo-thief": {
    idle: (m) => ({ hand: [21, -37], w: -76, off: [-17, -36 + m.b * 0.5], tail: 36, pin: true, lean: 1, leg: 0.32 }),
    run: (m) => ({ hand: [-13, -41 + m.sn], w: 199 + m.sn * 3, off: [19 + m.sn * 3, -44 - m.sn * 2], tail: 15, behind: true, lean: 17 }),
    jump: (m) => ({ hand: [19, -63], w: -72 - m.up * 10, off: [-22, -54 + m.up * 5], tail: 18, lean: 3, tuck: 0.6 })
  },
  /* 潮琳的「锦鲤」：荷花枝竖着拈在身前，另一只手往后舒开，像鱼鳍。走路花枝还在身前，后手一摆一摆；跑起来身子往前一送，花枝拖在身后，贴着水面滑；跳起来两只袖子都张开。
     m.koi 是 koi-chaolin-fx.js 每帧记的：走还是跑、坐下多少、正在做哪个小动作（koi-chaolin-moves.js） */
  "chaolin-koi": {
    idle: (m) => { const y = m.koi || KOI0, c = y.act, k = c ? ez(c.w) : 0, n = 1 - y.hush, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], hand = [21, -41 + m.b * 0.6 * n], w = -64 + wob(m, 2, 1.5) * n, off = [-17, -40 + m.b * 1.4 * n], lean = -1 + (c ? c.lean * k : 0), L = lean * RAD, leg = 0.34 * (1 - y.sit); if (m.koi) y.lean = L;
      if (!c || !c.pass) return { hand, w: w + (c ? (c.tilt || 0) * k : 0), off: c && c.off ? mix(off, c.off, k) : off, tail: 27, lean, leg, y: -1.2 * y.hush + 3.2 * ez(y.sit) };
      /* 花枝换到后手：前手送到腰前，后手接过去，背在身后（stow），前手就空出来了 */
      const MID = [1, -36], t = k < 0.5 ? k * 2 : k * 2 - 1, back = k < 0.5 ? null : mix(MID, [-18, -39], t); if (!back) return { hand: mix(hand, MID, t), w: w + (-98 - w) * t, off: mix(off, [-4, -36], t), tail: 27, lean, leg, y: 3.2 * ez(y.sit) };
      const dy = back[1] + 26; return { hand: mix(MID, c.hand, t), w: -98 - 14 * t, stow: [back[0] * Math.cos(L) + dy * Math.sin(L), -26 - back[0] * Math.sin(L) + dy * Math.cos(L)], behind: true, off: back, tail: 27, lean, leg, y: 3.2 * ez(y.sit) }; },
    run: (m) => { const y = m.koi || KOI0, r = y.run, s = Math.sin(y.step), mix = (a, b) => a + (b - a) * r, lean = mix(3, 27 + 2.5 * s * r); if (m.koi) y.lean = lean * RAD; return { hand: [mix(19 + s * 1.6, -16), mix(-41 + Math.abs(s) * 0.8, -46 + s * 0.8)], w: mix(-67 + s * 3, -157 + wob(m, 5, 5)), off: [mix(-12 - s * 7, 19), mix(-36 - Math.abs(s) * 1.6, -48 + s * 2)], tail: mix(27, 16), lean }; },
    jump: (m) => { if (m.koi) m.koi.lean = 3 * RAD; return { hand: [20, -61], w: -54 - m.up * 12, off: [-24, -57 + m.up * 4], tail: 18, lean: 3, tuck: 0.45 }; }
  },
  /* 西蒙的「追星」：月牙弓立在身前，另一只手背在身后。走路弓松松地提在身边；跑起来弓端平了压在前面；跳起来已经搭上箭
     m.star 是 star-ximeng-fx.js 每帧记的：走还是跑、坐下多少、正在做哪个小动作（star-ximeng-moves.js） */
  "ximeng-star": {
    idle: (m) => { const y = m.star || STAR0, c = y.act, k = c ? ez(c.w) : 0, s = ez(y.sit), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], hand = [20, -37 + m.b * 0.5], w = 36 + wob(m, 1.6, 1.4), off = [-13, -34], lean = c ? c.lean * k : 0, L = lean * RAD, leg = 0.36 * (1 - s); if (m.star) y.lean = L; if (!c) return { hand, w, off, lean, leg, y: 16.5 * s };
      if (c.id === "pluck") { /* 弓往身前一收，后手去拨弦（拨在弓把下面 10 的地方） */ const h = mix(hand, [23, -46], k), W = w + (16 - w) * k, A = W * RAD, u = -8.6 - y.pull; return { hand: h, w: W, pull: y.pull, off: mix(off, [h[0] + Math.cos(A) * u - Math.sin(A) * 10, h[1] + Math.sin(A) * u + Math.cos(A) * 10], k), lean, leg }; }
      /* 弓换到后手：前手送到腰前，后手接过去，提在身后（弓由 star-ximeng.js 的 off 画），前手就空出来了 */
      const MID = [1, -36], t = k < 0.5 ? k * 2 : k * 2 - 1; if (k < 0.5) return { hand: mix(hand, MID, t), w: w + (96 - w) * t, off: mix(off, [-4, -36], t), lean, leg, y: 16.5 * s };
      return { hand: mix(MID, c.hand, t), w: 96 + (c.id === "sit" ? 72 : 66) * t, off: mix(MID, c.id === "sit" ? [-15, -47] : [-19, -37], t), lean, leg, y: 16.5 * s }; },
    run: (m) => { const y = m.star || STAR0, r = y.run, s = Math.sin(y.step), mix = (a, b) => a + (b - a) * r, lean = mix(1, 18); if (m.star) y.lean = lean * RAD; return { hand: [mix(15 + s * 2, 19), mix(-33 + Math.abs(s) * 0.8, -35 + s)], w: mix(70 + s * 3, 64 + s * 3), off: [mix(-9 - s * 7, -15 - s * 8), mix(-33 - Math.abs(s) * 1.6, -42)], lean }; },
    jump: (m) => { if (m.star) m.star.lean = 3 * RAD; return { hand: [21, -47], w: 14 - m.up * 12, string: true, pull: 11, lean: 3, tuck: 0.7 }; }
  },
  /* 凯里：国王不摆架势。王剑斜斜地垂在身前，剑尖离地一点点，一只手背在后头；跑起来剑往前一指，跳起来按住王冠 */
  kairi: {
    idle: (m) => ({ hand: [14, -37], w: 37 + wob(m, 2, 1.4), off: [-13, -33], lean: -3, leg: 0.35 }),
    run: (m) => ({ hand: [21, -55 + m.sn], w: -27 + m.sn * 3, off: [-12, -36], lean: 5 }),
    jump: (m) => ({ hand: [-8, -37], w: 150 + m.up * 9, off: [-13, -70], lean: 0, tuck: 0.25 })
  },
  /* 高尔德：看大门的站姿，短矛竖着杵在地上，盾背在身后。跑起来矛夹在腰边端平，跳起来朝下准备扎 */
  gaoerde: {
    idle: (m) => ({ hand: [18, -39], w: -90, off: m.guard ? [17, -43] : null, tail: 38, pin: true, lean: 0, leg: 0.5 }),
    run: (m) => ({ hand: [9, -33 + m.sn * 0.8], w: -4 + m.sn * 2, off: m.guard ? [17, -43] : null, tail: 26, lean: 16 }),
    jump: (m) => ({ hand: [15, -58], w: 46 - m.up * 10, off: m.guard ? [17, -45] : null, tail: 24, lean: 9, tuck: 0.4 }),
    block: () => ({ hand: [4, -34], w: -3, off: [17, -42], tail: 22, lean: 4, leg: 0.85, y: 2 }) /* 举盾：矮下身子，矛收在腰边 */
  },
  /* 凯里的「拜年队」：弯刀扛在肩上，刀尖朝后，另一只手背着；跑起来刀往前一指带着队伍走 */
  "kairi-parade": {
    idle: (m) => ({ hand: [15, -44 + m.b * 0.3], w: -58 + wob(m, 2, 1.5), off: [-14, -35], lean: -3, leg: 0.45 }),
    run: (m) => ({ hand: [20, -58 + m.sn], w: -34 + m.sn * 3, off: [-13, -38], lean: 7 }),
    jump: (m) => ({ hand: [15, -66], w: -70 - m.up * 10, off: [-15, -62], lean: 2, tuck: 0.35 })
  },
  /* 未结的「烟花」：仙女棒斜斜举在身前，另一只手叉在背后；跑起来举过头顶往后拖着，跳起来举得高高的 */
  "weijie-firework": {
    idle: (m) => ({ hand: [20, -50 + m.b * 0.3], w: -40 + wob(m, 4, 1.8), off: [-15, -37], lean: 1, leg: 0.6 }),
    run: (m) => ({ hand: [12, -64 + m.sn * 0.8], w: -136 + m.sn * 4, off: [-14, -40], lean: 14 }),
    jump: (m) => ({ hand: [13, -70], w: -66 - m.up * 12, off: [-19, -60], lean: 6, tuck: 0.4 })
  },
  /* 未结的「灯芯」：像守夜的人掌灯，剑竖在身前，火苗在最上面，另一只手虚虚护着；跑起来剑尖朝前压低，火往后飘；跳起来举高 */
  "weijie-wick": {
    idle: (m) => ({ hand: [19, -42 + m.b * 0.4], w: -68 + wob(m, 2, 1.6), off: [-14, -36], lean: 2, leg: 0.5 }),
    run: (m) => ({ hand: [21, -44 + m.sn * 0.8], w: -26 + m.sn * 3, off: [-14, -38], lean: 15 }),
    jump: (m) => ({ hand: [17, -62], w: -52 - m.up * 12, off: [-18, -58], lean: 7, tuck: 0.4 })
  },
  /* 塞连斯的「花开」：剑拄在身前，一只手搭在剑柄上，另一只手垂着，像一座忘了搬走的石像。跑起来剑拖在身后，一路掉花瓣；跳起来还是抡到肩后 */
  "selians-bloom": {
    idle: (m) => ({ hand: [23, -59], w: 93, off: [-13, -33 + m.b * 0.5], lean: 1, leg: 0.45, pin: true }),
    run: (m) => ({ hand: [-9, -39 + m.sn], w: 171 + m.sn * 3, off: [15 + m.sn * 5, -41], lean: 17 }),
    jump: (m) => ({ hand: [-2, -70], w: -158 - m.up * 8, two: true, lean: -8, tuck: 0.3 })
  },
  /* 高尔德的「守岁」：灯杆竖着杵在身前，灯笼垂在矛头底下；另一只手往后扶着那扇大门。跑起来矛夹在腰边、矛尖抬一点，灯笼才不拖地 */
  "gaoerde-ram": {
    idle: (m) => ({ hand: [20, -39 + m.b * 0.4], w: -79 + wob(m, 0.6, 1.4), off: m.guard ? [17, -42] : [-15, -37 + m.b * 0.4], tail: 37, pin: true, lean: 1, leg: 0.55 }),
    run: (m) => ({ hand: [11, -35 + m.sn * 0.8], w: -24 + m.sn * 2, off: m.guard ? [17, -42] : [-13, -42], tail: 24, lean: 17 }),
    jump: (m) => ({ hand: [16, -57], w: 34 - m.up * 12, off: m.guard ? [17, -45] : [-15, -46], tail: 24, lean: 8, tuck: 0.5 }),
    block: () => ({ hand: [3, -35], w: -8, off: [18, -40], tail: 22, lean: 7, leg: 1, y: 2 })
  },
  /* 岩谷：两只手握着刀，刀尖朝后拖在脚边，低着头，像刚从地里回来。跑起来刀横在身后，跳起来像抡锄头 */
  yangu: {
    idle: (m) => ({ hand: [9, -33 + m.b * 0.5], w: 142 + wob(m, 1.2, 1.5), two: true, lean: 7, leg: 0.55, y: 1 }),
    run: (m) => ({ hand: [-11, -36 + m.sn], w: 172 + m.sn * 3, off: [15 + m.sn * 6, -40], lean: 18 }),
    jump: (m) => ({ hand: [-14, -56], w: -128 - m.up * 14, off: [17, -48 + m.up * 4], behind: true, lean: -4, tuck: 0.5 })
  },
  /* 霍纳：当兵的站法，腰板笔直，马刀立在肩前，另一只手背在身后。跑起来举刀冲锋，旗子拖在后头；跳起来刀举过头顶 */
  luoyin: { /* 洛因：重心歪在一条腿上，戒尺竖在身前一点一点的，另一只手按着钱袋；跑起来也捂着钱袋 */
    idle: (m) => ({ hand: [20, -38 + m.b * 0.5], w: -66 - Math.max(0, Math.sin(m.an * 3.4)) * 9, off: [5, -28], lean: -3, leg: 0.4 }),
    run: (m) => ({ hand: [13 + m.sn * 9, -42], w: -48 + m.sn * 10, off: [4, -28], lean: 13 }),
    jump: (m) => ({ hand: [17, -62], w: -62 - m.up * 8, off: [3, -29], lean: -2, tuck: 0.7 })
  },
  /* 洛因的「货郎」：挑着担子的时候前手搭在扁担上，秤杆别在腰后（stow）；一打起来扁担甩到背上，秤杆抽出来拿在手里。走路后手一甩一甩；跑起来后手按着草帽、前手扶着前头的箱子绳。
     m.pd 是 peddler-luoyin-fx.js 每帧记的：挑着多少（carry）、走还是跑、正在做哪个小动作 */
  "luoyin-peddler": {
    idle: (m) => { const y = m.pd || PD0, Z = y.L || PDL;
      if (Z.big > 0.5) { if (m.pd) y.lean = -3 * RAD; return { hand: [20, -45 + m.b * 0.4], w: -62 + wob(m, 2, 1.7), off: [-13, -35], lean: -3, leg: 0.42 }; } /* 教书先生：戒尺竖在身前，另一只手背在后面 */
      if (Z.form === 1) { if (m.pd) y.lean = 2 * RAD; return { hand: [-11, -40], w: -112, stow: [-11, -42], behind: true, off: [16, -42 + m.b * 0.4], lean: 2, leg: 0.4 }; } /* 账房先生：大算盘端在身前，秤杆别在背后 */
      if (Z.led > 0.5) { if (m.pd) y.lean = 3 * RAD; return { hand: [19, -36 + m.b * 0.4], w: -248, stow: [-4, -46], behind: true, off: [15, -34 + m.b * 0.4], lean: 3, leg: 0.5 }; } /* 推车停下来：手还扶着车把 */
      const c = y.act, k = ez(y.carry), w = c ? ez(c.w) : 0, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], on = k > 0.5, s = ez(y.sit), lean = -2 + 2 * k + (c ? c.lean * w : 0), base = on ? mix([-4, -33], [14, -53 + y.bend * 0.5], (k - 0.5) * 2) : mix([20, -38 + m.b * 0.5], [-4, -33], k * 2), rest = mix([-12, -38], [-10, -31], k);
      if (m.pd) y.lean = lean * RAD; return { hand: c && c.hand ? mix(base, c.hand, w) : base, w: -66 - Math.max(0, Math.sin(m.an * 3.4)) * 7 * (1 - k) - 182 * k, stow: on ? [-4, -46] : undefined, behind: on, off: c && c.off ? mix(rest, c.off, w) : rest, pin: true, lean, leg: 0.4 * (1 - s), y: 5.6 * s }; },
    run: (m) => { const y = m.pd || PD0, Z = y.L || PDL, k = ez(y.carry), r = y.run; if (Z.upDash) return HOLD["luoyin-peddler"].jump(m); /* 斜着往上闪，跟跳一样抓着 */ if (Z.big > 0.5 || Z.form === 1 || Z.led > 0.5) { const s = Math.sin(y.step), b = Z.big > 0.5, c = Z.led > 0.5, lean = c ? 13 + 1.5 * Math.sin(y.step * 2) : 7 + 5 * r; if (m.pd) y.lean = lean * RAD; return b ? { hand: [18, -44 + s], w: -48 + 4 * s, off: [-12 - s * 4, -37], lean } : c ? { hand: [20, -37 - 5 * r + s * 0.5], w: -248, stow: [-4, -46], behind: true, off: [16, -35 - 5 * r + s * 0.5], lean } : { hand: [-10 + s * 5, -36], w: -112, stow: [-11, -42], behind: true, off: [16, -43 + s], lean }; } const s = Math.sin(y.step), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], on = k > 0.5, full = mix([14, -53 + y.bend * 0.6], [20, -46 + s], r), base = on ? mix([-4, -33], full, (k - 0.5) * 2) : mix([14 + m.sn * 7, -42], [-4, -33], k * 2), lean = 4 + 11 * r; if (m.pd) y.lean = lean * RAD; return { hand: base, w: -48 + m.sn * 8 * (1 - k) - 198 * k, stow: on ? [-4, -46] : undefined, behind: on, off: mix([-9 + s * 9, -33 - Math.abs(s) * 2], [-7, -70], r), lean }; },
    jump: (m) => { const y = m.pd || PD0, t = -((y.L || PDL).hang || 0); if (m.pd) y.lean = 3 * RAD; return { hand: [17.4 + 8 * Math.sin(t), -58 - 8 * Math.cos(t)], w: -246, stow: [-4, -46], behind: true, off: [16.6, -58], lean: 3, tuck: 0 }; } /* 两只手一上一下抓着大竹蜻蜓的杆子 */
  },
  /* 费尔：驼着背，拐杖拄在身前，另一只手提着灯，灯一直在抖。跑起来把灯举在前面照路，拐杖夹在胳膊底下往后拖；跳起来两只手都扬起来 */
  /* 费尔的「元宵」：竿子竖在身后，羊灯提在身前当盾牌。站着有一串小动作（前手腾出来的时候竿子靠在肩上，stow）；走路灯在前面照着，跑起来羊灯被拽在身后，竿子往前伸；那几夜腰挺直，羊灯走在前头。
     m.yx 是 yuanxiao-feier-fx.js 每帧记的：怕多少、那几夜、走还是跑、正在做哪个小动作 */
  "feier-yuanxiao": {
    idle: (m) => { const y = m.yx || YX0, c = y.act, f = y.fear, h = y.hot, k = c ? smooth(c.w) : 0, mix = (a, b) => (b ? [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] : a), grip = [-12, -40 - 3 * h], sh = Math.sin(m.an * 41) * 0.8 * f, hd = y.hide || 0, lean = 7 + 6 * f - 9 * h + (c ? c.lean * k : 0) - 5 * hd, off = mix([19 + sh - 39 * hd, -49 - 5 * f + m.b * 0.6 + 2 * hd], c && c.off), /* hide：首领来了，羊灯躲到背后 */ yy = 1 + 2 * f - h, L = lean * RAD, dx = grip[0], dy = grip[1] - yy - 1.2 + 26;
      if (y.led > 0.5 && !(y.gala > 0.4) && !y.mask) { if (m.yx) m.yx.lean = -2 * RAD; return { hand: [18, -38 + m.b * 0.5], w: -141, stow: [-3, -46 + m.b * 0.5], behind: true, off: [8, -41], tail: 21, lean: -2, leg: 0.3 }; } /* 遛羊停下来：绳子还牵着，等羊跳回手里 */
      if (y.gala > 0.4) { if (m.yx) m.yx.lean = -0.05; return { hand: [19, -44 + m.b * 0.4], w: -58 + wob(m, 1.5, 2.2), off: [13, -41], tail: 26, lean: -3, leg: 0.3 }; } /* 灯官：骑在羊上，竿子竖在身前，另一只手扶着羊角 */
      if (y.mask) { const s = y.mask > 1; if (m.yx) m.yx.lean = (s ? -2 : 13) * RAD; return { hand: s ? [18, -46 + m.b * 0.4] : [-12, -42], w: s ? -24 + wob(m, 2, 2) : -98, off: s ? [-17, -44] : [20, -55 + m.b * 0.8], tail: s ? 22 : 38, behind: !s, pin: !s, lean: s ? -2 : 13, leg: s ? 0.62 : 0.3, y: s ? 0 : 2 }; } /* 翻脸：凶脸挺着腰拿竿子指人；笑脸弓着腰把灯捧上去 */
      if (m.yx) m.yx.lean = L; const away = !!(c && c.hand && k > 0.05) || y.touch > 0.05; /* touch：刚从天上落下来，手还没回到竿子上 */ return { hand: mix(grip, c && c.hand), w: -95 + 3 * h, stow: away ? [dx * Math.cos(L) + dy * Math.sin(L), -26 - dx * Math.sin(L) + dy * Math.cos(L)] : undefined, off, tail: 38 - 1 * h, behind: true, pin: true, lean, leg: 0.3 + 0.2 * h, y: yy }; },
    run: (m) => { const y = m.yx || YX0, r = y.run, h = y.hot, f = y.fear; if (y.upDash && !(y.gala > 0.4)) return HOLD["feier-yuanxiao"].jump(m); /* 斜着往上闪，快停下来那几帧 */ if (y.led > 0.5 && h < 0.5 && !(y.gala > 0.4)) { /* 遛羊：竿子扛在肩上，前手牵绳；羊跑起来就两只手拽着绳往后坐 */ const s2 = Math.sin(y.step), drag = r > 0.5, lean = drag ? -15 + 2.5 * Math.sin(y.step * 2) : -4 + 1.2 * s2; if (m.yx) m.yx.lean = lean * RAD; return drag ? { hand: [21, -46 + s2], w: -104 + 5 * Math.sin(y.step * 2), stow: [-11, -42], behind: true, off: [18, -41 + s2], tail: 38, lean, dash: -14 } : { hand: [19, -37 + 1.5 * Math.cos(y.step)], w: -141 + 2.5 * s2, stow: [-3, -46 + 0.7 * s2], behind: true, off: [8, -41], tail: 21, lean, dash: -14 }; } const s = Math.sin(y.step), mix = (a, b, k) => a + (b - a) * k, lean = mix(mix(9 + 4 * f, 21, r), 3, h); if (y.gala > 0.4) { if (m.yx) m.yx.lean = 0.16; return { hand: [20, -47 + s * 1.4], w: -40 + s * 3, off: [13, -43], tail: 24, lean: 9, dash: -14 }; } if (m.yx) m.yx.lean = lean * RAD; return { hand: [mix(mix(-12, 14, r), -11, h), mix(mix(-41, -43, r), -44, h) + s], w: mix(mix(-98, -34, r), -128, h) + s * 3, stow: y.touch > 0.05 && r < 0.5 && h < 0.5 ? [-11, -42] : undefined, off: [mix(mix(mix(19, -19, r), 21, h), -20, y.hide || 0), mix(mix(-50, -49, r), -52, h) - 4 * f * (1 - r) + Math.cos(y.step * 2) * 0.8], tail: mix(mix(30, 18, r), 22, h), behind: r < 0.5 || h > 0.5, lean, dash: -14 }; },
    jump: (m) => { const y = m.yx || YX0, k = y.fall ?? 0.5; if (m.yx) m.yx.lean = 0.05; if (y.gala > 0.4) return { hand: [19, -49], w: -48 - m.up * 10, off: [13, -43], tail: 24, lean: 4 }; const t = (y.tilt || 0) - (y.hang || 0), off = [16.5 + 1.5 * k, -58 + k]; return { hand: [off[0] + 8 * Math.sin(t) + 0.8, off[1] - 8 * Math.cos(t)], w: -101 - 9 * Math.sin(m.an * 9) * (1 - k), stow: [-11, -42], behind: true, off, tail: 38, lean: 5 - 6 * k, tuck: 0 }; } /* lean 跟 yxPose 里的要一样。两只手一上一下抓着羊灯的绳子，竿子留在背上；绳子往哪边斜手就往哪边够 */
  },
  feier: {
    idle: (m) => ({ hand: [20, -42], w: 91, off: [-15 + Math.sin(m.an * 19) * 0.5, -37 + m.b * 0.5], pin: true, lean: 7, leg: 0.3, y: 1 }),
    run: (m) => ({ hand: [-9, -37 + m.sn], w: 166 + m.sn * 4, off: [21 + m.sn * 2, -49 + Math.sin(m.an * 21) * 0.5], lean: 20, y: 1 }),
    jump: (m) => ({ hand: [18, -52], w: 42 - m.up * 10, off: [-21, -57 + m.up * 5], lean: 3, tuck: 0.7 })
  },
  huona: {
    idle: (m) => ({ hand: [19, -37 + m.b * 0.4], w: -83 + wob(m, 0.8, 1.4), off: [-10, -35], lean: -1, leg: 0.28 }),
    run: (m) => ({ hand: [18, -55 + m.sn], w: -30 + m.sn * 3, off: [-12 - m.sn * 8, -37], lean: 16 }),
    jump: (m) => ({ hand: [9, -71], w: -122 - m.up * 12, off: [-19, -47], lean: 2, tuck: 0.5 })
  },
  /* 贝克：两只手一前一后端着长枪，枪尖压低，守着桥头不让人过的架势。跑起来枪端平、枪尖抬一点；跳起来抡到身后，准备往下劈 */
  beike: {
    idle: (m) => ({ hand: [15, -41 + m.b * 0.5], w: 14 + wob(m, 1.4, 1.5), two: true, grip: 22, tail: 38, lean: 3, leg: 0.72 }),
    run: (m) => ({ hand: [15, -44 + m.sn * 0.8], w: -17 + m.sn * 2, two: true, grip: 22, tail: 38, lean: 14 }),
    jump: (m) => ({ hand: [4, -69], w: -142 - m.up * 12, two: true, grip: 16, tail: 34, lean: -4, tuck: 0.5 })
  },
  /* 贝克的「纸鸢」：竹竿扛在肩上、竿头朝后（画在人后面），后手拿着线轴；跑起来竿子放平，让燕子在后面越飞越高；跳起来竿子举高，像被风筝提着。闪避时竿头朝前，被风筝拽着走。
     小动作要用前手的时候，竹竿先插在身后（plant）。m.kite 是 kite-beike-fx.js 每帧记的（kite-beike-moves.js） */
  "beike-kite": {
    idle: (m) => { const y = m.kite || KITE0, c = y.act, s = ez(y.sit), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], e = c ? ez(c.w) : 0, lean = c ? 1 + (c.lean - 1) * e : 1, H = [13, -41 + m.b * 0.4], off = c && c.off ? mix([18, -33], c.off, e) : [18, -33 + m.b * 0.5], q = { hand: H, w: -126 + wob(m, 1.6, 1.3), off, tail: 31, behind: true, lean, leg: 0.42 * (1 - s), y: 16.5 * s }; if (m.kite) y.lean = lean * RAD; if (!c || !c.plant) return q;
      const at = [-21, -40], u = ez(Math.min(1, c.w * 2)), v = ez(Math.max(0, c.w * 2 - 1)); q.w = q.w + (-103 - q.w) * u; q.tail = 31 + 8 * u; /* 往后斜一点，竿头才不挨着血条 */ q.hand = mix(H, at, u); q.hand[1] -= 5 * Math.sin(Math.PI * u); if (v > 0) { q.plant = at; q.hand = mix(at, c.hand, v); } return q; },
    run: (m) => { const y = m.kite || KITE0, r = y.run, s = Math.sin(y.step), b = Math.abs(s), mix = (a, c) => a + (c - a) * r, lean = mix(3, 17); if (m.kite) y.lean = lean * RAD; return { hand: [mix(13, 9), mix(-42 + b * 1.2, -48 + s)], w: mix(-130 - b * 3, -152 + s * 2 + 10 * y.high), dash: -20, tail: mix(31, 22), behind: true, off: [mix(17 + s * 1.5, 13 + s * 9), mix(-33 - b * 1.2, -41)], lean }; },
    jump: (m) => { if (m.kite) m.kite.lean = -3 * RAD; return { hand: [5, -69], w: -112 - m.up * 8, tail: 24, behind: true, off: [-17, -45 + m.up * 3], lean: -3, tuck: 0.55 }; }
  },
  /* 乐尼的「纸箱骑士」：站着还是跟塞连斯学的中段架势，剑尖一直晃。走路挺着胸，一只手拖着剑，剑尖贴着地；跑起来头盔滑下来，前面伸一只手摸着跑，再把头盔推上去；跳起来竖在身前准备劈。
     小动作要用前手的时候，剑先插在身后（plant）；站岗时剑拄在身前，两只手搭着（pin）。m.box 是 box-lenie-fx.js 每帧记的（box-lenie-moves.js） */
  "lenie-box": { low: true, /* 换姿势时剑都从身前底下绕，不从头上、脖子旁边过（站长说第二版像在砍头） */
    idle: (m) => { const y = m.box || BOX0, c = y.act, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], e = c ? ez(c.w) : 0, lean = c ? 5 + (c.lean - 5) * e : 5, H = [18, -37], w0 = -58 + wob(m, 4, 2.7) + wob(m, 2, 6.1); if (m.box) y.lean = lean * RAD; if (!c) return { hand: H, w: w0, two: true, lean, leg: 0.6 };
      const q = { hand: H, w: w0, off: [14, -33], lean, leg: 0.6 - 0.3 * e }, near2 = [13.6, -32.6];
      if (c.plant) { const at = [-20, -41], u = ez(Math.min(1, c.w * 2)), v = ez(Math.max(0, c.w * 2 - 1)); q.hand = mix(H, at, u); q.hand[1] += 5 * Math.sin(Math.PI * u); q.w = w0 + (92 - w0) * u; /* 从身前底下绕过去，不从脖子旁边过 */ q.off = mix(near2, c.off, v); if (v > 0) { q.plant = at; q.hand = mix(at, c.hand, v); } return q; }
      q.hand = mix(H, c.hand, e); q.w = w0 + (c.wp - w0) * e; if (c.pin && e > 0.98) q.pin = true; if (c.two && !c.free) { q.two = true; delete q.off; } else q.off = mix(near2, c.off, e); return q; },
    run: (m) => { const y = m.box || BOX0, r = y.run, s = Math.sin(y.step), b = Math.abs(s), mix = (a, c) => a + (c - a) * r, lean = mix(-4, 11), g = y.blind || 0, p = y.push || 0, off = [mix(8 + s * 8, 13 + s * 8), mix(-33, -38)]; if (m.box) y.lean = lean * RAD;
      const to = (q, k) => { off[0] += (q[0] - off[0]) * k; off[1] += (q[1] - off[1]) * k; }; to([19.5, -50 + 4 * Math.sin(y.step * 0.7)], g * r); to([10.5, -67], p * r); return { hand: [mix(-12, -8), mix(-34.5 - b, -33 + s)], w: 140, tip: true, off, lean }; },
    jump: (m) => { if (m.box) m.box.lean = -4 * RAD; return { hand: [18, -62], w: -76 - m.up * 12, two: true, lean: -4, tuck: 0.5 }; }
  },
  /* 岩谷的「丰年」：刀换成了长柄镰刀。收工歇一歇的样子：柄拄在身前，另一只手叉着腰；走、跑镰刀都扛在肩上，走路时后手撒种子；跳起来抡过头顶。小动作要用前手的时候，镰刀先放好（plant）：横在腰上、插在身后，或者还在原地、后手扶着。m.har 是 harvest-yangu-fx.js 每帧记的（harvest-yangu-moves.js）。tail0：没单独写的时候手后面露多长一截柄 */
  "yangu-harvest": {
    idle: (m) => { const y = m.har || HAR0, c = y.act, s = ez(y.sit), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], e = c ? ez(c.w) : 0, l0 = 1 + wob(m, 1, 1.5), lean = c ? l0 + (c.lean - l0) * e : l0, H = [19, -40], off = c ? mix([-14, -35], c.off, e) : [-14, -35], q = { hand: H, w: -87 + wob(m, 0.8, 1.5), off, tail: 38, tail0: 17, pin: true, lean, leg: 0.4 * (1 - s) }; if (s > 0) q.y = 19 * s; if (m.har) y.lean = lean * RAD; if (!c) return q;
      const lap = c.hold === "lap", at = c.hold === "front" ? H : lap ? [-11, -36] : [-17, -41], u = ez(Math.min(1, c.w * 2)), v = ez(Math.max(0, c.w * 2 - 1)); if (lap) { q.w += (-5 - q.w) * u; q.slide = 16 * u; q.tail = 38 - 24 * u; } else if (c.hold === "back") { q.w += (-99 - q.w) * u; q.tail = 38 + 2 * u; q.behind = u > 0.5; }
      q.hand = mix(H, at, u); if (!lap && at !== H) q.hand[1] -= 7 * Math.sin(Math.PI * u); if (v > 0) { q.plant = at; q.hand = mix(at, c.hand, v); } return q; },
    run: (m) => { const y = m.har || HAR0, r = y.run, s = Math.sin(y.step), b = Math.abs(s), mix = (a, c) => a + (c - a) * r, lean = mix(3, 15), sow = y.sow ? y.sow(y.step) : [14, -40]; if (m.har) y.lean = lean * RAD; return { hand: [mix(13, 14), mix(-44 + b * 1.2, -43 + s)], w: mix(-146 - b * 3, -152 + s * 4), off: [mix(sow[0], -13 - s * 9), mix(sow[1] - b, -36)], tail: 17, tail0: 17, lean }; },
    jump: (m) => ({ hand: [5, -71], w: -128 - m.up * 14, two: true, grip: 11, tail: 17, tail0: 17, lean: -5, tuck: 0.5 })
  },
  /* 梅墨：大笔竖着提在身前，另一只手拢在腰边，站得很直。跑起来把笔夹在胳膊底下、笔头朝后，跳起来提笔要写 */
  meimo: {
    idle: (m) => ({ hand: [18, -39 + m.b * 0.6], w: -72 + wob(m, 1.6, 1.6), off: [6, -37], tail: 17, lean: 1, leg: 0.35 }),
    run: (m) => ({ hand: [-6, -43 + m.sn], w: 186 + m.sn * 3, off: [15 + m.sn * 7, -41], tail: 24, lean: 15 }),
    jump: (m) => ({ hand: [16, -63], w: -52 - m.up * 14, off: [-19, -50], tail: 17, lean: 2, tuck: 0.6 })
  },
  /* 梅墨的「皮影戏」：自己就是一张皮影。大将叉着腰提刀，军师拄着竿子摇扇子，骑马一只手勒缰绳；跳起来两只手张着，被人拿竹签挑着甩。
     m.sh 是 shadow-meimo-fx.js 每帧记的：哪个行当、骑没骑马、正在做哪个小动作 */
  "meimo-shadow": {
    idle: (m) => { const y = m.sh || SH0, Z = y.L, c = y.act, k = c ? ez(c.w) : 0, mix = (a, b) => (b ? [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] : a);
      if (Z.led > 0.5) return { hand: [17, -46 + m.b * 0.6], w: -60 + wob(m, 2, 2), off: [16, -38], tail: 17, lean: 2, leg: 0.3 };
      if (Z.big > 0.5) return { hand: [-13, -41], w: -98, behind: true, pin: true, off: [19, -38 + m.b * 0.6], tail: 20, lean: 0, leg: 0.3 };
      if (Z.form === 1) return { hand: [21, -41 + m.b * 0.5], w: -70 + wob(m, 1.5, 1.8), off: [-15, -37], tail: 22, lean: -5, leg: 0.62 };
      return { hand: mix([18, -39 + m.b * 0.6], c && c.hand), w: -72 + wob(m, 1.6, 1.6) + (c && c.id === "pose" ? -66 * k * ez(Math.max(0, Math.min(1, (c.t - 0.4) * 6))) : c && c.id === "slack" ? 150 * k : c && c.id === "tease" ? 36 * k : 0), stow: c && c.id === "paint" && k > 0.05 ? [-12, -42] : undefined, behind: !!(c && c.id === "paint" && k > 0.05), off: mix([6, -37], c && c.off), tail: 17, lean: 1 + (c ? c.lean * k : 0), leg: 0.35 }; },
    run: (m) => { const y = m.sh || SH0, Z = y.L, s = Math.sin(Math.floor(Z.step / 0.62) * 0.62), r = Z.run; if (Z.upDash) return HOLD["meimo-shadow"].jump(m); /* 斜着往上闪，跟跳一样被挑着 */ if (Z.led > 0.5) return { hand: [18, -47], w: -42 + 5 * Math.sin(Z.step), off: [17, -39], tail: 17, lean: 5 + 9 * r, leg: 0.3 }; if (Z.big > 0.5) return { hand: [-12, -41 + s], w: -104, behind: true, off: [19, -39 - s], tail: 20, lean: 5 + 7 * r }; if (Z.form === 1) return { hand: [20, -42 + s], w: -42 - 8 * r, off: [-15 - 3 * s, -40], tail: 22, lean: 6 + 9 * r };
      return { hand: [15 + 3 * s, -42 - s], w: -64 + 10 * s, off: [-14 - 5 * s, -43 + 2 * s], tail: 17, lean: 3 + 9 * r }; }, /* 皮影步：胳膊跟着步子一格一格地摆 */
    jump: (m) => { const y = m.sh || SH0, Z = y.L, t = m.an * 9, w = ez(Math.min(1, (y.poseT || 0) * 1.8)), e = Z.fall || 0, mix = (a, b) => a + (b - a) * w; if (Z.big > 0.5) return { hand: [mix(18, 20), mix(-50, -58)], w: -50, off: [-20, -37 + 3 * Math.sin(t)], tail: 17, lean: -2, tuck: 0 }; return { hand: [mix(19 + 2 * Math.sin(t), -14), mix(-58 + 7 * Math.sin(t * 1.1) - 6 * e, -62)], w: mix(-24 + 16 * Math.sin(t), -128), off: [mix(-19, 20), mix(-56 - 6 * Math.sin(t * 1.1 + 1.4) - 8 * e, -60)], tail: 17, lean: -2, tuck: 0 }; }
  },
  /* 普利斯：捏着针往下扎的手势，红线牵在另一只手上。跑起来把针斜插在背后，空出两只手；跳起来针尖朝前 */
  pulis: {
    idle: (m) => ({ hand: [19, -58 + m.b], w: 82 + wob(m, 2, 1.9), off: [12, -36], thread: true, lean: 5, leg: 0.45 }),
    run: (m) => ({ hand: [6 + m.sn * 13, -35], w: 127, stow: [-8, -75], behind: true, off: [-6 - m.sn * 13, -35], lean: 17 }),
    jump: (m) => ({ hand: [21, -45], w: 32 - m.up * 10, off: [-19, -58], thread: true, lean: 8, tuck: 0.6 })
  },
  /* 普利斯的「暖绒」：大毛衣针斜着举在身前，另一只手在身后牵着毛线（毛线球滚在脚后面，winter-lamb-fx.js）。跑起来针背在背上 */
  "pulis-lamb": {
    idle: (m) => ({ hand: [17, -37 + m.b], w: -50 + wob(m, 2, 1.9), off: [-12, -35 + m.b * 0.6], lean: 3, leg: 0.45 }),
    run: (m) => ({ hand: [8 + m.sn * 12, -36], w: 129, stow: [-9, -70], behind: true, off: [-10 - m.sn * 8, -38], lean: 15 }),
    jump: (m) => ({ hand: [20, -48], w: -24 - m.up * 12, off: [-19, -50 + m.up * 5], lean: 6, tuck: 0.7 })
  },
  /* 喜灵：两只手叠在拐杖头上，身子往前一趴，脚跟一颠一颠。跑起来拎着杖身当灯照路，跳起来把拐杖举过头顶像撑着伞。
     拐杖插在别处的时候（m.bare）空着手：手心托着一团光，另一只手背在后面；跑、跳时两只手甩开 */
  xiling: {
    idle: (m) => m.bare ? { hand: [20, -45], w: -90, off: [-13, -35], lean: -3, leg: 0.45, y: -1 } : { hand: [19, -41], w: -90, slide: 27, two: true, grip: 2, pin: true, lean: 9, leg: 0.55, y: 0.6 + Math.abs(Math.sin(m.an * 2.6)) * -1.6 },
    run: (m) => m.bare ? { hand: [8 + m.sn * 13, -39], w: -60, off: [-8 - m.sn * 13, -38], lean: 13 } : { hand: [9 + m.sn * 9, -38], w: -22 + m.sn * 9, slide: 15, off: [-10 - m.sn * 12, -37], lean: 13 },
    jump: (m) => m.bare ? { hand: [22, -60 + m.up * 4], w: -60, off: [-22, -60 + m.up * 4], lean: -3, tuck: 0.9 } : { hand: [11, -71], w: -88 - m.up * 9, slide: 9, off: [-21, -48 + m.up * 7], lean: -5, tuck: 0.9 },
    /* 按住大招挑地方：踮着脚把光举高，往前一指 */
    aim: (m) => m.bare ? { hand: [17, -68 + m.b], w: -60, off: [-18, -46], lean: -6, leg: 0.7, y: -2 } : { hand: [16, -63 + m.b], w: -62 + m.b * 3, slide: 6, off: [-18, -46], lean: -6, leg: 0.7, y: -2 }
  },
  /* 喜灵的「糖霜」：站着跟原来一样，两只手搭着糖拐杖一踮一踮。蹦蹦跳的时候把拐杖在手里转圈；推雪球两只手按着球，站上去就拿拐杖当平衡杆；躲进袋子里两只手扒着袋口；
     姜饼人张着胳膊，雪人抱着肚子笑。m.cd 是 winter-candy-fx.js 每帧记的。STOW：拐杖插到背后，两只手腾出来 */
  "xiling-winter": {
    idle: (m) => { const y = m.cd || CD0, Z = y.L, B = m.bare, S = Math.sin, c = y.act, t = c ? c.t : 0, STOW = B ? { w: -90 } : { w: -102, stow: [-11, -45], behind: true };
      if (Z.hide > 0.5) return { hand: [14, -50], off: [-13, -52], ...STOW, lean: 2, leg: 0.3 };
      if (Z.led > 0.5) return snowPush(y, STOW);
      if (Z.big > 0.5) return y.lol > 0.5 ? { hand: [13, -37 + 1.6 * S(m.an * 17)], off: [1, -35 - 1.6 * S(m.an * 17)], ...STOW, lean: 0, leg: 0.3 } : { hand: [25, -45 + 2 * m.b], w: -84, slide: B ? 0 : 20, off: [-23, -57 - 2 * m.b], lean: 0, leg: 0.3 };
      if (Z.form === 1) return { hand: [23, -46 + 3 * S(m.an * 5.4)], w: -90, slide: B ? 0 : 20, off: [-22, -51 - 3 * S(m.an * 5.4)], lean: 0, leg: 0.5 };
      if (c && !B && !c.end) {
        if (c.id === "lick") return { hand: [17, -37 + 1.4 * S(t * 7.4)], w: -86, slide: 9, off: [13, -31], pin: true, lean: 2, leg: 0.5 };
        if (c.id === "gift") { const u = t - 1.3; return { hand: [27, u > 0 ? -40 : -43 + 1.6 * S(t * 34)], off: [16, u > 0 ? -38 : -41 + 1.6 * S(t * 34)], ...STOW, lean: 2, leg: 0.4 }; }
        if (c.id === "sneeze") { const b = t > 1.36 ? Math.exp(-4 * (t - 1.36)) : 0; return { hand: [17 + 6 * b, -46 - 12 * (t < 1.36 ? ez(Math.min(1, t)) : 0)], w: -78 + 30 * b, slide: 12, off: [-9 - 11 * b, -41 - 8 * b], lean: 0, leg: 0.5 }; }
        if (c.id === "snowman") { const d = t > 2.8 ? 0 : 1, p = S(t * 15); return d ? { hand: [30, -19 + 3 * p], off: [23, -21 - 3 * p], ...STOW, lean: 0, leg: 0.5 } : { hand: [17, -62 + 4 * S(t * 18)], off: [6, -62 - 4 * S(t * 18)], ...STOW, lean: 0, leg: 0.4 }; }
      }
      if (c && c.id === "won" && !c.end) return { hand: [15 + 3 * S(y.dance * 5.2), -77], w: -96 + 16 * S(y.dance * 10.4), slide: B ? 0 : 14, off: [-15 + 3 * S(y.dance * 5.2), -76], lean: 0, leg: 0.4 };
      return HOLD.xiling.idle(m); },
    run: (m) => { const y = m.cd || CD0, Z = y.L, B = m.bare, s = Math.sin(Z.step), r = Z.run, STOW = B ? { w: -60 } : { w: -102, stow: [-11, -45], behind: true };
      if (Z.hide > 0.5) return { hand: [14, -50], off: [-13, -52], ...STOW, lean: 5 };
      if (Z.led > 0.5) return Z.run * Z.mv > 0.5 ? { hand: [19, -44 - 3 * Math.sin(m.an * 4.2)], w: 9 * Math.sin(m.an * 4.2), slide: B ? 0 : 11, off: [-21, -50 + 4 * Math.sin(m.an * 4.2)], lean: 3 } : snowPush(y, STOW);
      if (Z.big > 0.5) return { hand: [24, -46 - 4 * s], w: -70, slide: B ? 0 : 20, off: [-22, -54 + 5 * s], lean: 2 };
      if (Z.form === 1) return { hand: [20 + 3 * s, -49 - 6 * s], w: -74, slide: B ? 0 : 20, off: [-20 + 3 * s, -49 + 6 * s], lean: 2 + 4 * r };
      if (B) return { hand: [10 + s * 13, -41 - 4 * (1 - r)], w: -60, off: [-9 - s * 13, -40], lean: 2 + 11 * r };
      return r < 0.5 ? { hand: [21, -41 - 2 * s], w: -30 + Z.step * 57.3, slide: 11, off: [-15 - 5 * s, -42 + 5 * s], lean: 1 } : { hand: [9 + s * 9, -38], w: -22 + s * 9, slide: 15, off: [-10 - s * 12, -37], lean: 13 }; },
    jump: (m) => { const y = m.cd || CD0, t = m.an * 15, e = y.L.fall || 0; return m.bare ? { hand: [20, -53 + 9 * Math.sin(t * 0.9) - 7 * e], w: -60, off: [-21, -53 - 9 * Math.sin(t * 0.9) - 7 * e], lean: -4, tuck: 0 } : { hand: [20, -48 + 7 * Math.sin(t * 0.9) - 7 * e], w: -6 + 20 * Math.sin(t * 0.9), slide: 13, off: [-21, -53 - 9 * Math.sin(t * 0.9) - 7 * e], lean: -4, tuck: 0 }; }, /* 叼着泡泡糖，两只胳膊扑腾 */
    aim: (m) => HOLD.xiling.aim(m)
  }
};
/* 「鹿铃」坐雪橇：慢的时候吹笛子（笛子从嘴边斜着往前伸），跑起来两只手抓缰绳 */
function sledge(m, Z) { const k = Math.sin(m.an * 9), T = { w: -104, stow: [-10, -46], behind: true, tail: 12 }; return Z.run < 0.5 ? { hand: [21, -50 + 0.7 * k], off: [16, -55 - 0.6 * k], ...T, lean: -11 } : { hand: [23, -46 + 1.4 * k], off: [19, -42 - 1.2 * k], ...T, lean: 1 }; }
/* 推雪球：手按在球的后上边，球越大人站得越直。球画在 winter-looks.js */
function snowPush(y, s) { const r = y.ball, k = Math.max(0, Math.min(1, (r - 11) / 11)), up = 6 * (1 - k); return { hand: [r + 9 - r * 0.78, -r - r * 0.62 - up], off: [r + 9 - r * 0.45, -r - r * 0.9 - up], ...s, lean: 40 - 23 * k, leg: 0.5 }; }
/* 杖、矛不管什么时候手后面都露一截杆：[出招时露多长, 颜色, 粗] */
/* 没有单独写的状态借哪一套：挨打、晕、钻地还是平时的拿法（身子另算），钻出来两把刀张开；倒下手一松，武器贴着腿（拄着武器的人抱着它倒） */
const ALSO = { hurt: "idle", stun: "idle", burrow: "idle", emerge: "jump", ko: "down", dead: "down" };
for (const id in HOLD) { const h = HOLD[id].idle({ b: 0, an: 0, ph: 0, sn: 0, up: 0 }); const idle = HOLD[id].idle; HOLD[id].down = h.two && h.pin ? idle : h.pin ? (m) => ({ ...idle(m), off: [-8, -31] }) : () => ({ hand: [14, -33], w: 84, off: [-8, -31], ow: 96, tail: h.tail && 14, lean: 0, leg: 0.3 }); }
/* 后面还有 slide：手往杖头那边挪了多少（喜灵的拐杖，站着时手搭在杖头上，打的时候握着杖身） */
const SHAFT = { chaolin: [13, "#6b4e34", 3.5], tengxi: [13, "#7a5a34", 3.5], chenluo: [12, "#4a3a2c", 3.5], gaoerde: [20, "#7a5a38", 3.5], meimo: [15, "#8a6a48", 3.6], beike: [38, "#9a7a50", 3] };
export const shaftOf = (ch) => SHAFT[ch.id] || null;

const setOf = (ch) => (ch.id === "xiling" && skinOf(ch) === "winter" ? HOLD["xiling-winter"] : ch.id === "meimo" && skinOf(ch) === "shadow" ? HOLD["meimo-shadow"] : ch.id === "tengxi" && skinOf(ch) === "deer" ? HOLD["tengxi-deer"] : ch.id === "pulis" && skinOf(ch) === "lamb" ? HOLD["pulis-lamb"] : ch.id === "yangu" && skinOf(ch) === "harvest" ? HOLD["yangu-harvest"] : ch.id === "gaoerde" && skinOf(ch) === "ram" ? HOLD["gaoerde-ram"] : ch.id === "weijie" && skinOf(ch) === "firework" ? HOLD["weijie-firework"] : ch.id === "weijie" && skinOf(ch) === "wick" ? HOLD["weijie-wick"] : ch.id === "kairi" && skinOf(ch) === "parade" ? HOLD["kairi-parade"] : ch.id === "selians" && skinOf(ch) === "bloom" ? HOLD["selians-bloom"] : ch.id === "chenluo" && skinOf(ch) === "thief" ? HOLD["chenluo-thief"] : ch.id === "chaolin" && skinOf(ch) === "koi" ? HOLD["chaolin-koi"] : ch.id === "ximeng" && skinOf(ch) === "star" ? HOLD["ximeng-star"] : ch.id === "yanxin" && skinOf(ch) === "lava" ? HOLD["yanxin-lava"] : ch.id === "feier" && skinOf(ch) === "yuanxiao" ? HOLD["feier-yuanxiao"] : ch.id === "luoyin" && skinOf(ch) === "peddler" ? HOLD["luoyin-peddler"] : ch.id === "beike" && skinOf(ch) === "kite" ? HOLD["beike-kite"] : ch.id === "xiancai" && skinOf(ch) === "feitie" ? HOLD["xiancai-feitie"] : ch.id === "lenie" && skinOf(ch) === "box" ? HOLD["lenie-box"] : HOLD[ch.id]); /* 这个人（穿着这款皮肤）用哪一套拿法 */
export const holdsAim = (ch) => !!(ch && HOLD[ch.id] && HOLD[ch.id].aim); /* 瞄准时也有自己的姿势（喜灵） */
export const hasHold = (ch) => !!(ch && HOLD[ch.id] && !ch.unarmed);
const angle = (p, h) => { const dx = h[0] - p[0], dy = h[1] - p[1]; return [Math.atan2(dy, dx), Math.max(3, Math.min(22, Math.hypot(dx, dy)))]; };

/* 照表算出一个姿势（和 strikes.js 出招的姿势一样的写法）。bodyY：骨架小人跑、跳的时候身子上下由骨架管，把现在的高低告诉这里 */
function make(ch, name, m, ground, bodyY, tip, dash) {
  const h = setOf(ch)[name](m), rig = bodyY != null;
  const q = { arm: 0, r: 20, w: h.w * RAD, lean: ((h.lean || 0) + (tip || 0)) * RAD, x: 0, y: rig ? bodyY : h.y || 0, leg: name === "run" ? m.sn * 0.8 : h.leg ?? 0.4, oa: 150 * RAD, or: 8, ow: (h.ow ?? 150) * RAD, rot: 0, tuck: ground ? 0 : h.tuck || 0, ws: 1, sh: 0 };
  if (ground && name !== "run" && !rig) q.y += 1.2 + m.b * 1.2; /* 呼吸：身子一沉一浮，脚不动 */
  settle(q, ground && !rig); /* 腿分得越开胯越低 */
  const body = h.pin && name === "idle" && !tip ? q : { ...q, x: 0, y: 0, drop: 0 }; /* 没钉住的手跟着身子一起动 */
  [q.arm, q.r] = angle(spot(body, SHO), h.hand); if (h.off) [q.oa, q.or] = angle(spot(body, SHOB), h.off);
  if (dash) { const t = dash.lean - q.lean; q.lean = dash.lean; q.arm += t; q.oa += t; if (h.stow) q.w += t; else if (h.dash != null) q.w = h.dash * RAD; if (!rig) { q.leg = dash.leg; q.y = 3; settle(q, ground); } } /* 闪避：上身整个扑下去。武器朝哪不变，背着的跟着身子转 */
  if (h.tip) { const s = spot(q, SHO), l = (ch.bladeLen || 40) + 1; const w = Math.PI - Math.asin(Math.max(-1, Math.min(1, (-2 - s[1] - Math.sin(q.arm) * q.r) / l))); q.w = h.tip === true ? w : q.w + (w - q.w) * h.tip; } /* tip 也可以是 0～1：贴多少 */ /* 武器尖贴着地拖 */
  if (h.two) { q.two = true; q.grip = h.grip; }
  if (ch.weapon === "bow") { q.pull = h.pull || 0; q.cant = 1; q.rel = 0; q.free = !h.string; }
  if (h.two || h.string) [q.oa, q.or] = offHand(q);
  if (h.slide) q.slide = h.slide;
  q.hold = name; q.tail0 = SHAFT[ch.id] ? SHAFT[ch.id][0] : h.tail0 || 0; q.tail = h.tail ?? q.tail0; q.behind = !!h.behind; q.stow = h.stow || null; q.thread = !!h.thread; q.over = !!h.over; q.drag = h.drag ?? !!h.tip; if (setOf(ch).low) q.low = true; q.plant = !!h.plant; if (h.plant) { const c = Math.cos(q.lean), s = Math.sin(q.lean), X = h.plant[0] - q.x, Y = h.plant[1] - q.y - q.drop + 26; q.stow = [X * c + Y * s, Y * c - X * s - 26]; } /* plant：插在地上不动，身子怎么歪都留在原地 */
  return q;
}

/* 站着时的姿势（出招从这起、收回到这）：不带呼吸，省得接招时抖 */
const RESTS = new Map();
export function restHold(ch, bare) {
  if (!hasHold(ch)) return null;
  const id = (bare ? ch.id + "-" : ch.id) + (setOf(ch) === HOLD[ch.id] ? "" : "+"); let q = RESTS.get(id); if (!q) RESTS.set(id, q = make(ch, "idle", { b: 0, an: 0, ph: 0, sn: 0, up: 0, bare: !!bare }, true)); return q;
}

const UP = -60 * RAD; /* 大招起手：武器都从前上方抡过去，不从背后绕 */
export const near = (a, b) => a + Math.round((b - a) / TAU) * TAU;
const smooth = (k) => k * k * (3 - 2 * k);
/* 后手这会儿实际在哪：两手握着的在柄上，捏着弦的在弦上 */
export function offHand(q) {
  if (!q.two && !(q.pull != null && !q.free && !(q.rel > 0))) return [q.oa, q.or];
  const L = q.lean, d = q.two ? q.grip || 6 : 9 + q.pull, x = SHO[0] + Math.cos(q.arm - L) * q.r - Math.cos(q.w - L) * d - SHOB[0], y = SHO[1] + Math.sin(q.arm - L) * q.r - Math.sin(q.w - L) * d - SHOB[1];
  return [Math.atan2(y, x) + L, Math.min(25, Math.hypot(x, y))];
}
const TURN = ["arm", "w", "ow"];
/* 从 a 换到 b：手和武器走近路转过去。背在背上、画在身后的，换到一半再换层。
   g：刚开始换的那一刻 b 的角度。往哪边转以它为准，免得跑步时手一摆就改成从另一边绕 */
function ease(a, b, k, g) {
  const q = { ...b, two: false, free: true }, go = (n, x, y) => { q[n] = x + (y - x) * k; }, turn = (n, x, y) => go(n, near(x, g[n]), near(y, g[n])), A = offHand(a), B = offHand(b);
  for (const n of ["r", "lean", "x", "y", "leg", "rot", "tuck", "sh", "drop"]) go(n, a[n] || 0, b[n] || 0);
  for (const n of TURN) turn(n, a[n] || 0, b[n]);
  turn("oa", A[0], B[0]); go("or", A[1], B[1]); go("ws", a.ws ?? 1, 1); go("tail", a.tail ?? b.tail0, b.tail); if (a.slide || b.slide) go("slide", a.slide || 0, b.slide || 0); if (b.pull != null) go("pull", a.pull || 0, b.pull);
  if (a.low || b.low) { const u = (v) => Math.atan2(Math.sin(v), Math.cos(v)), x = u(a.w); q.w = x + (u(b.w) - x) * k; q.low = b.low; } /* low：剑从身前底下绕到身后，不从头上、脖子旁边过 */
  if (k < 0.5) { q.behind = !!a.behind; q.stow = a.stow || null; q.over = !!a.over; q.plant = !!a.plant; }
  return q;
}
const goal = (b) => ({ arm: b.arm, w: b.w, ow: b.ow, oa: offHand(b)[0] });
/* 换多久：手挪得远就慢一点；闪避、挨打要快 */
function span(st, a, b) {
  if (st === "dodge" || st === "hurt") return 0.07; if (st === "ko" || st === "dead") return 0.25;
  const p = handOf(a), q = handOf(b); return 0.12 + 0.07 * Math.max(0, Math.min(1, (Math.hypot(p[0] - q[0], p[1] - q[1]) - 14) / 26));
}

/* 这一刻手里的家伙怎么拿。没登记的人返回 null（照原来的画）
   st：角色的状态（高尔德盾挡在身前时 o.guard，喜灵的拐杖不在手上时 o.bare）；o：anim、vx（朝前是正）、vy、ground、phase 跑步的步子、bodyY 见上面、cast 大招的姿势（rig.js 的 ultimatePose，只有经典要在这里混）、cloud 脚下的云（藤希，cloud.js 的 ride）
   闪避另给 dash：{ lean 身子扑多低（弧度）, up 往上往下冲, leg }，照跑步（往上往下照跳起来）的拿法，整个上身跟着扑下去
   mem 记着上一刻姿势的东西，和出招共用：换姿势、出招、收招都从手停的地方接着走 */
export function holdOf(ch, st, o) {
  if (!hasHold(ch)) return null;
  const H = setOf(ch), cl = o.cloud && H.cloud && (st === "idle" || st === "run" || st === "jump") ? o.cloud : null, now = cl ? "cloud" : o.bare ? st + "-" : st; /* 踩在云上：站、跑、跳是同一个姿势慢慢变 */
  const air = o.ground === false && !cl, d = st === "dodge" ? o.dash : null, name0 = cl ? "cloud" : d ? d.up ? "jump" : "run" : H[st] ? air ? "jump" : st : ALSO[st]; if (!name0) return null; /* 从台子边上走下去、挂在梯子上：脚下没东西，拄着的、拖着的都收起来 */
  const an = o.anim || 0, mem = o.mem, run = !d && name0 === "run", back = run && (o.vx || 0) < -20, ph = d ? 0 : o.phase ?? an * 14, name = back ? "idle" : name0; /* 倒着走：武器还是端在身前 */
  const m = { b: Math.sin(an * 3), an, ph, sn: Math.sin(ph), guard: !!o.guard, bare: !!o.bare, up: d ? 0 : Math.max(-1, Math.min(1, -(o.vy || 0) / 500)) };
  if (cl) m.c = cl; if (mem && mem.yx) m.yx = mem.yx; /* 「元宵」的小动作 */ if (mem && mem.cd) m.cd = mem.cd; /* 「糖霜」的 */ if (mem && mem.dr) m.dr = mem.dr; /* 「鹿铃」的 */ if (mem && mem.sh) m.sh = mem.sh; /* 「皮影戏」的 */ if (mem && mem.pd) m.pd = mem.pd; /* 「货郎」的 */ if (mem && mem.koi) m.koi = mem.koi; /* 「锦鲤」的 */ if (mem && mem.star) m.star = mem.star; /* 「追星」的 */ if (mem && mem.lava) m.lava = mem.lava; /* 「熔岩」的 */ if (mem && mem.kite) m.kite = mem.kite; /* 「纸鸢」的 */ if (mem && mem.box) m.box = mem.box; /* 「纸箱骑士」的 */ if (mem && mem.har) m.har = mem.har; /* 「丰年」的 */ if (mem && mem.ft) m.ft = mem.ft; /* 「飞帖」的 */
  let q = make(ch, name, m, !air, o.bodyY, back ? -5 : st === "hurt" ? -19 : st === "stun" ? Math.sin(an * 6) * 8 : 0, d); /* 挨打身子往后一仰，晕了左右晃 */
  if (st === "hurt" && !q.two) { q.oa = -160 * RAD; q.or = 19; } /* 空着的手甩出去 */
  if (run) { q.step = ph; if (back) { q.leg = m.sn * 0.65; settle(q, o.bodyY == null); } }
  if (mem) {
    if (mem.hs !== now) { /* 刚换过来 */
      const f = mem.hf = mem.sp && an >= mem.sa && an - mem.sa < 0.12 ? mem.sp : null; mem.hs = now; mem.h0 = an;
      if (f) { mem.hg = goal(q); mem.hT = span(st, f, q); }
    }
    const k = (an - mem.h0) / mem.hT; if (mem.hf && k >= 0 && k < 1) q = ease(mem.hf, q, smooth(k), mem.hg);
  }
  const c = o.cast; if (c && c.weight > 0) { const a = c.blade + c.lean, two = q.two, grip = q.grip; q = ease(q, { ...q, arm: a, w: a, r: 17, lean: c.lean, y: c.y, leg: c.spread, two: false }, c.weight, { arm: UP, w: UP, ow: q.ow, oa: offHand(q)[0] }); q.two = two; q.grip = grip; settle(q, !air); }
  if (mem) { mem.sp = q; mem.sa = an; }
  return q;
}

/* 闪避、下砸、落地这些不归这里管的姿势：画完记一下手和武器停在哪，接下来站着、出招就从那儿接着走，不会一下跳过去。
   arm、w、oa 都是画面上的角度 */
export function leftAt(mem, an, arm, r, w, lean, y, leg, oa = 150 * RAD, or = 8, ow = oa) {
  mem.sp = { arm, r, w, lean, x: 0, y, leg, oa, or, ow, rot: 0, tuck: 0, ws: 1, sh: 0, drop: 0 }; mem.sa = an; mem.hs = mem.sk = null;
}

/* 姿势自带的小东西：普利斯两手之间的红线、岩心拖剑的火星。hand / off 是两只手在画面上的位置 */
export function holdFx(g, q, hand, off, tip, an, px) {
  if (q.thread && off) {
    const sag = 7 + Math.sin(an * 2.2) * 1.5; g.save(); g.shadowBlur = 0; g.strokeStyle = "#d8604a"; g.lineWidth = px ? 2 : 1.4; g.lineCap = "round"; g.beginPath(); g.moveTo(hand[0], hand[1]);
    g.quadraticCurveTo((hand[0] + off[0]) / 2 + 5, Math.max(hand[1], off[1]) + sag, off[0], off[1]); g.stroke(); g.restore();
  }
  if (q.drag && tip) {
    g.save(); g.shadowBlur = 0; g.lineCap = "round";
    for (let i = 0; i < 3; i++) { const k = (an * 3.4 + i / 3) % 1; g.strokeStyle = i === 1 ? "#ffd9a0" : "#b9ab90"; g.globalAlpha = 0.75 * (1 - k); g.lineWidth = i === 1 ? 1.6 : 2.2; const x = tip[0] - 4 - k * (15 + i * 4), y = tip[1] - 1 - Math.sin(k * Math.PI) * (5 + i * 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3.5, y + (k - 0.5) * 3); g.stroke(); }
    g.restore();
  }
}
