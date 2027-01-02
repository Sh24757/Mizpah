/* 不死长夜：一夜怎么过（站长定的规矩）。
   一夜 20 分钟。怪按固定的节奏慢慢出，打没打完都一样；普通最慢，困难快一些，归弃最快。隔几分钟来一次「怪潮」，最后跟着一只精英。加速 = 出怪快一倍。
   怪全部出完才能跳过。没打完的跟到下一夜：一开场全部出来，然后这一夜的再慢慢出。全出完又全打光，10 秒后自己去下一夜；20 分钟到了也算熬过去。
   首领夜怪出完首领就来，也不等清光；不能跳过。
   打怪攒「天赋进度」，满一格当场挑一个天赋，接着打。连着杀怪（3 秒内）另外加进度。
   难度写在 DIFF：血、伤害、数量、源晶倍率，还有每过一夜涨多少。
   game.js 只在玩家玩的老街区用它（S.nt 有东西 = 这套规矩在管）；剧情关卡、站长的其他地图、单独挑战伪源都不走这里。 */
import { sfx } from "./sfx.js?v=1798874450";
import { tune } from "./tune.js?v=1798874450";
import { SPECIES, OLD, infoOf, AFFIX } from "./foes.js?v=1798874450";

export const NIGHT_SEC = 1200; /* 一夜 20 分钟 */
const SPAWN_SEC = 720, BOSS_SEC = 300; /* 不加速的话，多久把怪出完：平常的夜 12 分钟，首领夜 5 分钟 */

/* gap：平时隔几秒出一只（第一夜，不加速；怪潮另外加），越往后的难度越快；hp / dmg / gem / pts：血、伤害、源晶、分数乘多少；upHp / upDmg：每过一夜再乘多少；
   x：归弃的血、伤害直接按「普通同一夜的几倍」算：第 1 夜几倍、第 5 夜起几倍（站长定的 5 倍。开局手里没天赋，直接 5 倍半分钟就倒，所以前四夜慢慢涨上去）；most：一下最多掉几成血；
   drop：一只怪给的天赋进度、掉回血球的机会，是普通的几成；early：新怪提早几夜出来；affix：精英带几个词缀（前几夜、后几夜）；surge：怪潮大小 */
export const DIFF = {
  normal: { name: "普通", gap: 2, hp: 1, dmg: 0.85, gem: 1, pts: 1, drop: 1, upHp: [1.48, 1.27], upDmg: 1.11, early: 0, affix: [1, 1], surge: 1 },
  hard: { name: "困难", gap: 1.6, hp: 1.5, dmg: 1.25, gem: 3, pts: 1.5, drop: 0.75, upHp: [1.5, 1.29], upDmg: 1.18, early: 0.8, affix: [1, 2], surge: 1.15 },
  abyss: { name: "归弃", gap: 1.3, hp: 1, dmg: 0.85, x: [1.6, 5], most: 0.4, gem: 10, pts: 2.5, drop: 0.5, upHp: [1.48, 1.27], upDmg: 1.11, early: 2, affix: [2, 3], surge: 1.3 }
};
DIFF.endless = { ...DIFF.normal, name: "无尽长夜" };
for (const k of ["normal", "hard", "abyss"]) tune("diff." + k, DIFF[k], { skip: ["name"], after: k === "normal" ? () => { const { hp, dmg, gem } = DIFF.normal; Object.assign(DIFF.endless, { hp, dmg, gem }); } : null }); /* 站长能在网页上改；无尽跟着普通走 */

const MORE = [0.0375, 11, 0.025]; /* 每过一夜怪多几成：前 11 夜、之后 */
const FULL = 60; /* 场上同时最多几只：再多手机带不动。挤不下的在外面等，倒一只进一只 */
const LATE = [1.2, 1.1]; /* 第 10 夜以后（无尽、带着天赋继续）每过一夜血、伤害再乘多少 */

