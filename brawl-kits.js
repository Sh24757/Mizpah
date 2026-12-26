/* 长夜乱斗里每个角色怎么打（2026-12-26）。站长要的：每个人的攻击都不一样，照手里的武器来。
   名字和特点跟别的模式一样（characters.js 的大招、被动），只是换成从上往下看的打法。
   一个角色一段：
     hp 血、spd 跑多快、ammo 几格弹药、reload 几秒回一格、dash 冲刺冷却、need 打中几下攒满大招
     reach 打得到多远、range 想站多远打、kite 离敌人至少多远（远程才写）—— 人机照这几个走位
     aim 瞄准时画什么：arc 扇形、line 一条、fan 散开、ring 自己身边一圈、spot 落在一个地方；r 多远，a 张多开，w 半宽，R 落点多大
     time(u, n) 第 n 下普攻的动作：t 一共多久，a0 几秒打出去，lock 多久后能接下一下。别的字段（ram、grab、cmd）是告诉人物模型用哪个姿势
     fire 打出去的那一刻；go 冲刺；again 冲刺冷却里再按一次；sup 大招（pw 威力倍数：尘洛复刻别人的是 0.8）
     tick 每一帧；hurt 挨打前（改 h.dmg，返回 false = 这一下不算）；deal 打中以后；mul 伤害倍数；down 要倒下时（返回 true = 没倒）；land 冲完
     wantSup 人机什么时候放大招（返回 [角度, 落点偏移]），wantDash 人机什么时候冲
   E 是 brawl.js 给的工具箱（打扇形、打一条线、丢东西、地上留一片、击退、眩晕、减速、灼烧、护盾、特效……） */
import { drawBall, drawOrb } from "./xiling.js?v=1798305750";

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k);
const HAND = 27; /* 出手的地方离地多高 */
const cos = Math.cos, sin = Math.sin;

/* ================= 特效 ================= */
/* 弯弯的一道刀光：扫过 a 两边各 half，dir -1 反着扫；k 过了几成；thick 多厚（占半径几成）；c0 芯子，c1 外面 */
function cut(g, x, y, r, a, half, dir, k, thick, c0, c1) {
  const head = clamp(k * 2.2, 0, 1), tail = clamp(k * 1.9 - 0.65, 0, 1), fade = 1 - clamp((k - 0.45) / 0.55, 0, 1); if (head - tail < 0.02) return;
  const at = (t) => a + dir * half * (2 * t - 1);
  g.save(); g.translate(x, y); g.globalAlpha *= fade;
  for (const [c, th, R] of [[c1, thick, r], [c0, thick * 0.42, r * 0.985]]) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i <= 18; i++) { const q = at(lerp(tail, head, i / 18)); g.lineTo(cos(q) * R, sin(q) * R); }
    for (let i = 18; i >= 0; i--) { const t = i / 18, q = at(lerp(tail, head, t)), w = R * (1 - th * Math.sin(Math.PI * Math.pow(t, 0.7))); g.lineTo(cos(q) * w, sin(q) * w); }
    g.closePath(); g.fill();
  }
  g.restore();
}
/* 刺出去的一下：两头尖的长条，先伸出去再收细 */
function poke(g, x, y, a, r0, r1, w, k, c0, c1) {
  const go = out(clamp(k * 3, 0, 1)), e = 1 - clamp((k - 0.35) / 0.65, 0, 1), L = lerp(r0, r1, go); g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha *= e;
  for (const [c, q] of [[c1, 1], [c0, 0.45]]) { g.fillStyle = c; g.beginPath(); g.moveTo(r0, 0); g.quadraticCurveTo(lerp(r0, L, 0.6), -w * q, L, 0); g.quadraticCurveTo(lerp(r0, L, 0.6), w * q, r0, 0); g.fill(); }
  g.restore();
}
/* 地上推开的一圈 */
function hoop(g, x, y, r, k, c, w = 6) { g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = c; g.lineWidth = w * (1 - k * 0.7); g.beginPath(); g.arc(x, y, Math.max(1, r * out(k)), 0, TAU); g.stroke(); g.restore(); }
/* 从地里冒出来的一根石头 */
function spike(g, x, y, s, k, seed) {
  const up = k < 0.18 ? out(k / 0.18) : k > 0.68 ? 1 - (k - 0.68) / 0.32 : 1, h = s * 1.35 * up; if (h < 1) return; const lean = ((seed * 37) % 10 - 5) * 0.03;
  g.save(); g.translate(x, y); g.globalAlpha *= k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1; g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(5, 3, s * 0.8, s * 0.3, 0, 0, TAU); g.fill(); g.transform(1, 0, lean, 1, 0, 0);
  for (const [dx, dw, dh] of [[-s * 0.42, 0.42, 0.62], [s * 0.4, 0.4, 0.55], [0, 0.56, 1]]) { const w = s * dw, H = h * dh; g.fillStyle = "#6d5b43"; g.beginPath(); g.moveTo(dx - w, 3); g.lineTo(dx - w * 0.25, -H); g.lineTo(dx + w * 0.2, -H * 0.9); g.lineTo(dx + w, 3); g.closePath(); g.fill(); g.fillStyle = "#a08a68"; g.beginPath(); g.moveTo(dx - w, 3); g.lineTo(dx - w * 0.25, -H); g.lineTo(dx, -H * 0.45); g.lineTo(dx - w * 0.1, 3); g.closePath(); g.fill(); g.strokeStyle = "rgba(255,240,205,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx - w * 0.25, -H); g.lineTo(dx, -H * 0.45); g.stroke(); }
  g.restore();
}
/* 藤鞭：手先走，鞭梢慢半拍甩出去 */
function whip(g, x, y, a, r, k, dir) {
  const p = clamp(k / 0.42, 0, 1), back = clamp((k - 0.5) / 0.5, 0, 1), R = r * (0.35 + 0.65 * out(p)) * (1 - 0.55 * back), at = (lag) => a + dir * lerp(-1.25, 0.16, out(clamp(p * 1.25 - lag, 0, 1))) + dir * back * 0.4;
  const P = [[0, 0], [cos(at(0)) * R * 0.38, sin(at(0)) * R * 0.38], [cos(at(0.16)) * R * 0.74, sin(at(0.16)) * R * 0.74], [cos(at(0.25)) * R, sin(at(0.25)) * R]];
  const pt = (t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]); };
  g.save(); g.translate(x, y); g.globalAlpha *= 1 - clamp((k - 0.7) / 0.3, 0, 1); g.lineCap = "round";
  for (const [c, w] of [["#2b5a2e", 8], ["#78c25c", 5], ["#dcffc0", 1.8]]) { g.strokeStyle = c; for (let i = 0; i < 14; i++) { const [x0, y0] = pt(i / 14), [x1, y1] = pt((i + 1) / 14); g.lineWidth = Math.max(0.8, w * (1 - i / 17)); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } }
  g.fillStyle = "#9be07a"; for (let i = 3; i < 13; i += 2) { const [X, Y] = pt(i / 13), q = at(0) + (i % 4 < 2 ? 1 : -1) * 1.1; g.save(); g.translate(X, Y); g.rotate(q); g.beginPath(); g.ellipse(7, 0, 7, 3, 0, 0, TAU); g.fill(); g.restore(); }
  const [tx, ty] = pt(1); if (p >= 1) { g.fillStyle = "#f4ffe2"; g.beginPath(); g.arc(tx, ty, 9 * (1 - back), 0, TAU); g.fill(); }
  g.restore();
}
/* 尘洛画的图：几个角的一笔 */
function sign(g, x, y, r, n, k, turn = 0) {
  const step = n === 8 ? 3 : 1, p = clamp(k / 0.4, 0, 1) * n, e = 1 - clamp((k - 0.5) / 0.5, 0, 1); g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha *= e; g.lineJoin = "round"; g.lineCap = "round";
  for (const [c, w] of [["rgba(242,220,138,.35)", 7], ["#fff6cf", 2.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(r, 0); for (let i = 1; i <= Math.ceil(p); i++) { const f = Math.min(1, p - i + 1), a0 = (i - 1) * step * TAU / n, a1 = i * step * TAU / n; g.lineTo(lerp(cos(a0), cos(a1), f) * r, lerp(sin(a0), sin(a1), f) * r); } g.stroke(); }
  g.restore();
}
const leafRing = (g, x, y, r, k, n = 14) => { g.save(); g.translate(x, y); g.globalAlpha *= 1 - clamp((k - 0.6) / 0.4, 0, 1); for (let i = 0; i < n; i++) { const a = i * TAU / n + k * 7, q = r * (0.55 + 0.45 * ((i * 7) % 5) / 5) * out(clamp(k * 2.4, 0, 1)); g.save(); g.translate(cos(a) * q, sin(a) * q); g.rotate(a + 1.7); g.fillStyle = i % 3 ? "#8fd86e" : "#e2ffc8"; g.beginPath(); g.ellipse(0, 0, 9, 3.6, 0, 0, TAU); g.fill(); g.restore(); } g.restore(); };
const flame = (g, x, y, s, t, c = "#ff9a3c") => { g.save(); g.translate(x, y); for (const [q, col] of [[1, c], [0.55, "#ffe9a0"]]) { const w = s * 0.5 * q, h = s * (1.1 + 0.18 * sin(t * 17 + x)) * q; g.fillStyle = col; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * 1.1, -h * 0.5, sin(t * 11 + x) * w * 0.6, -h); g.quadraticCurveTo(w * 1.1, -h * 0.5, w, 0); g.quadraticCurveTo(0, w * 0.7, -w, 0); g.fill(); } g.restore(); };

/* 飞着的东西。画的时候原点已经在它身上（g 平移好了，没转） */
const moonShape = (g, s, w, c0, c1) => { g.rotate(s.ang); const k = s.d / s.range, e = 1 - clamp((k - 0.8) / 0.2, 0, 1); g.globalAlpha *= e; for (const [c, q] of [[c1, 1], [c0, 0.5]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-w * 0.5, -w); g.quadraticCurveTo(w * 0.62, -w * 0.5, w * 0.62, 0); g.quadraticCurveTo(w * 0.62, w * 0.5, -w * 0.5, w); g.quadraticCurveTo(w * (0.62 - 0.55 * q), w * 0.42, w * (0.62 - 0.55 * q), 0); g.quadraticCurveTo(w * (0.62 - 0.55 * q), -w * 0.42, -w * 0.5, -w); g.fill(); } };
const arrowShape = (g, s, L, big) => {
  g.rotate(s.ang); g.lineCap = "round"; const tr = g.createLinearGradient(-L * (big ? 4 : 2.6), 0, -L * 0.5, 0); tr.addColorStop(0, "rgba(168,224,122,0)"); tr.addColorStop(1, big ? "rgba(214,255,176,.85)" : "rgba(200,240,160,.5)"); g.fillStyle = tr; g.beginPath(); g.moveTo(-L * (big ? 4 : 2.6), 0); g.lineTo(0, -(big ? 13 : 3.4)); g.lineTo(0, big ? 13 : 3.4); g.fill();
  g.strokeStyle = big ? "#f4ffe6" : "#d9c9a3"; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(-L, 0); g.lineTo(4, 0); g.stroke(); g.fillStyle = big ? "#ffffff" : "#eef0f4"; const h = big ? 11 : 6; g.beginPath(); g.moveTo(h * 1.8, 0); g.lineTo(-h * 0.4, -h); g.lineTo(0, 0); g.lineTo(-h * 0.4, h); g.fill();
  g.strokeStyle = "#c84a4a"; g.lineWidth = big ? 4 : 2.2; for (const q of [-L, -L + 6]) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q - 7, -5); g.moveTo(q, 0); g.lineTo(q - 7, 5); g.stroke(); }
};
const shard = (n) => (g, s) => { g.rotate(s.ang + s.d * 0.02); g.fillStyle = "rgba(242,220,138,.35)"; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.fillStyle = "#fff3c0"; g.strokeStyle = "#c79a3c"; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n; g.lineTo(cos(a) * 9, sin(a) * 9); } g.closePath(); g.fill(); g.stroke(); };
const waterDrop = (big) => (g, s) => { const r = big ? 15 : 11, w = 1 + 0.12 * sin(s.d * 0.09); g.rotate(s.ang); g.fillStyle = "rgba(110,215,235,.3)"; g.beginPath(); g.moveTo(-r * 4, 0); g.quadraticCurveTo(-r, -r * 1.1, 0, -r); g.lineTo(0, r); g.quadraticCurveTo(-r, r * 1.1, -r * 4, 0); g.fill(); g.fillStyle = "#3fa9c4"; g.beginPath(); g.ellipse(0, 0, r * w, r / w, 0, 0, TAU); g.fill(); g.fillStyle = "#8ee6ee"; g.beginPath(); g.ellipse(r * 0.15, -r * 0.15, r * 0.72, r * 0.62, 0, 0, TAU); g.fill(); g.fillStyle = "#f2ffff"; g.beginPath(); g.ellipse(r * 0.3, -r * 0.4, r * 0.28, r * 0.17, -0.5, 0, TAU); g.fill(); };

