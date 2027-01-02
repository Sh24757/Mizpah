#!/usr/bin/env node
/* 自动试玩：开一个真的（无头）浏览器，像玩家一样点按钮、按键、点屏幕，核对「按之前 → 按之后」有没有变，抓所有报错，存截图。
   只读游戏状态（window.__mizpahStory），不改游戏代码。用法和说明见 开发说明.md「自动试玩」。

     node tools/playtest.cjs                 全部
     node tools/playtest.cjs pages|night|minis|deep|skins   （deep：后面几夜、首领、倒下复活）
     node tools/playtest.cjs deep 归弃        只跑名字里有这几个字的
     node tools/playtest.cjs skins feier     只测一个角色的皮肤（也可以写 feier:yuanxiao）
     选项：--out 目录（默认系统临时目录）  --jobs 同时开几个（默认 CPU 核数，最多 4）

   要有 playwright（npm i -g playwright，或者 NODE_PATH 指到装了它的地方）。退出码：0 全过，1 有没过的，2 工具自己没跑起来。
   外网全部拦掉：Firebase 连不上，游戏自动用演示模式，碰不到真账号、真数据。 */
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf("--" + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const OUT = path.resolve(opt("out", fs.mkdtempSync(path.join(os.tmpdir(), "mizpah-playtest-"))));
const JOBS = Math.max(1, +opt("jobs", Math.min(4, os.cpus().length)) || 1);
const [what = "all", only = ""] = args;
const SUITES = ["pages", "night", "minis", "deep", "skins"];
if (what !== "all" && !SUITES.includes(what)) { console.error(`没有「${what}」这一组，只有：${SUITES.join("、")}`); process.exit(2); }

const SCREENS = {
  电脑: { viewport: { width: 1280, height: 720 } },
  竖屏: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  横屏: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
};
const PAGES = ["home", "game", "mini", "quest", "rank", "books", "chat", "friends", "lore", "shop", "looks", "social", "wish", "settings", "mail", "login"];
const MINIS = ["glide", "topdown", "snake", "memory", "glass"];

/* ---------- 本地服务：只给本机看 ---------- */
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".woff2": "font/woff2" };
const serve = () => new Promise((ok, no) => {
  const s = http.createServer((q, r) => {
    let f; try { f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); } catch (_) { r.writeHead(400).end(); return; }
    if (f !== ROOT && !f.startsWith(ROOT + path.sep)) { r.writeHead(403).end(); return; }
    if (f.endsWith(path.sep) || f === ROOT) f = path.join(f, "index.html");
    fs.readFile(f, (e, b) => (e ? r.writeHead(404).end() : r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }).end(b)));
  });
  s.on("error", no).listen(0, "127.0.0.1", () => ok(s));
});

/* ---------- 开一页：每个测试都是全新的浏览器存档 ---------- */
let browser, BASE;
const must = (v, why) => { if (!v) throw new Error(why); };
const S = (p, f, a) => p.evaluate(`(${f})(window.__mizpahStory && window.__mizpahStory(), ${JSON.stringify(a ?? null)})`);
const until = (p, f, why, a, ms = 8000) => p.waitForFunction(`(${f})(window.__mizpahStory && window.__mizpahStory(), ${JSON.stringify(a ?? null)})`, null, { timeout: ms, polling: 50 }).catch(() => { throw new Error(why); });
async function open(screen, hash, save) {
  const ctx = await browser.newContext({ ...SCREENS[screen], locale: "zh-CN" }), p = await ctx.newPage(), errs = new Set();
  await ctx.route((u) => u.origin !== BASE, (r) => r.abort());
  p.on("pageerror", (e) => errs.add("报错：" + String(e.stack || e).split("\n").slice(0, 3).join(" ").replaceAll(BASE, "")));
  p.on("console", (m) => { const t = m.text(), at = m.location().url || ""; if (m.type() === "error" && !/^Firebase 加载失败/.test(t) && !(/^Failed to load resource/.test(t))) errs.add("控制台：" + t.slice(0, 300) + " " + at.replace(BASE, "")); });
  p.on("response", (r) => { if (r.status() >= 400) errs.add(`${r.status()} ${r.url().replace(BASE, "")}`); });
  if (save) await ctx.addInitScript((o) => { if (!localStorage.getItem("msj_session")) for (const k in o) localStorage.setItem(k, typeof o[k] === "string" ? o[k] : JSON.stringify(o[k])); }, save);
  await p.goto(BASE + "/#" + hash);
  await p.waitForFunction(() => window.__mzBooted, null, { timeout: 30000 }).catch(() => { throw new Error("网站 30 秒还没启动：" + [...errs].join("；")); });
  return { ctx, p, errs };
}
/* 画面不能是一片纯色（报错被吞掉、画布没画出来的时候会这样）。看的是真截图：3D 画布（彩窗）从网页里读出来总是空的，不能直接读 */
const painted = async (p, sel) => p.evaluate(async (b64) => {
  const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode();
  const t = document.createElement("canvas"); t.width = t.height = 32; const g = t.getContext("2d"); g.drawImage(i, 0, 0, 32, 32);
  const d = g.getImageData(0, 0, 32, 32).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 3) + "," + (d[i + 1] >> 3) + "," + (d[i + 2] >> 3)); return seen.size > 8;
}, (await p.locator(sel).first().screenshot()).toString("base64"));
const press = async (p, k, ms = 60) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };

/* ---------- 各组测试 ---------- */
const tests = [];
const add = (suite, name, screen, hash, run, save) => tests.push({ suite, name, screen, hash, run, save });

for (const s in SCREENS) add("pages", `页面 · ${s}`, s, "home", async (p, shot) => {
  const bad = [];
  for (const r of PAGES) {
    await p.evaluate((r) => { document.querySelector("#view").dataset.old = "1"; location.hash = r; }, r);
    await p.waitForTimeout(700);
    const v = await p.evaluate(() => ({ n: document.querySelector("#view").innerText.trim().length, over: document.documentElement.scrollWidth - innerWidth, wait: !!document.querySelector("#view .boot-wait") }));
    if (v.n < 10 || v.wait) bad.push(`${r} 是空的`); if (v.over > 1) bad.push(`${r} 横着超出屏幕 ${v.over} 像素`);
    await shot(r);
  }
  must(!bad.length, bad.join("；"));
});

/* 点「开始 → 普通模式 → 开打」，等真的在打 */
async function enterNight(p) {
  await p.click(".gi-btns .btn.solid"); await p.click(".mode-list .mode-card:not(.locked)");
  await p.locator(".night-fs .ov-btns .btn.solid").click();
  await until(p, "(S) => S && S.p && S.night === 1 && S.time > 0.3 && S.p.ground", "点了开打，第一夜没开始");
}
async function moveTest(p, go, stop) {
  const x = await S(p, "(S) => S.p.x"); await go();
  await until(p, "(S, x) => S.p.x > x + 60", "往右走，人没动", x); await stop();
}
for (const s in SCREENS) add("night", `不死长夜 · ${s}`, s, "game", async (p, shot) => {
  await enterNight(p); await shot("1-开打"); const touch = s !== "电脑";
  if (touch) { /* 手指：用真的触摸事件拖摇杆、点按钮 */
    const cdp = await p.context().newCDPSession(p), send = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
    const { width: w, height: h } = SCREENS[s].viewport, a = { x: 90, y: h - 90, id: 1 };
    await moveTest(p, async () => { await send("touchStart", [a]); for (let i = 1; i <= 5; i++) await send("touchMove", [{ ...a, x: a.x + i * 12 }]); }, () => send("touchEnd", []));
    const off = await p.evaluate(() => [...document.querySelectorAll(".night-fs button")].filter((b) => b.offsetParent).filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map((b) => b.innerText || b.className));
    must(!off.length, "按钮跑到屏幕外面：" + off.join("、"));
    await p.locator(".night-fs button[aria-label=攻]").tap();
  } else {
    await moveTest(p, () => p.keyboard.down("KeyD"), () => p.keyboard.up("KeyD"));
    await until(p, "(S) => S.p.ground", "没落地"); const y = await S(p, "(S) => S.p.y");
    await press(p, "KeyW"); await until(p, "(S, y) => S.p.y < y - 20", "按跳，没跳起来", y);
    await until(p, "(S) => S.p.ground", "跳起来没落地"); await press(p, "KeyJ");
  }
  await until(p, '(S) => S.p.st === "attack" || !!S.p.move', "按攻击，没出招");
  await p.waitForTimeout(400); await shot("2-打");
  /* 暂停：时间要停住；继续：时间要接着走 */
  await p.locator(".night-fs .pause-btn").click(); await p.waitForSelector(".night-fs .overlay:not([hidden])");
  const t0 = await S(p, "(S) => S.time"); await p.waitForTimeout(500); must((await S(p, "(S) => S.time")) === t0, "暂停了，时间还在走"); await shot("3-暂停");
  await p.locator(".night-fs .ov-btns >> text=/^继续$/").click(); await until(p, "(S, t) => S.time > t + 0.2", "点了继续，时间没走", t0);
  /* 重新开始：同一页再来一局，时间从头算 */
  await until(p, "(S) => S.time > 4", "打不到 4 秒", null, 15000);
  await p.locator(".night-fs .pause-btn").click(); await p.locator(".night-fs .ov-btns >> text=/^重新开始$/").click();
  await p.waitForTimeout(500); await p.locator(".night-fs .ov-btns .btn.bad").click();
  await p.locator(".night-fs .ov-btns .btn.solid >> text=/^开打$/").click();
  await until(p, "(S) => S.night === 1 && S.time < 3 && S.p.hp === S.p.max", "重新开始以后不是新的一局"); await shot("4-重开");
  await p.locator(".night-fs .pause-btn").click(); await p.locator(".night-fs .ov-btns >> text=/^退出$/").click(); await p.waitForTimeout(500);
  await p.locator(".night-fs .ov-btns .btn.bad").click(); await p.waitForSelector(".night-fs", { state: "detached" }); await p.waitForSelector(".gi-btns");
});