/* 怪潮：叫什么、从第几夜开始有、由哪些怪组成、最后那只精英是谁 */
const SURGE = [
  { name: "尸潮", from: 0, mix: { walker: 5, runner: 3 }, lead: ["walker", "runner"] },
  { name: "虫群", from: 1.1, mix: { spider: 4, walker: 1 }, lead: ["spider"] },
  { name: "犬群", from: 1.3, mix: { hound: 1 }, lead: ["hound"] },
  { name: "群鸦", from: 2, mix: { crow: 4, runner: 2 }, lead: ["runner"] },
  { name: "尸爆", from: 2.2, mix: { bloat: 1, runner: 4, walker: 2 }, lead: ["brute"] },
  { name: "盾墙", from: 2.8, mix: { shield: 2, archer: 1, walker: 4 }, lead: ["shield"] },
  { name: "肉宴", from: 3.3, mix: { slime: 3, torcher: 1, walker: 2 }, lead: ["slime", "brute"] },
  { name: "地动", from: 4.1, mix: { burrower: 1, wheel: 1, runner: 3, hound: 2 }, lead: ["burrower", "sentinel"] },
  { name: "丧钟", from: 4.8, mix: { ringer: 1, walker: 6, sentinel: 1 }, lead: ["sentinel"] },
  { name: "影潮", from: 6, mix: { shade: 1, runner: 4, crow: 2 }, lead: ["shade"] },
  { name: "霜夜", from: 6.5, mix: { frostling: 1, gargoyle: 1, wisp: 3, walker: 3 }, lead: ["brute", "gargoyle"] },
  { name: "押解", from: 7.4, mix: { jailer: 1, lantern: 1, shield: 2, hound: 4 }, lead: ["jailer"] }
];
const STREAK = [[5, 2], [10, 3], [20, 6], [30, 9], [50, 14], [80, 20], [120, 28], [180, 40]]; /* 连杀几只，天赋进度加多少 */
const ALL = { ...OLD, ...SPECIES };
const MARK = { shrine: "#ffe08a", spring: "#8ff0d0", well: "#7fd4ff", idol: "#c9d3e4", bell: "#f0b850", mirror: "#b9a6ff", gun: "#ff9a7a" };

let FAST = false; /* 加速开着就一直开着：换夜、再来一局都记得 */