/* 地上的水潭 */
function poolDraw(g, z) {
  const k = Math.min(1, (z.T - z.t) * 5, z.t * 2), r = z.r * k; g.save(); g.translate(z.x, z.y); g.fillStyle = "rgba(26,96,124,.72)"; g.beginPath(); g.ellipse(0, 0, r, r * 0.86, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(84,190,205,.45)"; g.beginPath(); g.ellipse(-r * 0.1, -r * 0.08, r * 0.74, r * 0.6, 0, 0, TAU); g.fill();
  g.strokeStyle = "rgba(205,250,250,.75)"; g.lineWidth = 2; for (let i = 0; i < 2; i++) { const p = (z.age * 0.7 + i / 2) % 1; g.globalAlpha = (1 - p) * k; g.beginPath(); g.ellipse(0, 0, r * p, r * p * 0.86, 0, 0, TAU); g.stroke(); } g.restore();
}
const addPool = (E, u, x, y, t = 4.5) => { const mine = E.S.zones.filter((z) => z.u === u && z.kind === "pool"); if (mine.length >= 3) mine[0].t = Math.min(mine[0].t, 0.3); E.zone({ u, x, y, r: 64, t, kind: "pool", slow: 0.35, dps: 170, draw: poolDraw }); E.snd(u)?.shoot(null, "pool"); };
const pools = (E, u) => E.S.zones.filter((z) => z.u === u && z.kind === "pool" && z.t > 0.25);
/* 出手的时候手在哪 */
const muzzle = (u, a, d = 22) => ({ x: u.x + cos(a) * d, y: u.y + sin(a) * d });
const swipe = (E, u, a, r, half, dir, thick, c0, c1, t = 0.26) => E.fx({ t, draw: (g, k) => cut(g, u.x, u.y - HAND - u.z, r, a, half, dir, k, thick, c0, c1) });

/* ================= 十三个人 ================= */
export const KITS = {};
const kit = (id, o) => { KITS[id] = { id, ammo: 3, reload: 1, dash: 2.2, need: 5, slow: 0.85, moves: ["l1", "l2", "l3"], reach: 130, range: 95, kite: 0, sound: "swing", ...o }; };
const quick = (u, n) => (n === 2 ? { t: 0.36, a0: 0.1, a1: 0.2, lock: 0.3 } : { t: 0.27, a0: 0.07, a1: 0.15, lock: 0.2 });
/* 人机：看得见的目标在 d 以内就放 */
const within = (R) => (E, u, t, d) => (d < R ? [E.ang(u, t)] : null);

/* 乐尼：阔剑。打中两下，下一剑带出一道新月斩 */
kit("lenie", {
  hp: 4000, spd: 238, reload: 0.92, need: 5, reach: 134, range: 98,
  aim: { atk: { k: "arc", r: 134, a: 2 }, sup: { k: "line", r: 760, w: 66 } },
  say: { atk: ["斩", "阔剑挥一大片，第三下最重"], dash: ["闪攻", "冲刺途中能出剑，砍得更远更痛"], sup: ["破魔", "一道巨大的新月斩，什么都挡不住；打中的人 6 秒放不了大招，护盾也没了"], trait: ["破魔斩", "打中两下，下一剑多带一道飞出去的新月斩"] },
  time: quick,
  fire(E, u, a, n, flash) {
    const r = flash ? 152 : 134, moon = u.k.moon > 0; swipe(E, u, a, r, 1.08, n === 1 ? -1 : 1, 0.44, "#fffdf0", "#ffc964");
    const H = E.arc(u, a, r, 2.05, { dmg: (n === 2 ? 620 : 500) * (flash ? 1.3 : 1), kb: n === 2 ? 330 : 120, heavy: n === 2 });
    if (moon) { u.k.moon = 0; E.snd(u)?.shoot(u.char.id, "wave"); E.shot({ u, ...muzzle(u, a, 40), ang: a, spd: 780, range: 380, w: 40, dmg: 520, pierce: true, kb: 200, draw: (g, s) => moonShape(g, s, 42, "#ffffff", "#ffd27a") }); }
    else if (H.length) { u.k.hits = (u.k.hits || 0) + 1; if (u.k.hits >= 2) { u.k.hits = 0; u.k.moon = 5; } }
  },
  tick(E, u, dt) { if (u.k.moon > 0) u.k.moon -= dt; },
  aura: (u) => u.k.moon > 0 ? "#ffe08a" : null,
  sup(E, u, a, v, pw) { E.later(u, 0.12, () => { E.shake(u, 6); E.shot({ u, ...muzzle(u, a, 46), ang: a, spd: 860, range: 760, w: 66, dmg: 1150 * pw, pierce: true, thru: true, kb: 420, heavy: true, eat: true, charge: 0, hit: (t) => { t.sealT = 6; t.shield = 0; t.guardT = 0; E.text(t.x, t.y - 96, "破魔", "#e2c8ff"); }, draw: (g, s) => moonShape(g, s, 72, "#ffffff", "#ffcf6e") }); }); },
  wantSup: within(520), wantDash: "in"
});

/* 未结：细剑。一次出剑连刺三下，打中就回血 */
kit("weijie", {
  hp: 2800, spd: 234, reload: 0.95, need: 7, reach: 178, range: 140,
  aim: { atk: { k: "line", r: 178, w: 24 }, sup: { k: "self", r: 60 } },
  say: { atk: ["三段刺", "细剑往前连刺三下，又窄又远"], dash: ["闪攻", "冲刺途中能出剑"], sup: ["第二条命", "第一次放：存一条命，倒下时站起来；之后再放：4 秒里打得更痛、跑得更快"], trait: ["永不结束", "刺中就回血，不挨打时回血也更快"] },
  time: () => ({ t: 0.36, a0: 0.06, a1: 0.27, hits: [0.06, 0.13, 0.2], lock: 0.28 }),
  fire(E, u, a, n, flash) {
    const off = [[-0.13, 0.1, 0], [0.12, -0.1, 0], [0.05, -0.05, 0]][n], heal = { n: 0 };
    for (let i = 0; i < 3; i++) E.later(u, i * 0.07, () => { const q = a + off[i], R = flash ? 196 : 178; E.fx({ t: 0.17, draw: (g, k) => poke(g, u.x, u.y - HAND - u.z, q, 18, R, 11, k, "#ffffff", "#8cc4ff") }); const H = E.line(u, q, R, 21, { dmg: 168 * (flash ? 1.25 : 1), kb: i === 2 ? 150 : 40, charge: 0.4 }); if (H.length && !heal.n++) E.heal(u, 100); if (i) E.snd(u)?.swing(false, "weijie"); });
  },
  regen: 1.5, cry: (E, u) => (!u.spare && !u.k.spent ? "第二条命" : "强化"),
  sup(E, u, a, v, pw) {
    if (!u.spare && !u.k.spent) { u.spare = 0.5 * pw; u.k.spent = 1; E.fx({ t: 0.7, draw: (g, k) => { hoop(g, u.x, u.y, 90, k, "#9fd1ff"); g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = "#dff0ff"; g.lineWidth = 3; g.beginPath(); g.ellipse(u.x, u.y - 78 - 20 * k, 15, 5, 0, 0, TAU); g.stroke(); g.restore(); } }); }
    else { u.rageT = 4; u.rageK = 1.4; E.fx({ t: 0.5, draw: (g, k) => hoop(g, u.x, u.y, 110, k, "#ffe08a") }); }
  },
  wantSup: (E, u, t, d) => (!u.spare && !u.k.spent) || d < 240 ? [E.ang(u, t)] : null, wantDash: "in"
});

/* 塞连斯：双手重剑。抡一大圈，抡的时候推不动他 */
kit("selians", {
  hp: 5150, spd: 220, ammo: 2, reload: 1.18, need: 4, slow: 0.7, reach: 162, range: 105, dash: 2.4, heavy: true, sound: "heavy",
  aim: { atk: { k: "arc", r: 158, a: 3.7 }, sup: { k: "spot", r: 100, R: 185, fix: true } },
  say: { atk: ["抡剑", "重剑抡开一大圈，慢，但是痛"], dash: ["顶肩", "用肩膀撞过去，把人撞开"], sup: ["静默之誓", "2.5 秒推不动、打不死，举剑劈下一道震荡，近处的人眩晕"], trait: ["无言的护卫", "抡剑的时候推不动、打不断，还少掉三成半的血"] },
  time: () => ({ t: 0.56, a0: 0.19, a1: 0.35, lock: 0.46 }),
  begin(E, u) { u.armorT = Math.max(u.armorT, 0.42); u.k.hold = E.S.time + 0.42; },
  hurt(E, u, h) { if (E.S.time < (u.k.hold || 0)) h.dmg *= 0.65; },
  fire(E, u, a, n) {
    const dir = n === 1 ? -1 : 1; swipe(E, u, a, 160, 1.9, dir, 0.52, "#ffffff", "#cfc3ae", 0.34); E.fx({ t: 0.5, under: true, draw: (g, k) => { g.save(); g.globalAlpha *= 0.5 * (1 - k); g.strokeStyle = "#e9dcc4"; g.lineWidth = 3; g.beginPath(); g.arc(u.x, u.y, 146, a - 1.5, a + 1.5); g.stroke(); g.restore(); } });
    for (let i = -2; i <= 2; i++) E.dust(u.x + cos(a + i * 0.6) * 130, u.y + sin(a + i * 0.6) * 130, 2);
    E.arc(u, a, 162, 3.7, { dmg: 960, kb: 340, heavy: true }); E.shake(u, 4);
  },
  go(E, u, a) { E.run(u, a, 150, 0.22, { inv: false, armor: true, dmg: 320, kb: 460, stun: 0.25, move: "dash" }); },
  sup(E, u, a, v, pw) {
    u.lockT = 2.5; u.armorT = Math.max(u.armorT, 2.5); u.rootT = 0.5; E.fx({ t: 0.5, draw: (g, k) => { g.save(); g.globalAlpha *= 0.8 * k; g.strokeStyle = "#ffd9a0"; g.lineWidth = 3; g.beginPath(); g.arc(u.x, u.y, 60 * (1 - k) + 14, 0, TAU); g.stroke(); g.restore(); } });
    E.later(u, 0.5, () => { const x = u.x + cos(a) * 100, y = u.y + sin(a) * 100; E.shake(u, 10, 420); E.snd(u)?.land(true); E.ring(x, y, 185, { u, dmg: 1300 * pw, kb: 420, stun: 0.6, heavy: true, charge: 0 }); E.fx({ t: 0.5, under: true, draw: (g, k) => { hoop(g, x, y, 190, k, "#c3e9ff", 12); hoop(g, x, y, 130, k, "#ffffff", 6); g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = "#3a3550"; g.lineWidth = 4; for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + 0.3; g.beginPath(); g.moveTo(x + cos(q) * 20, y + sin(q) * 20); g.lineTo(x + cos(q + 0.12) * 80, y + sin(q + 0.12) * 80); g.lineTo(x + cos(q) * 165, y + sin(q) * 165); g.stroke(); } g.restore(); } }); }, true);
  },
  wantSup: (E, u, t, d) => (d < 210 || u.hp < u.max * 0.25) ? [E.ang(u, t)] : null, wantDash: "in"
});