for (const s in SCREENS) for (const m of MINIS) add("minis", `小游戏 ${m} · ${s}`, s, "mini-" + m, async (p, shot) => {
  await shot("1-开始");
  if (m === "memory") { /* 翻两张牌要算一步；重新开始归零 */
    const card = p.locator(".mem-card"); await card.nth(0).click(); await card.nth(1).click();
    await p.waitForFunction(() => /步数 1 /.test(document.querySelector(".mem-info").textContent), null, { timeout: 3000 }); await shot("2-翻牌");
    await p.locator(".mem >> text=重新开始").click(); await p.waitForFunction(() => /步数 0 /.test(document.querySelector(".mem-info").textContent), null, { timeout: 3000 }); return;
  }
  if (m === "glass") { /* 点一块玻璃上色，「撤销」要亮起来；点了撤销又要暗掉 */
    await p.waitForTimeout(800); must(await painted(p, "#sg-over"), "画面是一片纯色");
    const undo = (off) => p.waitForFunction((off) => document.querySelector("#sg-undo").disabled === off, off, { timeout: 3000 });
    await undo(true); const r = await p.locator("#sg-over").boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height * 0.32);
    await undo(false).catch(() => { throw new Error("点玻璃，没上色"); }); await shot("2-上色"); await p.locator("#sg-undo").click(); await undo(true); return;
  }
  const over = ".stage.mini .overlay"; await p.locator(over + " .ov-btns .btn.solid").click(); await p.waitForSelector(over, { state: "hidden" });
  if (s === "电脑") { await p.keyboard.down("KeyD"); await p.waitForTimeout(500); await p.keyboard.up("KeyD"); } else await p.waitForTimeout(500);
  must(await painted(p, ".stage.mini canvas"), "画面是一片纯色"); await shot("2-玩");
  await p.locator(".gl-pause").click(); await p.waitForFunction(() => /暂停/.test(document.querySelector(".stage.mini .overlay h2").textContent), null, { timeout: 3000 });
  await p.locator(over + " .ov-btns .btn.ghost").click(); /* 结算 */
  await p.waitForTimeout(500); await shot("3-结算"); await p.locator(over + " .ov-btns .btn.solid").first().click();
  await p.waitForFunction(() => document.querySelector(".stage.mini .overlay").hidden, null, { timeout: 4000 }).catch(() => { throw new Error("结算以后点再来一局，没开始"); });
});

