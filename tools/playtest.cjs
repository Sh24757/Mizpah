#!/usr/bin/env node
/* 自动试玩：开一个真的（无头）浏览器，像玩家一样点按钮、按键、点屏幕，核对「按之前 → 按之后」有没有变，抓所有报错，存截图。
   只读游戏状态（window.__mizpahStory），不改游戏代码。用法和说明见 开发说明.md「自动试玩」。

     node tools/playtest.cjs                 全部
     node tools/playtest.cjs pages|night|minis|skins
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
const SUITES = ["pages", "night", "minis", "skins"];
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