/* 西蒙：弓。飞得越远越痛，第三箭能穿过去 */
kit("ximeng", {
  hp: 3500, spd: 218, reload: 1.05, need: 5, reach: 620, range: 430, kite: 250, dash: 3, sound: "arrow", spd2: 1080,
  aim: { atk: { k: "line", r: 640, w: 10 }, sup: { k: "line", r: 1100, w: 26 } },
  say: { atk: ["放箭", "又直又远，飞得越远越痛，第三箭能穿过去"], dash: ["跳步射击", "跳开一段，顺手射最近的人一箭"], sup: ["放不下的一箭", "蓄一下力，射出会拐弯、能穿墙的重箭，把人远远打飞"], trait: ["记仇", "挨打后 4 秒，箭的伤害多两成"] },
  time: (u, n) => (n === 2 ? { t: 0.5, a0: 0.16, a1: 0.24, lock: 0.42 } : { t: 0.38, a0: 0.1, a1: 0.18, lock: 0.3 }),
  fire(E, u, a, n) { const big = n === 2; E.shot({ u, ...muzzle(u, a), ang: a, spd: 1080, range: 640, r: 7, dmg: big ? 760 : 610, far: 0.6, pierce: big, kb: big ? 220 : 60, draw: (g, s) => arrowShape(g, s, big ? 40 : 32) }); },
  mul: (E, u) => (E.S.time - u.hurtAt < 4 ? 1.2 : 1), aura: (u, t) => (t - u.hurtAt < 4 ? "#ff7a7a" : null),
  go(E, u, a) { E.run(u, a, 175, 0.24, { hop: 46 }); const t = E.near(u, 640, true); if (t) E.later(u, 0.08, () => { const q = E.ang(u, t); u.face = cos(q) < 0 ? -1 : 1; E.act(u, "attack", "air", { t: 0.3, a0: 0.02, a1: 0.1 }, q); E.snd(u)?.shoot(null, "arrow"); E.shot({ u, ...muzzle(u, q), ang: q, spd: 1080, range: 640, r: 7, dmg: 430, kb: 120, draw: (g, s) => arrowShape(g, s, 32) }); }); },
  sup(E, u, a, v, pw) {
    u.rootT = 0.34; E.act(u, "attack", "heavy", { t: 0.7, a0: 0.34, a1: 0.44 }, a); E.fx({ t: 0.34, draw: (g, k) => { g.save(); g.globalAlpha *= 0.75; g.strokeStyle = "#dfffc0"; g.lineWidth = 2 + 4 * k; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(u.x + cos(a) * 30, u.y - HAND + sin(a) * 30); g.lineTo(u.x + cos(a) * (60 + 420 * k), u.y - HAND + sin(a) * (60 + 420 * k)); g.stroke(); g.restore(); } });
    E.later(u, 0.34, () => { E.snd(u)?.shoot(null, "big"); E.shake(u, 7); E.push(u, a + Math.PI, 620, true); E.shot({ u, ...muzzle(u, a, 30), ang: a, spd: 980, range: 1100, r: 24, dmg: 1250 * pw, pierce: true, thru: true, home: 1.9, kb: 900, heavy: true, charge: 0, draw: (g, s) => arrowShape(g, s, 66, true) }); }, true);
  },
  wantSup: within(760), wantDash: "out"
});