/* ---------- 后面几夜、首领、倒下 ---------- */
/* 真的用按键打。「布置」只有两样，不然一夜要等 20 分钟：角色血厚、攻击高（strong）；这一夜的名单压成每种怪各一只、加一只精英（rush）。
   首领什么时候来、怎么打才会掉血、天赋、跟到下一夜的、结算、存档都是游戏自己的规矩 */
const ME = { uid: "playtest", num: "10000001", name: "试玩员", email: "", isAdmin: false };
const saveOf = (player) => ({ msj_session: ME, msj_users3: { [ME.num]: { uid: ME.uid, name: ME.name, email: "", pw: "playtest" } }, msj_player_playtest: { crystals: 0, owned: ["lenie"], ...player } });
const account = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("msj_player_playtest")));
const rush = (p) => S(p, `(S) => { const N = S.nt, seen = new Set(), L = N.list.filter((e) => { const k = e.elite ? "精英" : e.k; if (seen.has(k)) return false; seen.add(k); return true; });
  L.forEach((e, i) => { e.at = 0.2 + i * 0.05; }); N.list = L; N.total = L.length + N.old; N.surges = N.surges.slice(0, 1).map((g) => ({ ...g, at: 0.3, i: 0 })); return [...seen]; }`);
const strong = (p, atk) => S(p, "(S, atk) => { S.p.max = S.p.hp = 1e6; S.mods.atk = atk; }", atk);
const LOOK = `(S) => { const P = S.p, live = S.foes.filter((f) => f.st !== "dead"), b = live.find((f) => f.type === "boss"), near = (L) => L.sort((a, c) => Math.abs(a.x - P.x) - Math.abs(c.x - P.x))[0], meat = near(live.filter((f) => f.type === "feast"));
  let t = null, kind = ""; if (b && b.kind === "weiyuan" && b.immortal && !(b.mortalT > 0) && !P.flower) { t = S.flowerAt; kind = "flower"; } else if (b && b.kind === "weiyuan" && meat && !P.flower && !(b.mortalT > 0)) { t = meat; kind = "feast"; } else if (b) { t = b; kind = "boss"; } else t = near(live.filter((f) => !f.fly && !f.under));
  return { over: S.over, won: S.won, night: S.night, choosing: S.choosing, done: S.nt && S.nt.done, x: P.x, y: P.y, ground: P.ground, flower: !!P.flower, kind, tx: t && t.x, ty: t && t.y, hp: P.hp, nan: ![P.hp, P.x, P.y].every(Number.isFinite) || live.some((f) => ![f.hp, f.x, f.y].every(Number.isFinite)),
    boss: b && { hp: b.hp, max: b.maxHp, kind: b.kind, phase: b.phase, immortal: !!b.immortal, mortal: b.mortalT > 0, plan: b.plan } }; }`;
