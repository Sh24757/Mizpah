/* 伤害数字（2026-12-28，站长：「任何时候都能显示伤害，真伤白，回血绿，其他的伤害红，重击黄，一个伤害超过 20 就放大」，12-29 改成「超过 40，才会放大」）
   颜色、大小、怎么画都在这里；竞技场（arena.js）和不死长夜（game.js）用同一套，乱斗、争锋只拿颜色（它们有自己的字体和让位）。
   种类：true 真伤（白，比重击优先）、heavy 重击键打出来的（黄，普攻第三刀不算）、hit 其他伤害（红）、heal 回血（绿）、shield 护盾挡掉的（淡蓝，写「盾 -12」，免得和真伤的白混） */
export const NUM = { hit: "#ff4a55", heavy: "#ffd52e", true: "#ffffff", heal: "#5cf08c", shield: "#8fb8ff" };
export const NUM_BIG = 40; /* 超过这个数就放大（正好 40 不放大；2026-12-29 站长从 20 改成 40）（乱斗、争锋的血多得多，用它们自己的 BIG_HIT） */
export const kindOf = (pure, heavy) => (pure ? "true" : heavy ? "heavy" : "hit");
/* 字号：平时 17；超过 40 从 25 起，越疼越大，最多 34。small 是灼烧、法术这种一直跳的小字 */
export const numSize = (n, small) => (small ? (n > NUM_BIG ? 18 : 13) : n > NUM_BIG ? Math.min(34, Math.round(25 + (n - NUM_BIG) * 0.14)) : 17);
/* 做一个数字。刚冒出来的几个挨得太近，就往上找空位，不叠在一起 */
export function numText(list, x, y, n, kind, o = {}) {
  n = Math.max(1, Math.round(n)); const size = o.small && n <= NUM_BIG ? 13 : numSize(n, o.small);
  const q = { x, y, n, t: (o.pre || (kind === "heal" ? "+" : kind === "shield" ? "盾 -" : "")) + n + (o.post || ""), col: NUM[kind] || NUM.hit, kind, num: size, life: o.small ? 0.8 : 1, T: o.small ? 0.8 : 1 };
  const w = (a) => a.t.length * a.num * 0.3;
  for (let k = 0; k < 4; k++) { let hit = null; for (let i = list.length - 1, m = 0; i >= 0 && m < 24; i--, m++) { const p = list[i]; if (p.num && p.life > 0.45 && Math.abs(p.x - q.x) < w(p) + w(q) && Math.abs(p.y - q.y) < (p.num + q.num) * 0.42) { hit = p; break; } } if (!hit) break; q.y = hit.y - (hit.num + q.num) * 0.43; }
  list.push(q); return q;
}
/* 画一个数字：深色粗描边，亮的背景上白字也看得清；刚出来先大一下再缩回去。z：镜头拉远时补回来的倍数 */
export function drawNum(ctx, t, x, y, z = 1) {
  const age = (t.T || 1) - t.life, s = Math.round(t.num * z * (1 + (t.num > 20 ? 0.55 : 0.25) * Math.max(0, 1 - age / 0.12)));
  ctx.font = `900 ${s}px system-ui,sans-serif`; ctx.lineJoin = "round"; ctx.lineWidth = Math.max(3, s * 0.24); ctx.strokeStyle = "rgba(20,10,28,.92)";
  ctx.strokeText(t.t, x, y); ctx.fillStyle = t.col; ctx.fillText(t.t, x, y);
}
/* 带「回」字和「+数字」的绿字（缝补 +12、回溯 +20、生命 +10）：招式自己已经写了回多少，不再另外跳一个 */
const GREEN = new Set(["#9ff0b0", "#9ff0d8", "#90ffc1", "#7dff8a"]);
export const healLabel = (t, col) => GREEN.has(col) && /\+\s?\d/.test(t);

/* 乱斗、争锋一下就是几百上千，「超过 40」照搬会每一下都放大。按血量换算：乱斗一下打掉一成半的血才放大，争锋打得久、一下掉得少，超过 6% 就放大。量过：竞技场十下里约一下放大，乱斗三到五下里一下，争锋小伤害多，十下里约一下 */
export const BIG_HIT = 0.15, BIG_MOBA = 0.06;
/* 血量记账：hp 每变一次都记下来。打中的地方自己跳数字、把账清掉；没人跳的（吸血、斩杀、复活、一点点回血……以后新加的也算）由 owed 补上，所以不会漏 */
export function bookHp(f, v) {
  const d = v - f._hp; f._hp = v; if (!(d < 0 || d > 0)) return;
  if (d < 0) f.owe = (f.owe || 0) - d; else if (!(v - d <= 0 && (f.infinite || v <= 1))) { f.gain = (f.gain || 0) + d; if (d >= 2 * (f.hpK || 1)) f.gainNow = true; } /* 木桩打空了自己回满、锁血留的那 1 点，不算回血 */
}
/* 已经跳了 n 点伤害：从账上划掉。没跳过的（比如闲材血转盾花掉的）还留着，等 owed 来补 */
export const paid = (f, n) => { const r = (f.owe || 0) - n; f.owe = r >= 1 ? r : 0; };
export const clearHp = (f) => { f.owe = f.gain = f.oweT = f.gainT = 0; f.gainNow = false; };
/* 没有类的对象（不死长夜的主角、乱斗和争锋的人）也记账。k：血是竞技场的多少倍，掉回多少才算「一下」跟着变 */
export function watchHp(o, k = 1) { o.hpK = k; o._hp = o.hp; Object.defineProperty(o, "hp", { get() { return this._hp; }, set(v) { bookHp(this, v); }, enumerable: true, configurable: true }); return o; }
/* 每帧问一次：还欠着没跳的数字。一下回得多的马上跳；一点一点回的攒够 0.6 秒跳一次 */
export function owed(f, dt, show) {
  if (f.owe > 0) { f.oweT = (f.oweT || 0) + dt; if (f.owe >= 1 && (f.owe >= 4 * (f.hpK || 1) || f.oweT >= 0.6)) { show(f.owe, "hit"); f.owe = 0; } if (!f.owe) f.oweT = 0; }
  if (f.gain > 0) { f.gainT = (f.gainT || 0) + dt; if (f.gain >= 1 && (f.gainNow || f.gainT >= 0.6)) { show(f.gain, "heal", { small: !f.gainNow }); f.gain = 0; f.gainNow = false; } if (!f.gain) f.gainT = 0; }
}