/* 闲材：两把短刀。贴身很快，打中点蜡烛，大招一次烧光 */
kit("xiancai", {
  hp: 2850, spd: 244, ammo: 4, reload: 0.8, need: 8, slow: 0.95, reach: 116, range: 78, dash: 3.6,
  aim: { atk: { k: "arc", r: 116, a: 1.8 }, sup: { k: "ring", r: 320 } },
  say: { atk: ["双刀", "左右各一刀，出手最快；打中会点着人"], dash: ["遁地", "钻进地里跑一段，谁也打不到，钻出来再划一刀"], sup: ["焚卷", "把附近的人身上的蜡烛一次烧光，蜡烛越多越痛，自己也多一层护盾；放完马上能再遁地"], trait: ["记录", "每打中一次，在对方身上点一根蜡烛，最多五根"] },
  time: (u) => { const k = u.quickT > 0 ? 0.75 : 1; return { t: 0.3 * k, a0: 0.05 * k, a1: 0.17 * k, lock: 0.19 * k }; },
  fire(E, u, a, n, flash) {
    const m = flash ? 1.25 : 1, hot = { dmg: 205 * m, kb: 60, charge: 0.5, burn: [55, 2.4] }; swipe(E, u, a + 0.25, 116, 0.95, 1, 0.34, "#fff4e2", "#ff8f4a", 0.2); const H = E.arc(u, a, 116, 1.8, { ...hot, mark: 1 });
    E.later(u, 0.08, () => { swipe(E, u, a - 0.25, 104, 0.95, -1, 0.34, "#fff4e2", "#ffb36a", 0.2); E.arc(u, a, 116, 1.8, { ...hot, mark: H.length ? 0 : 1 }); E.snd(u)?.swing(false, "xiancai"); });
  },
  go(E, u, a) { E.dive(u, a, 0.75, () => { E.fx({ t: 0.35, draw: (g, k) => { hoop(g, u.x, u.y, 96, k, "#ff9a5c", 7); } }); for (let i = 0; i < 7; i++) E.dust(u.x + cos(i) * 24, u.y + sin(i) * 14, 2, "#7a5c40"); E.ring(u.x, u.y, 96, { u, dmg: 360, kb: 200, mark: 1, burn: [70, 2.4] }); }); },
  sup(E, u, a, v, pw) {
    let n = 0; E.shake(u, 6); E.fx({ t: 0.55, under: true, draw: (g, k) => { hoop(g, u.x, u.y, 320, k, "#ff9a5c", 10); hoop(g, u.x, u.y, 210, k, "#ffd98a", 5); } });
    for (const t of E.S.units) { const m = Math.max(t.marks, u.K === KITS.xiancai ? 0 : 2); /* 尘洛学去的：没点过也当有两根 */ if (t === u || t.dead || t.dive || !m || E.dist(u, t) > 320) continue; n = Math.max(n, m); t.marks = 0; E.fx({ t: 0.7, draw: (g, k) => { g.save(); g.globalAlpha *= 1 - k * k; for (let i = 0; i < m + 2; i++) { const q = i * 2.4; flame(g, t.x + cos(q) * 18, t.y + sin(q) * 8 - 6 * i * k, 26 + 6 * m * (1 - k), E.S.time); } g.restore(); } }); E.hit(t, (150 + 200 * m) * pw, u, { ang: E.ang(u, t), kb: 160, heavy: true, charge: 0, burn: [90, 3], stun: m >= 5 ? 0.8 : 0 }); }
    if (n) E.shield(u, u.max * 0.05 * n, 5); u.dashCd = 0; u.quickT = 3;
  },
  wantSup: (E, u, t, d) => (d < 290 && t.marks >= 3 ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 岩心：石头剑当锤子砸。地上一路冒出石头 */
kit("yanxin", {
  hp: 5200, spd: 198, ammo: 2, reload: 1.35, need: 4, slow: 0.5, reach: 250, range: 170, dash: 3, heavy: true, sound: "heavy",
  aim: { atk: { k: "line", r: 262, w: 44 }, sup: { k: "ring", r: 210 } },
  say: { atk: ["砸地", "石头从脚下一路冒到前面，慢，但是宽"], dash: ["沉步", "往前重重踏一步，途中只掉一半血，落脚震开身边的人"], sup: ["恒定", "2 秒里谁也碰不到他，自己也不能动；结束时石头炸开"], trait: ["不动如岩", "打人、挨打都会变硬，最多少掉两成五的血"] },
  time: () => ({ t: 0.66, a0: 0.24, a1: 0.42, lock: 0.56 }),
  fire(E, u, a) {
    const once = new Set(); E.shake(u, 5); E.snd(u)?.land(true);
    [58, 112, 166, 220].forEach((d, i) => E.later(null, i * 0.065, () => { const x = u.k.sx + cos(a) * d, y = u.k.sy + sin(a) * d; if (E.wall(x, y) === true) return; E.fx({ t: 0.75, y: y + 6, draw: (g, k) => spike(g, x, y, 34 + i * 2, k, i + Math.round(x)) }); E.dust(x, y, 3, "#a08a68"); E.ring(x, y, 46, { u, dmg: 850, kb: 210, ang: a, once, heavy: true, stun: 0.16 }); }));
    u.k.sx = u.x; u.k.sy = u.y;
  },
  go(E, u, a) { E.run(u, a, 125, 0.26, { inv: false, armor: true, soft: 0.5, end: () => { E.shake(u, 4); E.fx({ t: 0.4, under: true, draw: (g, k) => hoop(g, u.x, u.y, 105, k, "#d8c49a", 9) }); E.ring(u.x, u.y, 100, { u, dmg: 280, kb: 380 }); E.snd(u)?.land(false); } }); },
  tick(E, u, dt) { u.k.idle = (u.k.idle || 0) + dt; if (u.k.idle > 3) u.k.stone = Math.max(0, (u.k.stone || 0) - 22 * dt); },
  hurt(E, u, h) { h.dmg *= 1 - 0.25 * (u.k.stone || 0) / 100; u.k.stone = Math.min(100, (u.k.stone || 0) + 14); u.k.idle = 0; },
  deal(E, u) { u.k.stone = Math.min(100, (u.k.stone || 0) + 22); u.k.idle = 0; }, bar: (u) => [(u.k.stone || 0) / 100, "#c9a96a"],
  sup(E, u, a, v, pw) {
    u.rockT = 2; E.later(u, 2, () => { E.shake(u, 9, 420); E.shield(u, u.max * 0.12, 5); E.snd(u)?.land(true); E.ring(u.x, u.y, 210, { u, dmg: 820 * pw, kb: 560, heavy: true, charge: 0 }); E.fx({ t: 0.5, under: true, draw: (g, k) => hoop(g, u.x, u.y, 215, k, "#e8d8a8", 13) }); for (let i = 0; i < 9; i++) { const q = i * TAU / 9, x = u.x + cos(q) * 120, y = u.y + sin(q) * 120; E.fx({ t: 0.7, y: y + 4, draw: (g, k) => spike(g, x, y, 28, k, i) }); } }, true);
  },
  wantSup: (E, u, t, d) => (d < 180 || u.hp < u.max * 0.3 ? [0] : null), wantDash: "in"
});

/* 潮琳：玉头杖。水弹打到人会溅开，第三发留下水潭 */
kit("chaolin", {
  hp: 3300, spd: 222, reload: 1.02, need: 5, reach: 455, range: 330, kite: 210, dash: 2.6, sound: "water", spd2: 680, moves: ["l1", "l2", "l1"],
  aim: { atk: { k: "line", r: 470, w: 14 }, sup: { k: "line", r: 640, w: 95 } },
  say: { atk: ["水弹", "打到人会溅开；第三发落地留下水潭，敌人踩着走不快"], dash: ["借流", "往前滑一段；附近有自己的水潭，就直接穿过去并回一点血"], sup: ["开渠", "推出一道大浪，把人一路冲走，尽头留下水潭"], trait: ["归潮", "一局一次：倒下时场上有自己的水潭，就从水潭里站起来"] },
  time: () => ({ t: 0.34, a0: 0.1, a1: 0.23, lock: 0.28 }),
  fire(E, u, a, n) { const big = n === 2; E.shot({ u, ...muzzle(u, a), ang: a, spd: 680, range: 470, r: big ? 14 : 11, dmg: big ? 660 : 540, kb: 90, splash: [66, 0.5], end: (x, y) => { E.fx({ t: 0.35, draw: (g, k) => { hoop(g, x, y - 10, 58, k, "#8ee6ee", 6); } }); E.burst(x, y, "#a8f0f4", 8, 170, 20); if (big) addPool(E, u, x, y); }, draw: waterDrop(big) }); },
  go(E, u, a) {
    let best = null, bs = 0.15; for (const z of pools(E, u)) { const d = E.dist(u, z); if (d < 70 || d > 560) continue; const s = cos(E.ang(u, z) - a); if (s > bs) { bs = s; best = z; } }
    if (best) { E.blink(u, best.x, best.y, "water"); E.heal(u, u.max * 0.07); best.t = Math.min(best.t, 0.4); } else E.run(u, a, 160, 0.2, { trail: "#8ee6ee" });
  },
  down(E, u) { if (u.k.back) return false; const z = pools(E, u).sort((p, q) => E.dist(u, q) - E.dist(u, p))[0]; if (!z) return false; u.k.back = 1; E.blink(u, z.x, z.y, "water"); u.hp = Math.round(u.max * 0.25); u.inv = 0.9; E.text(u.x, u.y - 126, "归潮", "#7fe5cf", true); return true; },
  sup(E, u, a, v, pw) {
    E.shake(u, 5); E.shot({ u, ...muzzle(u, a, 36), ang: a, spd: 640, range: 640, w: 92, dmg: 950 * pw, pierce: true, carry: 0.92, charge: 0, end: (x, y) => { addPool(E, u, x, y, 5); }, draw(g, s) {
      g.rotate(s.ang); const e = 1 - clamp((s.d / s.range - 0.85) / 0.15, 0, 1), t = s.d * 0.03; g.globalAlpha *= e;
      for (const [c, q, w] of [["rgba(20,84,112,.75)", 0, 1], ["rgba(63,169,196,.8)", 12, 0.94], ["rgba(142,230,238,.85)", 26, 0.86]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-52 + q, -98 * w); for (let i = 0; i <= 14; i++) { const y = lerp(-98, 98, i / 14) * w; g.lineTo(q + 16 * Math.cos((i / 14 - 0.5) * 2.4) + 4 * sin(i * 1.7 + t), y); } g.lineTo(-52 + q, 98 * w); g.quadraticCurveTo(-26 + q, 0, -52 + q, -98 * w); g.fill(); }
      g.fillStyle = "#f4ffff"; for (let i = 0; i < 13; i++) { const y = lerp(-88, 88, i / 12), r = 5 + 3 * sin(i * 2.1 + t * 2); g.beginPath(); g.arc(38 + 8 * Math.cos((i / 12 - 0.5) * 2.4) + 3 * sin(i + t), y, Math.max(2, r), 0, TAU); g.fill(); }
    } });
  },
  wantSup: within(460), wantDash: "out"
});

/* 藤希：藤杖当鞭子。鞭梢最痛，跑得越久越快 */
kit("tengxi", {
  hp: 3300, spd: 222, reload: 0.92, need: 6, slow: 0.95, reach: 215, range: 165, dash: 2.5,
  aim: { atk: { k: "arc", r: 218, a: 0.8 }, sup: { k: "self", r: 70 } },
  say: { atk: ["藤鞭", "抽得很远，鞭梢最痛；第三下转一圈，前后都打得到"], dash: ["追云", "踩着风往前冲，把撞到的人一路顶走，撞上墙会晕"], sup: ["乘风", "5 秒里风势一直是满的，追云半秒就能再冲"], trait: ["延续", "跑起来就攒风势，越满跑得越快、打得越痛；挨打会掉"] },
  time: (u, n) => (n === 2 ? { t: 0.42, a0: 0.1, a1: 0.3, lock: 0.36 } : { t: 0.32, a0: 0.1, a1: 0.18, lock: 0.24 }),
  fire(E, u, a, n) {
    if (n === 2) { E.fx({ t: 0.42, draw: (g, k) => { leafRing(g, u.x, u.y - 14, 150, k, 18); cut(g, u.x, u.y - 14, 150, a + k * 5, 2.6, 1, k * 0.9, 0.2, "#f4ffe2", "#8fd86e"); } }); E.ring(u.x, u.y, 150, { u, dmg: 440, kb: 260 }); return; }
    E.fx({ t: 0.3, draw: (g, k) => whip(g, u.x, u.y - HAND - u.z, a, 222, k, n ? -1 : 1) });
    E.later(u, 0.03, () => E.arc(u, a, 218, 0.8, { dmg: 385, kb: 90, tip: 135 }));
  },
  tick(E, u, dt) { const run = Math.hypot(u.vx, u.vy) > 90 || !!u.run; u.k.wind = u.rideT > 0 ? 100 : clamp((u.k.wind || 0) + (run ? 30 : -30) * dt, 0, 100); if (u.rideT > 0 && run && (u.k.tr = (u.k.tr || 0) - dt) <= 0) { u.k.tr = 0.13; E.zone({ u, x: u.x, y: u.y, r: 34, t: 1.6, kind: "wind", slow: 0.3, dps: 0, draw(g, z) { g.save(); g.globalAlpha *= Math.min(1, z.t) * 0.5; g.strokeStyle = "#bff0a8"; g.lineWidth = 3; g.lineCap = "round"; const w = sin(z.age * 9 + z.x) * 4; g.beginPath(); g.moveTo(z.x - 18, z.y + w * 0.3); g.quadraticCurveTo(z.x, z.y - 8 + w, z.x + 18, z.y - w * 0.3); g.stroke(); g.restore(); } }); } },
  hurt(E, u) { if (!(u.rideT > 0)) u.k.wind = Math.max(0, (u.k.wind || 0) - 24); },
  mul: (E, u) => 1 + 0.25 * (u.k.wind || 0) / 100, fast: (u) => 1 + 0.32 * (u.k.wind || 0) / 100, bar: (u) => [(u.k.wind || 0) / 100, "#bff0a8"],
  go(E, u, a) { E.run(u, a, 265, 0.27, { dmg: 280, carry: true, wall: 0.7, trail: "#bff0a8" }); },
  sup(E, u) { u.rideT = 5; u.dashCd = Math.min(u.dashCd, 0); E.fx({ t: 0.6, draw: (g, k) => { leafRing(g, u.x, u.y - 10, 110, k, 20); hoop(g, u.x, u.y, 110, k, "#bff0a8"); } }); },
  wantSup: within(420), wantDash: "in"
});

/* 尘洛：短杖当笔，画图放出去。三角、菱形、八角星，一次比一次多 */
kit("chenluo", {
  hp: 3600, spd: 226, reload: 1, need: 7, reach: 330, range: 215, kite: 120, dash: 2.8, sound: "dust", spd2: 860,
  aim: { atk: { k: "fan", r: 345, a: 0.34 }, sup: { k: "self", r: 60 } },
  say: { atk: ["画图", "三角飞出三片，菱形飞出四片，八角星往四面八方飞八片"], dash: ["拆解", "从人身边闪过去，偷走他三成伤害 4 秒"], sup: ["复刻", "学最近那个人的大招，马上放出来，八成威力"], trait: ["看透", "每 8 秒自动躲开一下；血少的时候怕死，跑得更快"] },
  time: () => ({ t: 0.36, a0: 0.11, a1: 0.2, lock: 0.3 }),
  fire(E, u, a, n) {
    const c = [3, 4, 8][n]; E.fx({ t: 0.42, draw: (g, k) => sign(g, u.x + (n === 2 ? 0 : cos(a) * 40), u.y - HAND + (n === 2 ? 14 : sin(a) * 40), n === 2 ? 46 : 21, c, k, a) }); E.snd(u)?.shoot("chenluo", "blade");
    const S = n === 0 ? [[-0.13, 0], [0, 0], [0.13, 0]] : n === 1 ? [[0, 0], [0, -16], [0, 16], [0, 30]] : Array.from({ length: 8 }, (_, i) => [i * TAU / 8, 0]);
    S.forEach(([da, off], i) => { const q = a + da, m = muzzle(u, q, n === 2 ? 30 : 34); if (n === 1) { const o = i < 3 ? off : 0, f = i === 3 ? 30 : i ? 0 : 16; m.x += -sin(a) * o + cos(a) * f; m.y += cos(a) * o + sin(a) * f; } E.shot({ u, ...m, ang: q, spd: 860, range: n === 2 ? 240 : 335, r: 10, dmg: n === 2 ? 390 : n ? 225 : 285, kb: 60, charge: n === 2 ? 0.7 : 0.45, draw: shard(n === 2 ? 4 : c) }); });
  },
  tick(E, u, dt) { if (u.k.sight > 0) u.k.sight -= dt; if (u.stealT > 0) u.stealT -= dt; },
  hurt(E, u, h) { if (h.dot || u.k.sight > 0 || h.dmg < 120) return; u.k.sight = 8; E.text(u.x, u.y - 92, "看透", "#f2dc8a"); E.fx({ t: 0.35, draw: (g, k) => sign(g, u.x, u.y - 30, 34, 8, k * 0.8, k) }); return false; },
  mul: (E, u) => (u.stealT > 0 ? 1.3 : 1) * (u.hp < u.max * 0.3 ? 0.9 : 1), fast: (u) => (u.hp < u.max * 0.3 ? 1.2 : 1),
  aura: (u) => (u.stealT > 0 ? "#f2dc8a" : null),
  go(E, u, a) { E.run(u, a, 175, 0.2, { dmg: 180, pass: (t) => { t.weakT = 4; u.stealT = 4; E.text(t.x, t.y - 92, "被拆解", "#d8b46a"); } }); },
  model: (E, u) => E.near(u, 900, false, (q) => q.char.id !== "chenluo"), /* 学谁 */
  cry: (E, u) => `复刻 · ${(KITS.chenluo.model(E, u) || { name0: "乐尼" }).name0}`,
  sup(E, u, a, v, pw) {
    const t = this.model(E, u), id = t ? t.char.id : "lenie", K = KITS[id]; E.fx({ t: 0.5, draw: (g, k) => sign(g, u.x, u.y - 30, 52, 8, k, k * 2) });
    const q = v && v.length ? Math.atan2(v[1], v[0]) : a; if (t) E.snd(u)?.copy(null); K.sup(E, u, q, v || [cos(q) * 260, sin(q) * 260], pw * 0.8);
  },
  wantSup: within(330), wantDash: "in"
});

/* 凯里：王剑平着划，打中两下叫来一个分灵手下 */
kit("kairi", {
  hp: 4300, spd: 224, reload: 1, need: 7, reach: 142, range: 105, dash: 2.8,
  aim: { atk: { k: "arc", r: 142, a: 2.3 }, sup: { k: "self", r: 70 } },
  say: { atk: ["王剑", "手腕一翻，平着划出两道长弧"], dash: ["号令", "往前冲，手下全部闪到身边一起砍"], sup: ["称王", "叫满三个手下，6 秒里打不倒，伤害翻倍"], trait: ["聚人", "打中两下，来一个分灵手下帮忙，最多三个。血太少的时候，有一个会倒戈"] },
  time: (u, n) => (n === 2 ? { t: 0.4, a0: 0.12, a1: 0.24, lock: 0.32 } : { t: 0.3, a0: 0.08, a1: 0.18, lock: 0.23 }),
  fire(E, u, a, n) {
    const d = n === 1 ? -1 : 1; swipe(E, u, a, 144, 1.18, d, 0.15, "#ffffff", "#d8f6c4", 0.3); swipe(E, u, a, 118, 1.05, d, 0.13, "#fff6cf", "#e8cf74", 0.34);
    const H = E.arc(u, a, 142, 2.3, { dmg: n === 2 ? 520 : 435, kb: n === 2 ? 240 : 80 }); if (H.length) { u.k.heart = (u.k.heart || 0) + 1; if (u.k.heart >= 2) { u.k.heart = 0; E.summon(u); } }
  },
  hurt(E, u, h) { if (!u.k.turned && u.hp - h.dmg < u.max * 0.25) { u.k.turned = 1; const L = E.S.minions.filter((m) => m.owner === u && !m.ko && !m.traitor); if (L.length && !(u.kingT > 0)) { const m = L.sort((p, q) => E.dist(q, u) - E.dist(p, u))[0]; m.traitor = true; E.text(m.x, m.y - 70, "倒戈", "#ff8a8a"); } } },
  go(E, u, a) { E.run(u, a, 155, 0.19); E.act(u, "attack", "l3", { t: 0.32, a0: 0.08, a1: 0.12, cmd: true }, a); E.snd(u)?.command(); const t = E.near(u, 420); E.S.minions.forEach((m, i) => { if (m.owner !== u || m.ko || m.traitor) return; const c = t || { x: u.x + cos(a) * 130, y: u.y + sin(a) * 130 }, q = a + (i - 1) * 1.6; m.x = c.x - cos(q) * 46; m.y = c.y - sin(q) * 46; m.swing = -1; m.cd = 0; m.rush = 1; E.burst(m.x, m.y, "#bfe8c8", 7, 130, 24); }); },
  sup(E, u) { u.kingT = 6; for (let i = 0; i < 3; i++) E.later(u, i * 0.12, () => E.summon(u), true); E.fx({ t: 0.8, draw: (g, k) => { hoop(g, u.x, u.y, 130, k, "#ffe08a", 8); g.save(); g.translate(u.x, u.y - 96 - 14 * out(k)); g.globalAlpha *= 1 - k * k; g.fillStyle = "#ffd76a"; g.beginPath(); g.moveTo(-17, 8); g.lineTo(-19, -8); g.lineTo(-9, 0); g.lineTo(0, -14); g.lineTo(9, 0); g.lineTo(19, -8); g.lineTo(17, 8); g.closePath(); g.fill(); g.restore(); } }); },
  wantSup: within(320), wantDash: "in"
});

/* 高尔德：长盾短矛。正面挨打少掉血，第三下拿盾撞 */
kit("gaoerde", {
  hp: 4150, spd: 216, reload: 1.02, need: 5, slow: 0.7, reach: 186, range: 135, dash: 2.6,
  aim: { atk: { k: "line", r: 188, w: 28 }, sup: { k: "arc", r: 120, a: 2.4 } },
  say: { atk: ["短矛", "平着捅两下，第三下往前一步，拿长盾把人撞开"], dash: ["顶盾", "顶着盾往前冲，挡住飞来的东西，把人顶走"], sup: ["护到最后", "立起一面盾墙 3.5 秒，正面什么都打不进来；结束时往前冲撞"], trait: ["金宫幸存者", "拿盾的那一面少掉三成血；挨得越多越硬"] },
  time: (u, n) => (n === 2 ? { t: 0.46, a0: 0.12, a1: 0.24, lock: 0.4 } : { t: 0.36, a0: 0.1, a1: 0.18, lock: 0.27 }),
  begin(E, u) { if (u.act.n === 2) E.push(u, u.act.ang, 640, true); },
  fire(E, u, a, n) {
    if (n === 2) { E.fx({ t: 0.3, draw: (g, k) => { g.save(); g.translate(u.x + cos(a) * 34 * out(k), u.y - 20 + sin(a) * 34 * out(k)); g.rotate(a); g.globalAlpha *= 1 - k; for (const [c, w] of [["rgba(255,227,160,.5)", 16], ["#fff6dc", 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 66, -0.95, 0.95); g.stroke(); } g.restore(); } }); E.arc(u, a, 108, 2, { dmg: 430, kb: 560, stun: 0.3, heavy: true }); E.snd(u)?.block(); return; }
    E.fx({ t: 0.22, draw: (g, k) => { poke(g, u.x, u.y - HAND + (n ? 4 : -2), a, 26, 190, 13, k, "#ffffff", "#d9b86a"); if (k > 0.25) { g.save(); g.translate(u.x + cos(a) * 184, u.y - HAND + sin(a) * 184); g.rotate(a); g.globalAlpha *= 1 - k; g.strokeStyle = "#fff0c8"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, 6 + 8 * k, 16 + 16 * k, 0, 0, TAU); g.stroke(); g.restore(); } } });
    E.line(u, a, 188, 26, { dmg: 500, kb: 150 });
  },
  hurt(E, u, h) { const front = h.ang != null && Math.abs(E.diff(h.ang + Math.PI, u.ang)) < 1.15; if (front && !h.dot && !(u.act && u.act.st === "attack")) { h.dmg *= 0.7; h.clang = true; } h.dmg *= 1 - 0.04 * (u.k.hard || 0); if (!h.dot) { u.k.hard = Math.min(5, (u.k.hard || 0) + 1); u.k.hardT = 3; } },
  tick(E, u, dt) { if ((u.k.hardT = (u.k.hardT || 0) - dt) <= 0) u.k.hard = 0; }, bar: (u) => [(u.k.hard || 0) / 5, "#d8dce6"],
  go(E, u, a) { E.run(u, a, 190, 0.26, { inv: false, armor: true, guard: true, dmg: 240, carry: true, wall: 0.5, move: "dash", flags: { ram: true } }); },
  sup(E, u, a, v, pw) {
    u.guardT = 3.5; u.guardA = a; E.later(u, 3.5, () => { u.guardT = 0; const q = u.guardA; E.snd(u)?.shoot(null, "big"); E.run(u, q, 400, 0.42, { inv: false, armor: true, guard: true, dmg: 900 * pw, carry: true, wall: 1, heavy: true, move: "dash", flags: { ram: true }, trail: "#ffe3a0" }); }, true);
  },
  wantSup: (E, u, t, d) => (d < 340 ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 普利斯：缝衣针带着红线。扎出去再抽回来，一来一回两下 */
kit("pulis", {
  hp: 3880, spd: 230, reload: 0.95, need: 6, slow: 0.95, reach: 310, range: 205, dash: 2.6, spd2: 860,
  aim: { atk: { k: "line", r: 320, w: 16 }, sup: { k: "ring", r: 165 } },
  say: { atk: ["飞针", "针带着红线扎出去，再抽回来，一来一回能打两下，被线缠到的人跑不快"], dash: ["缝补", "往前闪一段，把身上的补丁缝上，一块补丁回一点血"], sup: ["百衲衣", "披上打满补丁的衣服：一大层护盾，身边的人被线缠住；撑过 5 秒，剩下的盾一半变成血"], trait: ["替人说话", "打中两下缝一块补丁，每块少掉 4% 的血，最多五块"] },
  time: () => ({ t: 0.4, a0: 0.09, a1: 0.17, lock: 0.3 }),
  fire(E, u, a) {
    E.shot({ u, ...muzzle(u, a), ang: a, spd: 900, range: 320, r: 12, dmg: 330, back: 0.95, pierce: true, kb: 40, charge: 0.6, slow: [0.28, 1], hit: (t) => { u.k.sew = (u.k.sew || 0) + 1; if (u.k.sew >= 2) { u.k.sew = 0; u.k.patch = Math.min(5, (u.k.patch || 0) + 1); } E.fx({ t: 0.6, draw: (g, k) => { g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = "#e8604a"; g.lineWidth = 2.6; g.lineCap = "round"; for (let i = -1; i <= 1; i++) { const x = t.x + i * 11, y = t.y - 34 + i * 3; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); } g.restore(); } }); },
      draw(g, s) { const hx = u.x - s.x, hy = u.y - u.z - HAND - (s.y - s.z), d = Math.hypot(hx, hy); g.strokeStyle = "#d8483c"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(hx / 2, hy / 2 + Math.min(40, (s.home2 ? 6 : 26) * (1 - d / 400) + 8), hx, hy); g.stroke(); g.rotate(s.home2 ? s.ang + Math.PI : s.ang); g.fillStyle = "#8f98a8"; g.beginPath(); g.moveTo(20, 0); g.lineTo(-14, -3.8); g.lineTo(-18, 0); g.lineTo(-14, 3.8); g.closePath(); g.fill(); g.fillStyle = "#f4f7fc"; g.beginPath(); g.moveTo(20, 0); g.lineTo(-14, -3.8); g.lineTo(-10, 0); g.closePath(); g.fill(); g.strokeStyle = "#3a2e26"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(-13, 0, 3, 1.4, 0, 0, TAU); g.stroke(); } });
  },
  hurt(E, u, h) { h.dmg *= 1 - 0.04 * (u.k.patch || 0); }, bar: (u) => [(u.k.patch || 0) / 5, "#e8d9b0"],
  go(E, u, a) { E.run(u, a, 160, 0.19); const n = u.k.patch || 0; if (n && u.hp < u.max * 0.92) { u.k.patch = 0; E.heal(u, u.max * 0.055 * n); E.fx({ t: 0.6, draw: (g, k) => { g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = "#e8604a"; g.lineWidth = 2.4; g.setLineDash([7, 5]); g.beginPath(); g.ellipse(u.x, u.y - 36, 30, 44, 0, 0, TAU * out(k)); g.stroke(); g.restore(); } }); } },
  sup(E, u, a, v, pw) {
    E.shield(u, u.max * 0.34 * pw, 5, (left) => { if (left > 0) E.heal(u, left * 0.5); }, "robe"); E.ring(u.x, u.y, 165, { u, dmg: 330 * pw, kb: 60, slow: [0.45, 2], charge: 0 });
    E.fx({ t: 0.6, under: true, draw: (g, k) => { g.save(); g.translate(u.x, u.y); g.rotate(k * 1.2); g.globalAlpha *= 1 - k; g.strokeStyle = "#d8483c"; g.lineWidth = 3; g.setLineDash([12, 9]); for (const q of [0.55, 1]) { g.beginPath(); g.arc(0, 0, 165 * q * out(k), 0, TAU); g.stroke(); } g.restore(); } });
  },
  wantSup: (E, u, t, d) => (d < 170 || (d < 420 && u.hp < u.max * 0.6) ? [0] : null), wantDash: "out"
});

/* 喜灵：弯头拐杖。光球会弹墙、弹人；拐杖留在原地自己丢球 */
kit("xiling", {
  hp: 3150, spd: 222, reload: 1.05, need: 7, reach: 560, range: 380, kite: 220, dash: 4.6, sound: "orb", spd2: 640,
  aim: { atk: { k: "line", r: 640, w: 13 }, sup: { k: "spot", r: 460, R: 165 } },
  say: { atk: ["光球", "碰到墙会弹，打中一个人再弹到旁边的人身上"], dash: ["留杖", "闪开一段，拐杖留在原地自己丢光球；再按一次，跟拐杖换位置"], sup: ["哄堂大笑", "闪到选的地方，周围的人全都笑得停下来"], trait: ["百衲衣", "每 9 秒一次：挨打的那一下不掉血，被衣服裹着闪开"] },
  time: () => ({ t: 0.34, a0: 0.1, a1: 0.18, lock: 0.29 }),
  orb(E, x, y, a, u, o = {}) { E.shot({ u, x, y, ang: a, spd: 640, range: 680, r: 13, dmg: 560, bounce: 3, hop: 0.55, kb: 60, draw: (g, s) => { drawBall(g, 0, 0, cos(s.ang), sin(s.ang), o.small ? 9 : 12.5, s.d * 0.012); }, ...o }); },
  fire(E, u, a) { const m = muzzle(u, a); this.orb(E, m.x, m.y, a, u); },
  tick(E, u, dt) {
    if (u.k.robe > 0) u.k.robe -= dt; const c = u.cane; if (!c) return; c.t -= dt; c.age += dt; if (c.t <= 0) { u.cane = null; return; }
    if ((c.gap -= dt) <= 0) { const t = E.near(c, 520, true, (q) => q !== u); if (t) { c.gap = 1.1; c.face = t.x < c.x ? -1 : 1; E.snd(u)?.shoot(null, "orb2"); this.orb(E, c.x + c.face * 6, c.y, E.ang(c, t), u, { dmg: 230, small: true, range: 520, r: 10, charge: 0.4 }); } }
  },
  hurt(E, u, h) { if (h.dot || u.k.robe > 0 || h.dmg < 120) return; u.k.robe = 9; const a = Math.hypot(u.vx, u.vy) > 60 ? Math.atan2(u.vy, u.vx) : h.ang != null ? h.ang : u.ang + Math.PI; E.blink(u, u.x + cos(a) * 170, u.y + sin(a) * 170, "robe"); u.inv = 0.25; return false; },
  aura: (u) => (u.k.robe > 0 ? null : "#e8c37a"),
  leave(E, u) { if (u.K !== KITS.xiling) return; /* 尘洛学去的：没有拐杖 */ u.cane = { x: u.x, y: u.y, t: 4.5, T: 4.5, gap: 0.45, face: u.face, age: 0 }; },
  go(E, u, a) { this.leave(E, u); E.blink(u, u.x + cos(a) * 190, u.y + sin(a) * 190, "joy"); u.inv = 0.2; },
  again(E, u) { const c = u.cane; if (!c || c.age < 0.3 || c.used) return false; const x = u.x, y = u.y; E.blink(u, c.x, c.y, "swap"); c.x = x; c.y = y; c.used = true; c.gap = 0.5; u.inv = 0.2; return true; },
  sup(E, u, a, v, pw) {
    const l = Math.hypot(v[0], v[1]) || 1, d = Math.min(460, l); KITS.xiling.leave(E, u); E.blink(u, u.x + v[0] / l * d, u.y + v[1] / l * d, "joy"); u.inv = 0.35; const x = u.x, y = u.y; E.snd(u)?.joy("laugh"); E.shake(u, 5);
    E.ring(x, y, 165, { u, dmg: 430 * pw, stun: 1.25, laugh: true, charge: 0 }); E.fx({ t: 0.7, laugh: [x, y, 170] });
  },
  wantSup: (E, u, t, d) => { if (d > 500) return null; return [E.ang(u, t), [t.x + t.vx * 0.1 - u.x, t.y + t.vy * 0.1 - u.y]]; }, wantDash: "out"
});

export { hoop, flame, drawOrb };