/* 机器人：看着场上，用键盘走过去打。stop(s) 返回 true 就停手；挑天赋的页面弹出来就按 1 */
async function fight(p, stop, ms, why, each, calm) { /* calm：只走过去，不出手 */
  const held = new Set(), hold = async (k, on) => { if (on && !held.has(k)) { held.add(k); await p.keyboard.down(k); } else if (!on && held.has(k)) { held.delete(k); await p.keyboard.up(k); } }, end = Date.now() + ms; let s;
  try {
    for (;;) {
      s = await S(p, LOOK); must(!s.nan, "有人的血量或位置算坏了（NaN）"); if (each) await each(s); if (await stop(s)) return s;
      must(Date.now() < end, why + "：" + JSON.stringify(s));
      if (s.choosing) { await hold("KeyA", false); await hold("KeyD", false); await p.waitForTimeout(250); await press(p, "Digit1"); continue; }
      const dx = s.tx == null ? 0 : s.tx - s.x, close = s.kind === "flower" ? 12 : s.kind === "boss" ? 90 : 60;
      await hold("KeyD", dx > close); await hold("KeyA", dx < -close);
      if (s.kind === "flower" && Math.abs(dx) < 110 && s.ty < s.y - 50) await press(p, "KeyW", 30);
      else if (!calm && s.kind !== "flower" && Math.abs(dx) <= close + 40) { if (Math.abs(dx) > 5 && Math.abs(dx) <= close) await press(p, dx > 0 ? "KeyD" : "KeyA", 20); await press(p, "KeyJ", 30); }
      await p.waitForTimeout(60);
    }
  } finally { for (const k of held) await p.keyboard.up(k); }
}
/* 等一件事发生；中间弹出挑天赋（进度随时会满，游戏停着等人选）就按 1。key：每次顺手按的键 */
async function wait(p, f, why, a, ms = 12000, key = "") {
  for (const end = Date.now() + ms; ;) { const s = await S(p, `(S, a) => ({ ok: !!(${f})(S, a), c: S.choosing })`, a); if (s.ok) return; must(Date.now() < end, why); await p.waitForTimeout(s.c ? 250 : 60); if (s.c) await press(p, "Digit1"); else if (key) await press(p, key); }
}
/* 打一个首领，从它出来打到倒下；看着它真的走完自己的每一步 */
async function beat(p, shot, name) {
  await wait(p, '(S) => S.foes.some((f) => f.type === "boss" && f.st !== "dead")', "首领没出来", null, 20000);
  await S(p, '(S) => { const b = S.foes.find((f) => f.type === "boss"); S.p.max = S.p.hp = 1e6; S.mods.atk = 0.1; }'); await shot(name + "-1-出场");
  /* 先站在它旁边不还手，挨到一下再打：火力太猛，几秒就打死了，它一招都来不及出 */
  let low = 1e6, seen = 0; await fight(p, (s) => { if (s.hp < low - 0.5) seen++; low = s.hp; return seen && s.boss && s.boss.plan; }, 30000, "站在" + name + "旁边不还手，半天没挨打", null, true);
  await S(p, '(S) => { const b = S.foes.find((f) => f.type === "boss"); S.mods.atk = Math.max(1, b.maxHp / 500); }');
  const got = new Set(); let kind = "", half = false;
  await fight(p, (s) => s.won || (got.size && !s.boss), 75000, name + " 75 秒没打死", async (s) => {
    const b = s.boss; if (!b) return; kind = b.kind; got.add("出场"); if (b.plan) got.add("招式 " + b.plan);
    if (b.hp < b.max * 0.55 && !half) { half = true; await shot(name + "-2-半血"); }
    if (b.immortal && !got.has("不朽")) { got.add("不朽"); await shot(name + "-3-不朽"); } if (s.flower && !got.has("拿到花")) { got.add("拿到花"); await shot(name + "-4-拿花"); } if (b.mortal && !got.has("分裂")) { got.add("分裂"); await shot(name + "-5-分裂"); }
  });
  await shot(name + "-6-倒下"); must([...got].some((k) => k.startsWith("招式")), name + " 一招都没出");
  if (kind === "weiyuan") for (const k of ["不朽", "拿到花", "分裂"]) must(got.has(k), "伪源没经过「" + k + "」就倒了");
}
/* 这一夜收场的那一刻还剩几只：逐帧记，数法跟 night.js 一样（小偷、首领、宴肉不算；叫出来的、裂出来的会跟去，但不计数） */
const watchLeft = (p) => p.evaluate(() => { if (window.__ptOn) return; window.__ptOn = 1; const f = () => { const S = window.__mizpahStory(), N = S && S.nt; if (N && !N.done) window.__ptLeft = S.foes.filter((f) => f.st !== "dead" && !["thief", "boss", "feast"].includes(f.type) && !f.free).length + N.wait.filter((e) => e.k !== "thief" && !e.free).length; requestAnimationFrame(f); }; f(); });
/* 过一夜：布置 → 打一会儿 → 按 G 跳过（首领夜是打倒首领）→ 挑天赋 → 第二天 */
async function oneNight(p, shot, n, from) {
  await wait(p, "(S, n) => S.night === n && S.nt && !S.nt.done && S.banner <= 1", `没到第 ${n} 夜`, n, 12000);
  if (from) { const old = await S(p, "(S) => S.nt.old"); must(Math.abs(old - from) <= 2, `上一夜剩 ${from} 只，跟过来的却是 ${old} 只`); }
  await watchLeft(p); await strong(p, 4); const kinds = await rush(p), boss = await S(p, "(S) => S.boss");
  await wait(p, "(S) => S.nt.all", `第 ${n} 夜的怪没出完`); const t = Date.now(); await fight(p, () => Date.now() - t > 1800, 20000, "打不动"); await shot(`第${n}夜-1-打`);
  must(await painted(p, ".night-fs canvas"), `第 ${n} 夜画面是一片纯色`);
  if (boss) { await fight(p, (s) => !!s.boss, 20000, `第 ${n} 夜怪出完了，首领没来`); await beat(p, shot, `第${n}夜首领`); }
  else await wait(p, "(S) => !!S.nt.done", `第 ${n} 夜按 G 没跳过`, null, 6000, "KeyG");
  const left = await p.evaluate(() => window.__ptLeft);
  return { left, kinds };
}
const nextDay = (p, n) => fight(p, (s) => s.night > n && !s.choosing, 15000, `第 ${n} 夜过完，没到下一夜`);