export function nightKit(A, mode) {
  const S = () => A.S(), P = () => A.S().p, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  let D = DIFF[mode] || DIFF.normal, cont = null; /* cont：带着天赋继续以后，从哪里接着涨 */
  let pts = 0, got = 0, kills = 0, elites = 0, bosses = 0, streak = 0, streakT = 0, best = 0, gemPop = 0, ptPop = 0, said = null, tip = null, sig = "", debut = [], carry = []; /* carry：没打完、要跟到下一夜的 */
  const met = new Set(), known = new Set(), tips = [];

  /* ---------------- 数值 ---------------- */
  const up = (n, k0, [a, b], late) => k0 * Math.pow(a, Math.min(n, 5) - 1) * Math.pow(b, clamp(n - 5, 0, 5)) * Math.pow(late, Math.max(0, n - 10));
  const times = (n) => (D.x ? D.x[0] * Math.pow(D.x[1] / D.x[0], clamp((n - 1) / 4, 0, 1)) : 1); /* 归弃：是普通的几倍 */
  const hpK = (n = S().night) => (cont ? cont.hp * Math.pow(LATE[0], n - cont.n) : up(n, D.hp, D.upHp, LATE[0]) * times(n));
  const dmgK = (n = S().night) => (cont ? cont.dmg * Math.pow(LATE[1], n - cont.n) : up(n, D.dmg, [D.upDmg, D.upDmg], LATE[1]) * times(n));
  /* 首领的血另外算（底子：长夜之影 520，伪源 2600）：要能打上一两分钟，又不会打到天亮都打不死 */
  const tough = (n) => Math.pow(hpK(n) / up(n, 1, DIFF.normal.upHp, LATE[0]), 0.75);
  const bossK = (kind, n = S().night) => (kind === "weiyuan" ? D.wy || 9 : D.yy || 28) * Math.pow(1.8, (n - (kind === "weiyuan" ? 10 : 5)) / 5) * tough(n);
  const ptsK = () => D.pts / hpK(); /* 打掉的血换成分数：按怪的底子血算，免得后面几夜分数冲上天（排行榜最多存七位数） */
  const feastK = (n = S().night) => bossK("weiyuan", n) * 0.55; /* 宴肉的血 */
  const need = () => Math.round((38 + 12 * got) / D.drop); /* 下一个天赋要多少进度 */

  /* ---------------- 排这一夜的怪 ---------------- */
  const open = (L) => Object.keys(ALL).filter((k) => ALL[k].wt > 0 && ALL[k].from <= L);
  function draw(L) { /* 抽一种：刚开放的多一点，行尸、奔尸越往后越少 */
    const list = open(L), w = (k) => ALL[k].wt * (L - ALL[k].from < 1.2 ? 1.5 : 1) * (k === "walker" || k === "runner" ? Math.max(0.35, 1 - L * 0.07) : 1);
    let v = Math.random() * list.reduce((a, k) => a + w(k), 0); return list.find((k) => (v -= w(k)) < 0) || "walker";
  }
  const plain = (L) => { const l = ["walker", "runner", ...(L >= 1.1 ? ["spider"] : []), ...(L >= 1.3 ? ["hound"] : [])]; return l[(Math.random() * l.length) | 0]; };
  function group(L, c) { /* 挨着出来的几只：一两种怪；没见过的新怪先出一两只 */
    const out = []; let a = debut.length ? debut.shift() : draw(L); const first = !known.has(a), b = Math.random() < 0.5 ? draw(L) : plain(L), n = { [a]: 0, [b]: 0 };
    const most = (k) => Math.min(ALL[k].max || 99, first && k === a && k !== "walker" && k !== "runner" ? Math.max(2, ALL[k].pack || 0) : 99);
    for (let i = 0; i < c; i++) { let k = i < (ALL[a].pack || 1) || Math.random() < 0.62 ? a : b; if (n[k] >= most(k)) k = plain(L); n[k] = (n[k] || 0) + 1; out.push(k); }
    return out;
  }
  function plan() {
    const s = S(), n = s.night, boss = !!s.boss, L0 = n + D.early, Q = boss ? 2 : 4, q = (boss ? BOSS_SEC : SPAWN_SEC) / Q;
    const calm = Math.round(clamp((boss ? BOSS_SEC : SPAWN_SEC) / D.gap * (1 + MORE[0] * Math.min(n - 1, MORE[1]) + MORE[2] * Math.max(0, n - 1 - MORE[1])) * (s.mods.greed ? 1.3 : 1), 40, 1300)); /* 平时一只一只出的；怪潮另外加 */
    const has = Array.from({ length: Q }, (_, i) => boss || n > 1 || D.early > 0 || i % 2 === 1), big = Math.max(8, Math.round(calm * (boss ? 0.15 : 0.1) * Math.min(D.surge, 0.85 + 0.12 * n)));
    const list = [], surges = [], used = new Set(); let left = calm;
    for (let i = 0; i < Q; i++) {
      const t0 = i * q, L = L0 + 0.9 * i / Q, cnt = i === Q - 1 ? left : Math.round(calm / Q); left -= cnt;
      for (const k of open(L).sort((a, b) => ALL[a].from - ALL[b].from)) if (!met.has(k)) { met.add(k); if (k !== "walker" && k !== "runner") debut.push(k); }
      for (let j = 0; j < cnt;) { /* 平均摊在这一段里，隔一样久出一只；成群的种类（尸犬）一起来 */
        const c = Math.min(cnt - j, 4 + ((Math.random() * 3) | 0)), ks = group(L, c), pk = Math.min(c, ALL[ks[0]].pack || 1), step = (q - 2) / cnt;
        ks.forEach((k, m) => list.push({ at: t0 + 1 + step * (m < pk ? j : Math.max(0, j + m + rnd(-0.25, 0.25))) + (m < pk ? m * 0.35 : 0), k })); j += c;
      }
      if (!has[i]) continue;
      const pool = SURGE.filter((x) => x.from <= L && !used.has(x)), fresh = pool.slice(-5), x = (fresh.length ? fresh : SURGE.slice(0, 1))[(Math.random() * Math.max(1, fresh.length)) | 0]; used.add(x);
      const at = t0 + q - 38, bag = Object.entries(x.mix).flatMap(([k, v]) => Array(v).fill(k)), cnts = {};
      for (let j = 0; j < big; j++) { let k = bag[(Math.random() * bag.length) | 0]; cnts[k] = (cnts[k] || 0) + 1; if (cnts[k] > (ALL[k].max || 99) * 2) k = plain(L); list.push({ at: at + j * 24 / big, k, s: 1, ...(j === big - 1 ? { k: x.lead[(Math.random() * x.lead.length) | 0], elite: 1 } : null) }); }
      surges.push({ at, name: x.name, said: false });
    }
    list.sort((a, b) => a.at - b.at);
    if (!boss && (n > 1 || D.early > 0)) for (let i = 0, m = n > 5 ? 2 : 1; i < m; i++) { const c = list.filter((e, j) => !e.s && j > list.length * (0.15 + i * 0.45) && j < list.length * (0.5 + i * 0.45)); if (c.length) c[(Math.random() * c.length) | 0].k = "thief"; }
    for (const g of surges) g.i = list.findIndex((e) => e.s && e.at >= g.at - 0.01);
    return { list, surges };
  }

  /* ---------------- 开始一夜 ---------------- */
  function begin() {
    const s = S(), pl = plan(), old = carry.filter((e) => !e.free).length;
    /* wait：该出来、还没进场的（上一夜跟来的先进）；old：上一夜跟来几只；total：两夜的加在一起 */
    s.nt = { T: 0, clock: 0, i: 0, dead: 0, alive: 0, old, total: pl.list.length + old, list: pl.list, wait: carry, rush: carry.length, surges: pl.surges, all: false, end: 0, boss: !!s.boss, bossIn: false, late: false, done: "", sent: false }; carry = [];
    said = null; streak = 0; streakT = 0; ui();
  }
  const say = (a, b, col = "#f3d27a", t = 2.6) => { said = { a, b, col, t, T: t }; };

  /* ---------------- 放一只怪出来 ---------------- */
  function edge(far = 0) { /* 屏幕外面不远的地方，左右随机；街到头了就换另一边 */
    const s = S(), W = A.W(), WD = A.WORLD(), off = rnd(40, 170 + far), L = s.cam - off, R = s.cam + W + off; let side = Math.random() < 0.5 ? -1 : 1;
    if (side < 0 ? L < 30 : R > WD - 30) side = -side;
    return clamp(side < 0 ? L : R, 40 + rnd(0, far * 0.3), WD - 40 - rnd(0, far * 0.3));
  }
  function chase(dt) { /* 被甩得老远的怪：几秒后从屏幕外面重新追过来，不会剩一只在街尾找半天 */
    const s = S(), p = s.p; if (!s.street) return;
    for (const f of s.foes) {
      if (f.st === "dead" || f.fly || f.kind || f.type === "thief" || Math.abs(f.x - p.x) < A.W() * 0.5 + 700) { f.farT = 0; continue; }
      if ((f.farT = (f.farT || 0) + dt) < 4) continue;
      f.farT = 0; f.x = edge(); f.y = A.foes().floorAt(f.x, A.GROUND() - 4); f.vx = f.vy = 0; f.ground = true; f.nav = null; f.st = "walk"; f.t = 0;
    }
  }
  function place(k, surge, far) { /* 出在屏幕外面；有的在屋顶上，墓园里的从地里爬出来 */
    const s = S(), p = s.p, W = A.W(), I = infoOf(k) || {};
    let x = edge(far), up2 = false;
    if (surge && s.street && s.street.yards.length && Math.random() < 0.6) { const y = s.street.yards.find((q) => Math.abs((q[0] + q[1]) / 2 - p.x) < W * 0.5 + 500); if (y && !["crow", "wisp", "gargoyle", "frostling", "lantern", "burrower"].includes(k)) { x = rnd(y[0], y[1]); up2 = true; } }
    const f = A.spawn(k, x); f.face = Math.sign(p.x - x) || 1;
    if (f.fly) { f.y = clamp(p.y - rnd(120, 230), A.CEIL() + 20, A.GROUND() - 60); return f; }
    if (f.type === "burrower") { f.under = true; return f; }
    if (up2 && Math.abs(x - p.x) > 90) { A.rise(f); return f; }
    const ph = A.GROUND() - p.y, r = s.plats.filter((o) => o.kind === "deck" && !o.move && !o.crumb && o.w >= 60 && x > o.x + 8 && x < o.x + o.w - 8 && Math.abs(o.h - ph) < 190);
    if (r.length && Math.random() < (I.roof ? 0.9 : ph > 60 ? 0.55 : 0.2)) f.y = A.GROUND() - r[(Math.random() * r.length) | 0].h;
    return f;
  }
  function send(e) {
    const s = S(), I = ALL[e.k]; let k = e.k;
    if (!e.old && !e.elite && s.foes.filter((f) => f.type === k && f.st !== "dead").length >= (I.max || 99)) k = plain(s.night + D.early);
    const f = place(k, e.s, e.old ? 420 : 0);
    if (e.kh) { f.hp = f.maxHp = Math.max(1, Math.round(f.hp * e.kh / hpK())); f.dmg = Math.round(f.dmg * e.kd / dmgK()); } /* 上一夜出来了没挤进场的：还是上一夜的数值 */
    if (e.maxHp) { again(f, e); return; }
    if (e.elite) { const n = D.affix[s.night > 5 ? 1 : 0], bag = Object.keys(AFFIX).sort(() => Math.random() - 0.5).slice(0, n); A.foes().promote(f, bag); say("精英 · " + A.foes().eliteName(f).split(" · ")[1], bag.map((a) => AFFIX[a].ch).join(" ") + "　血很厚，打倒给一大截天赋进度", AFFIX[bag[0]].col, 2.4); sfx.gain(0.6).round(); }
    const q = ALL[k]; if (!known.has(k)) { known.add(k); if (q.tip) tips.push(k); }
  }

  /* ---------------- 没打完的，跟到下一夜 ---------------- */
  const left = () => S().foes.filter((f) => f.st !== "dead" && f.type !== "feast" && f.type !== "boss" && f.type !== "thief"); /* 首领和它的肉不算，小偷自己跑了 */
  const pack = (f) => ({ k: f.type, old: 1, hp: f.hp, maxHp: f.maxHp, dmg: f.dmg, elite: f.elite, axs: f.axs, small: f.small, free: f.free });
  function again(f, e) { /* 照原样放回来：剩多少血就是多少血 */
    if (e.elite) A.foes().promote(f, e.axs);
    if (e.small) A.foes().shrink(f);
    f.free = e.free; f.hp = e.hp; f.maxHp = e.maxHp; f.dmg = e.dmg; if (f.wardMax) f.ward = f.wardMax = Math.round(f.maxHp * 0.35);
  }

  /* ---------------- 每帧 ---------------- */
  function tick(dt) {
    const s = S(), N = s.nt; if (!N) return; const real = s.rT > 0 ? s.rT : dt; s.rT = 0; /* 倒计时按真实时间走：慢动作、手机卡一点都不会把 20 分钟拉长 */
    gemPop = Math.max(0, gemPop - dt * 3); ptPop = Math.max(0, ptPop - dt * 2.5);
    if (said && (said.t -= dt) <= 0) said = null;
    if (tip) { if ((tip.t -= dt) <= 0) tip = null; } else if (tips.length && !said) tip = { k: tips.shift(), t: 5 };
    if (streakT > 0 && (streakT -= dt) <= 0) streak = 0;
    ui();
    if (s.over) return;
    chase(dt);
    if (N.done) { N.end -= dt; if (N.end <= 0 && !N.sent && !s.choosing) { N.sent = true; A.end(N.done); } return; }
    if (s.banner > 1) return; /* 开头报第几夜的那两秒不算时间 */
    N.T += real;
    N.alive = s.foes.reduce((v, f) => v + (f.st !== "dead" && f.type !== "feast" && f.type !== "boss" ? 1 : 0), 0);
    if (N.rush) { say("上一夜的怪追来了", `没打完的 ${N.rush} 只，一次全来`, "#ff9a7a", 3.4); sfx.rumble(1.4); A.shake(6); N.rush = 0; }
    const n0 = N.list.length;
    if (N.i < n0) { /* 出怪的钟自己走：打得快不会提前来，打得慢也不会等 */
      N.clock += dt * (FAST ? 2 : 1);
      for (const g of N.surges) if (!g.said && N.clock >= g.at - 7) { g.said = true; say("怪潮 · " + g.name, "一大群正往这边来，最后跟着一只精英", "#ff9a7a", 3.4); sfx.rumble(1.6); A.shake(5); }
      while (N.i < n0 && N.list[N.i].at <= N.clock) N.wait.push(N.list[N.i++]);
      if (N.i >= n0) { N.all = true; if (N.boss) say("怪全出来了", "首领马上就到", "#ffb36b", 2.6); else { say("怪全出来了", "可以「跳过」了。没打完的会跟到下一夜，一开场就全部出来", "#9ff0b0", 3.6); sfx.go(); } }
    }
    while (N.wait.length && N.alive < FULL) { send(N.wait.shift()); N.alive++; }
    N.alive += N.wait.length; /* 还剩几只：场上的，加上在外面等着进来的 */
    if (N.all && N.boss) {
      if (!N.bossIn) { N.end += dt; if (N.alive === 0 || N.end > 10) { N.bossIn = true; N.end = 0; s.banner = 2.2; s.nt.bossAt = s.time + 1.2; rest(); } }
      else if (N.bossAt) { if (s.time >= N.bossAt) { N.bossAt = 0; A.boss(); } }
      else if (!s.foes.some((f) => f.type === "boss" && f.st !== "dead")) { finish("boss"); return; }
    } else if (N.all && N.alive === 0) { N.end += dt; if (N.end >= 10) { finish("clear"); return; } } else N.end = 0;
    if (N.T >= NIGHT_SEC) { if (!N.boss) finish("time"); else if (!N.late) { N.late = true; for (const f of s.foes) if (f.type === "boss") f.dmg = Math.round(f.dmg * 1.5); say("夜太长了", "首领发狂，伤害更高", "#ff7a7a", 3); } }
    if (pts >= need() && !s.choosing && s.p.hp > 0 && !["aim", "hover", "skill", "hurt", "plunge", "burrow", "emerge"].includes(s.p.st)) { pts -= need(); got++; sfx.bless(); A.pick("天赋进度满了 · 挑一个"); }
  }
  function rest() { /* 首领出来之前喘口气：回一半血 */
    const p = P(), v = Math.min(p.max - p.hp, p.max * 0.5); if (v < 1 || p.hp <= 0) return;
    p.hp += v; A.text(p.x, p.y - 128, `月光照下来 · 生命 +${Math.round(v)}`, "#9ff0b0", true); A.burst(p.x, p.y - 50, "#cfe6ff", 22, 220, 0); sfx.heal();
  }
  function finish(how) {
    const s = S(), N = s.nt; if (N.done) return; N.done = how; N.end = 1.3;
    const last = A.last(); carry = last ? [] : [...left().map(pack), ...N.wait.filter((e) => e.k !== "thief").map((e) => (e.old ? e : { k: e.k, elite: e.elite, old: 1, kh: hpK(), kd: dmgK() }))]; N.wait = []; /* 通关了就都散了 */
    for (const f of s.foes) if (f.st !== "dead") { f.st = "dead"; f.t = 0.35; A.burst(f.x, f.y - f.h / 2, last ? "#cfc6e6" : "#6a5cb0", 8, 140); }
    s.shots = []; A.foes().reset(); tip = null; tips.length = 0; streak = 0;
    const g = A.GEM(5 * s.night * (how === "clear" || how === "boss" ? 2 : 1)); A.gem(g);
    const go = carry.length ? `剩下的 ${carry.length} 只跟着去下一夜` : "", [a, b] = { clear: ["这一夜清干净了", "全部打光，奖励翻倍"], boss: ["首领倒下了", "奖励翻倍" + (go && "，" + go)], skip: ["跳过", go], time: ["天亮了", go || "20 分钟熬过去了"] }[how];
    say(a, `${b}　+${g} 源晶`, "#9fe7ff", 1.6); sfx.roundWin(); ui();
  }

  /* ---------------- 按钮 ---------------- */
  const canSkip = () => { const s = S(), N = s && s.nt; return !!N && N.all && !N.boss && !N.done && !s.choosing && !s.over; };
  function skip() { const s = S(), N = s.nt; if (!canSkip()) { if (N && !N.done && !N.boss && !s.over) say("还不能跳过", `怪要全部出来才行，还有 ${N.list.length - N.i} 只没出`, "#c9c3e6", 1.8); return false; } finish(left().length + N.wait.length ? "skip" : "clear"); return true; }
  function fast() { FAST = !FAST; sfx.tap(); ui(); return FAST; }
  function ui() { const s = S(), N = s && s.nt, on = !!N && !N.done && !s.over, k = [on, FAST, canSkip(), N && N.boss, N && N.all].join(); if (k === sig) return; sig = k; A.ui({ on, fast: FAST, skip: canSkip(), boss: !!(N && N.boss), all: !!(N && N.all) }); }

  /* ---------------- 天赋进度、连杀 ---------------- */
  function points(v) { if (v > 0) { pts += v; ptPop = 1; } }
  function kill(f) { /* 打倒一只：叫出来的、裂出来的（free）不给进度，但算连杀 */
    const s = S(), N = s.nt; if (!N || f.type === "feast") return;
    kills++;
    if (f.type === "boss") { bosses++; points(60); return; }
    if (f.elite) elites++;
    if (!f.free) { N.dead++; points(f.elite ? 8 + 2 * f.axs.length : (ALL[f.type] || {}).pt || 1); }
    streak++; streakT = 3; best = Math.max(best, streak);
    const b = STREAK.find((q) => q[0] === streak); if (b) { points(b[1]); A.text(s.p.x, s.p.y - 158, `${streak} 连杀 · 天赋进度 +${b[1]}`, "#ffb36b", true); sfx.gain(0.7).perfect(); }
  }
  const lose = (f) => { const N = S().nt; if (N && !f.free) N.dead++; }; /* 自己炸了、跑掉了：不给东西，但也算走了一只 */

  /* 通关以后带着天赋继续：困难从现在的数值接着涨，不会一下子翻好几倍；归弃还是普通那一夜的 5 倍。无尽 = 难度、源晶倍率都照现在的，一直往下打 */
  function go(id) {
    const n = S().night, h = hpK(n), d = dmgK(n), old = D; carry = [];
    if (id === "endless") { D = { ...old, name: "无尽长夜" + (old.gem > 1 ? `（${old.name}）` : "") }; cont = { n, hp: h, dmg: d }; return; }
    D = DIFF[id] || DIFF.normal; cont = id === "abyss" ? null : { n, hp: h * Math.pow(D.hp / old.hp, 0.6), dmg: d * Math.pow(D.dmg / old.dmg, 0.6) };
  }

  /* ==================== 画 ==================== */
  const clockText = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, "0")}`;
  function outlined(g, t, x, y, c, w = 3) { g.lineWidth = w; g.strokeStyle = "rgba(6,4,16,0.75)"; g.lineJoin = "round"; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
  function bar(g, x, y, w) { /* 左上角：下一个天赋攒到哪了 */
    const n = need(), k = clamp(pts / n, 0, 1); g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x, y, w, 14);
    g.fillStyle = ptPop > 0.4 ? "#e3c4ff" : "#a873f0"; g.fillRect(x, y, w * k, 14); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x, y, w * k, 4);
    g.font = "bold 11px system-ui,sans-serif"; g.textAlign = "left"; outlined(g, `下一个天赋 ${Math.min(n, Math.floor(pts))}/${n}`, x + 5, y + 11, "#ffffff", 2.6);
  }
  function strip(g, W) { /* 最上面那条细线 = 整条街：白的是你，红的是怪，其他颜色是能用的东西 */
    const s = S(), st = s.street; if (!st) return; const k = (W - 24) / A.WORLD(), X = (x) => 12 + x * k;
    g.fillStyle = "rgba(10,8,22,0.6)"; g.fillRect(12, 2, W - 24, 6);
    for (const q of st.items) { const c = MARK[q.k]; if (!c) continue; g.globalAlpha = q.cd > 0 ? 0.35 : 0.95; g.fillStyle = c; g.fillRect(X(q.x) - 2, 2, 4, 6); }
    g.globalAlpha = 1; g.fillStyle = "#ff6b6b"; for (const f of s.foes) if (f.st !== "dead") g.fillRect(X(f.x) - 1, 4, f.elite ? 4 : 2, f.elite ? 4 : 2);
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(X(s.p.x), 5, 3.6, 0, 7); g.fill();
  }
  function hud(g, W, H, note = "") { /* note：伪源现在怎么打（手机竖着拿时写在这里） */
    const s = S(), N = s.nt; if (!N) return; const pw = Math.min(236, W / 2 - 43), x1 = W - 12, x0 = x1 - pw, left = Math.max(0, NIGHT_SEC - N.T);
    g.save(); strip(g, W);
    /* 第几夜、还剩多久 */
    g.font = "bold 15px system-ui,sans-serif"; g.textAlign = "left"; outlined(g, `第 ${s.night} 夜`, x0, 25, "#f3d27a"); g.textAlign = "right"; outlined(g, clockText(left), x1, 25, left < 60 && Math.sin(s.time * 8) > 0 ? "#ff7a7a" : "#f1eefb");
    /* 怪：亮的是打倒的，暗的是已经出来的，菱形是怪潮 */
    const boss = N.bossIn ? s.foes.find((f) => f.type === "boss" && f.st !== "dead") : null; /* 首领出来以后这一条改成首领的血（手机上底下那条会被按键挡住） */
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x0, 31, pw, 10);
    if (boss) { g.fillStyle = boss.kind === "weiyuan" ? "#d8c68f" : "#9c7bff"; g.fillRect(x0, 31, pw * clamp(boss.hp / boss.maxHp, 0, 1), 10); if (boss.kind === "weiyuan") { g.fillStyle = "#ffffff"; g.fillRect(x0 + pw / 2 - 1, 29, 2, 14); } }
    else { g.fillStyle = "#8a3f55"; g.fillRect(x0, 31, pw * (N.i + N.old) / N.total, 10); g.fillStyle = "#ffb35c"; g.fillRect(x0, 31, pw * Math.min(1, N.dead / N.total), 10);
    for (const q of N.surges) { const x = x0 + pw * (q.i + N.old) / N.total; g.fillStyle = q.said ? "#8d86a6" : "#ffffff"; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 4, 36); g.lineTo(x, 42); g.lineTo(x - 4, 36); g.fill(); } }
    g.font = "bold 11px system-ui,sans-serif"; g.textAlign = "left"; outlined(g, boss ? (boss.kind === "weiyuan" ? "伪源" : "长夜之影") : `怪 ${Math.min(N.dead, N.total)}/${N.total}`, x0, 53, "#ffd9a0", 2.6);
    g.textAlign = "right"; outlined(g, boss ? Math.ceil(boss.hp / boss.maxHp * 100) + "%" : N.bossIn ? "首领" : N.all ? (N.alive ? `剩 ${N.alive} 只` : "打光了") : `还没出 ${N.list.length - N.i}`, x1, 53, N.all ? "#9ff0b0" : "#cfc9e6", 2.6);
    /* 时间 */
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x0, 58, pw, 5); g.fillStyle = "#8fb7ff"; g.fillRect(x0, 58, pw * Math.min(1, N.T / NIGHT_SEC), 5); g.fillStyle = "rgba(255,255,255,0.45)"; for (let i = 1; i < 4; i++) g.fillRect(x0 + pw * i / 4, 58, 1, 5);
    /* 这一局拿到的源晶 */
    g.textAlign = "right"; g.font = `bold ${15 + Math.round(gemPop * 5)}px system-ui,sans-serif`; outlined(g, `◆ ${s.crystals} 源晶`, x1, 81, gemPop > 0.3 ? "#e6fbff" : "#9fe7ff");
    /* 连击、连杀 */
    let y = 152; if (note) { g.font = "bold 13px system-ui,sans-serif"; outlined(g, note, x1, y - 6, "#f3e2a8"); y += 22; }
    if (s.combo >= 3) { g.font = `bold ${s.combo >= 50 ? 27 : 22}px system-ui,sans-serif`; outlined(g, `${s.combo} 连击`, x1, y, s.combo >= 100 ? "#ff9a5c" : "#ffe08a", 4); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x1 - 92, y + 6, 92, 4); g.fillStyle = "#ffe08a"; const w = 92 * clamp(s.comboT / 2.4, 0, 1); g.fillRect(x1 - w, y + 6, w, 4); y += 30; }
    if (streak >= 3) { g.font = "bold 14px system-ui,sans-serif"; outlined(g, `连杀 ×${streak}`, x1, y, "#ff9a8a"); g.fillStyle = "#ff9a8a"; const w = 92 * clamp(streakT / 3, 0, 1); g.fillRect(x1 - w, y + 5, w, 3); }
    /* 屏幕外面还有几只 */
    let a = 0, b = 0; for (const f of s.foes) if (f.st !== "dead") { if (f.x < s.cam - 10) a++; else if (f.x > s.cam + W + 10) b++; }
    const ey = H < 500 ? A.BASEG() - 62 : Math.min(H * 0.46, A.BASEG() - 150); g.font = "bold 13px system-ui,sans-serif"; if (a) { g.textAlign = "left"; outlined(g, `◀ ${a}`, 8, ey, "#ff9a9a"); } if (b) { g.textAlign = "right"; outlined(g, `${b} ▶`, W - 8, ey, "#ff9a9a"); }
    /* 屏幕中间的大字：怪潮、精英、怪全出来了 */
    g.textAlign = "center"; const cy = H < 500 ? 96 : H * 0.27;
    if (said && !(s.banner > 0)) { const k = Math.min(1, said.t * 2.5, (said.T - said.t) * 6 + 0.2); g.globalAlpha = k; g.font = `bold ${H < 500 ? 24 : 28}px 'Songti SC','Noto Serif SC',serif`; outlined(g, said.a, W / 2, cy, said.col, 5); if (said.b) { g.font = "bold 13px system-ui,sans-serif"; lines(g, said.b, W - 40).forEach((t, i) => outlined(g, t, W / 2, cy + 24 + i * 18, "#efe9dc")); } g.globalAlpha = 1; }
    else if (N.all && !N.boss && !N.done && !N.alive) { g.font = "bold 20px 'Songti SC','Noto Serif SC',serif"; outlined(g, `打光了 · ${Math.max(1, Math.ceil(10 - N.end))} 秒后去下一夜`, W / 2, cy, "#9ff0b0", 4); }
    /* 第一次见到的怪：一句话说怎么打 */
    if (tip && !said && !(s.banner > 0)) { const I = ALL[tip.k], ty = H < 500 ? 84 : 208; g.globalAlpha = Math.min(1, tip.t * 2, (5 - tip.t) * 5 + 0.2); g.font = "13px system-ui,sans-serif"; const L = lines(g, I.tip, Math.min(W - 56, 420)), w = Math.max(90, ...L.map((t) => g.measureText(t).width)) + 26; g.fillStyle = "rgba(14,11,30,0.82)"; g.fillRect(W / 2 - w / 2, ty - 18, w, 26 + L.length * 18); g.fillStyle = "#e8bd5a"; g.fillRect(W / 2 - w / 2, ty - 18, 3, 26 + L.length * 18); g.font = "bold 13px system-ui,sans-serif"; g.fillStyle = "#ffd27a"; g.fillText("新怪 · " + I.name, W / 2, ty - 2); g.font = "13px system-ui,sans-serif"; g.fillStyle = "#efe9dc"; L.forEach((t, i) => g.fillText(t, W / 2, ty + 17 + i * 18)); g.globalAlpha = 1; }
    g.restore();
  }
  function lines(g, t, w) { const out = []; let a = ""; if (window.mzT) t = window.mzT(t); /* 英文版：整句换好再按词换行 */ for (const c of window.mzT ? t.split(/(?<= )/) : t) { if (g.measureText(a + c).width > w) { out.push(a); a = ""; } a += c; } if (a) out.push(a); return out; }

  return {
    begin, tick, hud, bar, kill, lose, points, skip, fast, go, hpK, dmgK, bossK, feastK, ptsK, say,
    get D() { return D; }, get kills() { return kills; }, get elites() { return elites; }, get bosses() { return bosses; }, get streakBest() { return best; },
    tell(a, b) { const s = S(); if (said || !s.nt || s.nt.done || s.over || s.banner > 0) return false; say(a, b, "#9ff0b0", 2.4); return true; }, /* 不急的话（任务做完了）：正在说别的就先不说，返回 false */
    gemPop: () => { gemPop = 1; }, clock: () => { const N = S().nt; return N ? Math.min(1, N.T / NIGHT_SEC) : 0; },
    /* 打光了：清干净以后等着去下一夜的那 10 秒、刚报完「清干净了」「首领倒下了」的时候。皮肤的打光动作看它 */
    cleared: () => { const s = S(), N = s && s.nt; return !!N && s.p.hp > 0 && (N.done === "clear" || N.done === "boss" || (N.all && !N.boss && !N.done && !N.alive)); },
    /* 暂停菜单、离开前的警告里写的 */
    info: () => { const s = S(), N = s && s.nt; return N ? { night: s.night, left: clockText(Math.max(0, NIGHT_SEC - N.T)), dead: N.dead, total: N.total, kills, out: N.i + N.old, gems: s.crystals - (s.banked || 0), tal: s.picks.length, name: D.name, pts: Math.floor(pts), need: need() } : null; }
  };
}