for (const [mode, name, s] of [["normal", "普通", "电脑"], ["hard", "困难", "竖屏"], ["abyss", "归弃", "横屏"]]) add("deep", `十夜 · ${name} · ${s}`, s, "game", async (p, shot) => {
  await p.click(".gi-btns .btn.solid"); await p.click(".mode-list .art-" + mode); await p.locator(".night-fs .ov-btns .btn.solid").click();
  let left = 0; const all = new Set();
  for (let n = 1; n <= 10; n++) { const r = await oneNight(p, shot, n, left); left = r.left; r.kinds.forEach((k) => all.add(k)); if (n < 10) { await nextDay(p, n); must((await S(p, "(S) => S.picks.length")) > 0, "过了夜，天赋没拿到"); } }
  await p.waitForSelector(".night-fs .go-on", { timeout: 12000 }).catch(() => { throw new Error("打赢伪源，没出来通关结算"); }); await shot("通关");
  must(/长夜已尽/.test(await p.locator(".night-fs .overlay h2").first().innerText()), "通关结算的标题不对");
  const a = await account(p); must(a.cleared === true, "通关没记进存档"); must(a.dawn > 0, "通关没给曙光"); must(a.crystals > 0, "通关没给源晶");
  must(all.size >= 15, `十夜只见到 ${all.size} 种怪`);
  /* 留着天赋接着打无尽：第 11 夜 */
  const picks = await S(p, "(S) => S.picks.length"); await p.locator(".go-on button", { hasText: "无尽" }).click();
  await oneNight(p, shot, 11, 0); await nextDay(p, 11); must((await S(p, "(S) => S.picks.length")) >= picks, "接着打无尽，天赋少了");
}, saveOf({}));

for (const s in SCREENS) add("deep", `单挑伪源 · ${s}`, s, "game", async (p, shot) => {
  await p.click(".gi-btns .btn.solid"); await p.click(".mode-list .art-boss"); await p.click(".mode-list .art-weiyuan"); await p.locator(".night-fs .ov-btns .btn.solid").click();
  await until(p, "(S) => S && S.time > 0.3", "没开打"); await S(p, "(S) => { S.p.max = S.p.hp = 1e6; S.mods.atk = 20; }");
  await fight(p, (x) => !!x.boss, 40000, "伪源没出来"); await beat(p, shot, "伪源");
  await p.waitForFunction(() => { const o = document.querySelector(".night-fs .overlay"); return o && !o.hidden && /长夜已尽/.test(o.innerText); }, null, { timeout: 12000 }).catch(() => { throw new Error("打赢了没出结算"); }); await shot("结算");
}, saveOf({ cleared: true }));

for (const s in SCREENS) add("deep", `倒下和复活 · ${s}`, s, "game", async (p, shot) => {
  await enterNight(p); const fall = async () => { await S(p, "(S) => { S.p.hp = 1; }"); await p.waitForSelector(".night-fs .aid-revive", { timeout: 40000 }).catch(() => { throw new Error("一滴血站着挨打，没倒下"); }); };
  await until(p, "(S) => S.banner <= 1", "第一夜没开始"); await rush(p); await fall(); await shot("1-倒下");
  const price = +(await p.locator(".aid-revive .btn.solid", { hasText: /花 \d+ 源晶复活/ }).innerText()).match(/\d+/)[0]; await p.locator(".aid-revive .btn.solid").click();
  await until(p, '(S) => !S.over && S.p.hp > S.p.max * 0.8 && S.p.st !== "dead"', "花了源晶，没站起来"); await shot("2-站起来"); must((await account(p)).crystals === 1000 - price, `复活该扣 ${price}，存档里剩 ${(await account(p)).crystals}`);
  await p.waitForTimeout(2300); await fall(); await p.locator(".aid-revive .btn.ghost").click();
  await p.waitForFunction(() => /长夜吞没了你/.test(document.querySelector(".night-fs .overlay").innerText), null, { timeout: 8000 }).catch(() => { throw new Error("点了直接结算，没出结算"); });
  must(/不计入排行榜/.test(await p.locator(".night-fs .overlay").innerText()), "复活过，结算没说不计入排行榜"); await shot("3-结算");
  await p.locator(".night-fs .ov-btns >> text=/^再来一局$/").click(); await p.locator(".night-fs .ov-btns .btn.solid >> text=/^开打$/").click(); await until(p, "(S) => S.night === 1 && S.time < 3 && !S.over && S.p.hp === S.p.max", "再来一局，不是新的一局");
}, saveOf({ crystals: 1000 }));

/* 每个角色、每款玩家能穿的皮肤、每个颜色：名单直接从游戏里读，以后加新的自动测到 */
async function addSkins() {
  const { ctx, p } = await open("电脑", "home");
  const list = await p.evaluate(async () => {
    const v = new URL(document.querySelector('script[src^="app.js"]').src).search, [C, K] = await Promise.all([import("/characters.js" + v), import("/skins.js" + v)]);
    return C.CHARACTERS.filter((c) => !c.arenaOnly).flatMap((c) => K.allSkinsFor(c).flatMap((k) => (K.tintsOf(k) || [[null]]).map((t) => ({ id: c.id, k, tint: t[0], name: c.name + "「" + K.SKIN_INFO[k].name + "」" + (t[1] || "") }))));
  });
  await ctx.close();
  const heroes = [...new Set(list.map((x) => x.id))], skins = [...new Set(list.map((x) => x.id + ":" + x.k))], me = { uid: "playtest", num: "10000001", name: "试玩员", email: "", isAdmin: false };
  for (const x of list) {
    if (only && ![x.id, x.id + ":" + x.k].includes(only)) continue;
    const save = { msj_session: me, msj_users3: { [me.num]: { uid: me.uid, name: me.name, email: "", pw: "playtest" } }, msj_char: x.id, ["msj_skin_" + x.id]: x.k,
      msj_player_playtest: { crystals: 0, owned: heroes, skins, selected: x.id, skinSel: { [x.id]: x.k, ...(x.tint ? { [x.id + ":" + x.k]: x.tint } : {}) } } };
    add("skins", x.name, "电脑", "game", async (p, shot) => {
      await p.waitForFunction((n) => document.querySelector(".gi-keys") && document.querySelector(".gi-keys").innerText.includes("现在出战：" + n), x.name.split("「")[0], { timeout: 8000 }).catch(() => { throw new Error("没换成这个角色"); });
      const on = await p.evaluate(async ({ id, k }) => { const v = new URL(document.querySelector('script[src^="app.js"]').src).search, [C, K] = await Promise.all([import("/characters.js" + v), import("/skins.js" + v)]); return K.skinOf(C.CHARACTERS.find((c) => c.id === id)) === k; }, x);
      must(on, "皮肤没穿上");
      await enterNight(p); await moveTest(p, () => p.keyboard.down("KeyD"), () => p.keyboard.up("KeyD"));
      await shot("1-站");
      for (let i = 0; i < 3; i++) await press(p, "KeyJ", 40), await p.waitForTimeout(180);
      await shot("2-普攻"); await p.waitForTimeout(500); await press(p, "KeyJ", 600); await shot("3-重击"); await p.waitForTimeout(500);
      await press(p, "KeyW"); await p.waitForTimeout(120); await press(p, "KeyI"); await shot("4-跳闪"); await until(p, "(S) => S.p.ground", "跳起来没落地");
      await p.waitForTimeout(400); await S(p, "(S) => { S.p.en = 100; }"); /* 布置：大招攒满。放不放得出来看按键 */
      const t = await S(p, "(S) => S.tl.ult"); await press(p, "KeyU", 80);
      await p.waitForTimeout(250); await shot("5-大招");
      const out = (ms) => until(p, '(S, t) => S.tl.ult > t || S.p.en < 60 || S.p.st === "aim" || S.aiming', "大招攒满了按 U，没放出来", t, ms);
      await out(800).catch(async () => { await press(p, "KeyU", 80); await out(3000); }); /* 尘洛要按两次：第一次复刻，第二次才放 */
      await p.waitForTimeout(900); const r = await S(p, "(S) => ({ t: S.time, hp: S.p.hp, x: S.p.x, y: S.p.y })");
      must([r.hp, r.x, r.y].every(Number.isFinite), "血量或位置算坏了（NaN）：" + JSON.stringify(r)); must(await painted(p, ".night-fs canvas"), "画面是一片纯色");
      await until(p, "(S, t) => S.time > t + 0.2", "游戏卡住，时间不走了", r.t);
    }, save);
  }
}

/* ---------- 跑 ---------- */
async function one(t) {
  const dir = path.join(OUT, `${t.suite}-${t.name}`.replace(/[\\/:*?"<>|\s]+/g, "_")), at = Date.now(); fs.mkdirSync(dir, { recursive: true });
  let o, why = [];
  const shot = (n) => o.p.screenshot({ path: path.join(dir, n + ".jpg"), type: "jpeg", quality: 80 });
  try { o = await open(t.screen, t.hash, t.save); o.p.setDefaultTimeout(10000); await t.run(o.p, shot); await o.p.waitForTimeout(100); }
  catch (e) { why.push(String(e.message || e).replace(/\u001b\[\d+m/g, "").split("\n").filter((l) => /\S/.test(l)).slice(0, /Timeout/.test(e.message) ? 3 : 1).join(" ").slice(0, 300)); if (o) await shot("没过").catch(() => {}); }
  if (o) { why.push(...o.errs); await o.ctx.close().catch(() => {}); }
  const r = { 组: t.suite, 名字: t.name, 过: !why.length, 秒: +((Date.now() - at) / 1000).toFixed(1), 问题: why, 截图: dir };
  console.log(`${r.过 ? "✓" : "✗"} ${t.name}（${r.秒} 秒）${why.map((w) => "\n    " + w).join("")}`); return r;
}
(async () => {
  let pw; try { pw = require("playwright"); } catch (_) { console.error("没装 playwright：npm i -g playwright 以后再跑"); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(); BASE = "http://127.0.0.1:" + srv.address().port;
  const at = Date.now(); browser = await pw.chromium.launch();
  if (what === "all" || what === "skins") await addSkins();
  const q = tests.filter((t) => (what === "all" || t.suite === what) && (!only || what === "skins" || t.name.includes(only))), n = q.length, out = [];
  if (!n) { console.error("没有符合的测试：" + only); await browser.close(); srv.close(); process.exit(2); }
  await Promise.all(Array.from({ length: Math.min(JOBS, n) }, async () => { while (q.length) out.push(await one(q.shift())); }));
  await browser.close(); srv.close();
  const bad = out.filter((r) => !r.过); fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(out, null, 1));
  console.log(`\n${n} 项，过了 ${n - bad.length}，没过 ${bad.length}，用了 ${Math.round((Date.now() - at) / 1000)} 秒。截图和 report.json：${OUT}`);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
