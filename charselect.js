import { loadIllustrated } from "./illustrated.js?v=1798912574";
// 选择角色界面：左边大预览（角色会动、会示范出招），右边角色列表。
// openCharSelect({ title, current, owned, onPick, onCancel })
// charButton(label, char, onPick, opts) —— 一个按钮，显示“我 · 塞连斯 ›”，点了打开选择界面
import { myMastery, masteryRow, masTitle } from "./progress.js?v=1798912574";
import { h, toast } from "./util.js?v=1798912574";
import { sfx } from "./sfx.js?v=1798912574";
import { CHARACTERS, CLASS_OF, heroCost } from "./characters.js?v=1798912574";
import { Fighter } from "./fighter.js?v=1798912574";
import { duelStats } from "./duel-tank.js?v=1798912574";
import { skinQuest, claimNow, gotText } from "./quests.js?v=1798912574";
import { classRow } from "./hero-card.js?v=1798912574";
import { heroNews } from "./news.js?v=1798912574";
import { SKIN_INFO, skinsFor, allSkinsFor, skinOf, isLimited, setSkin, skinOwned, skinCost, buySkin, tintsOf, tintOf, setTint, skinLabel, isGuest, heroOwned, buyHero, shelved, keptSkins, skinTag, tierChip } from "./skins.js?v=1798912574";

// 普攻第一刀实际伤害（和竞技场一样的算法：atkV × 招式倍率 × 2；多段的写成 段数×每段）
function realHit(c) {
  try {
    const f = new Fighter({ char: c, x: 0, face: 1, world: { width: 1000, ground: 0 }, fx: { text() {}, burst() {}, parts: [], slash() {}, shake: 0 } });
    const M = f.mv("l1"), per = Math.round(f.atkV * M.dmg * 2), n = M.multi && (M.noLunge || M.twin) && M.hits ? M.hits.length : 1;
    return { total: per * n, label: n > 1 ? `${n}×${per}` : String(per) };
  } catch (_) { return { total: c.stats.atk, label: String(c.stats.atk) }; }
}
const JUMP = 13.4, ramp = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }; /* 「限定」的预览：第几秒开始跳，后面两个形态都从这里往后数 */
/* 重击有两下不一样的（费尔先投靠、再翻脸）；大招的样子怎么在预览里开起来，left 还剩几秒 */
/* 瞬移过去的（喜灵）：人留在画面中间，只记一笔，让皮肤知道用过了 */
const went = (f, k, d) => { const j = f.joy; if (j) j.moves.push({ k, n: ++j.n, x0: f.x + d, y0: f.y, x1: f.x, y1: f.y, a0: false, a1: false, t: 0 }); };
const HEAVY = { winter: (f) => went(f, "blink", -76), deer: (f) => { f.st = "chase"; f.t = 0; f.chaseT = 0.3; f.chaseVx = f.chaseVz = 0; f.vx = 0; }, feitie: (f) => { f.st = "burrow"; f.t = 0; f.burrowCd = 0; } }, STAB = { yuanxiao: "stab" }, BIG = {
  yuanxiao: (f, left) => { f.turnT = Math.max(0, left); f.turnP = 1; },
  peddler: (f, left) => { if (left > 0 && !f.klass) f.klass = { x: f.x, y: f.world.ground, z: null, t: 0, T: left, R: 88, p: 1, acts: new Map(), chalk: [] }; },
  shadow: (f, left) => { if (left > 0.2 && !(f.rewriteT > 0)) { f.gainBarrier(0.3); f.rewriteT = f.rewriteT0 = left; } },
  winter: (f, left) => { if (left > 3 && !(f.candyfx && f.candyfx.uT > 0)) went(f, "ult", -60); },
  deer: (f, left) => { if (left > 0.3) { if (!(f.rideT > 0)) f.ultAt = f.anim; f.rideT = left; f.wind = 100; } },
  feitie: (f, left) => { if (left > 0.2) f.decisiveT = Math.max(f.decisiveT || 0, left); }
};
export function makePreview(canvas, size) {
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = size.w, H = size.h;
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const world = { ground: H - (size.k ? 34 : 24), width: W, plats: [] }; /* 脚下多留一点，乐尼脚下那排小记号才露得全 */
  const fx = { parts: [], texts: [], shake: 0, stop: 0, slow: 0, flash: 0, burst() {}, text() {}, slash(x, y, face, col) { this.parts.push({ x, y, face, col, life: 0.16 }); } };
  let f = null, raf = 0, last = 0, t = 0, step = 0, showRun = false, shown = false, zoom = 1, side = 0, stroll = false, forms = false, big = null, B0 = 6.4;
  const set = (c) => {
    f = new Fighter({ char: c, name: " ", x: W / 2, face: 1, world, fx });
    if (f.notch && skinOf(c) === "voyage") f.notch.n = 5; /* 「远航」：预览里升满帆，不然看不到船帆 */
    f.name = ""; f.inv = 0; f._shop = true; step = 0; t = 0; zoom = (SKIN_INFO[skinOf(c)].zoom || 1) * (c.notch ? 0.9 : c.lance ? 0.86 : 1); side = SKIN_INFO[skinOf(c)].side || (c.notch ? 6 : c.lance ? -18 : 0); /* 霍纳背上插着旗、贝克的枪长：缩一点，别顶到边 */ /* side：身后还跟着一位的（「鹿铃」的驯鹿），人往前站一点 */
    showRun = ["illustrated", "tideIllustrated", "king", "sourceKing", "forestChild"].includes(skinOf(c)); forms = isLimited(c); stroll = forms || ["koi", "star", "lava", "kite", "harvest", "box"].includes(skinOf(c)); big = BIG[skinOf(c)]; B0 = STAB[skinOf(c)] ? 6.4 : 4.4; /* 「元宵」「货郎」「锦鲤」「追星」「熔岩」「纸鸢」「丰年」「纸箱骑士」：站着、走路、跑步都有小动作，先演一遍再出招 */
  };
  const scale = size.k || Math.min(1.8, H / 120);
  function loop(ts) {
    if (canvas.isConnected) shown = true; else if (shown) return; /* 界面已经被收走了（按返回换页）：自己停下 */
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; t += dt;
    if (!f) return;
    if (stroll) { /* 站 0~3.8 秒，慢慢走到 6.4，跑到 7.9，接着出三招。「限定」有两套走路：第一套走到 5、跑到 6.6，停一下，第二套走到 9.2、跑到 10.4 */
      const go = forms ? (t > 2.6 && t < 6.6) || (t > 7.4 && t < 10.4) : t > 3.8 && t < 7.9; f.input.right = go; f.input.left = false; f.input.walk = (forms ? t < 5 || (t > 7 && t < 9.2) : t < 6.4) ? 0.45 : 1;
      if (t > (forms ? 11 : 8.5) && step === 0) { f.press("attack", true); step = 1; } if (step >= 1 && step <= 3 && f.st === "attack" && f.t > 0.1 && !f.queued) { f.press("attack", true); step++; } if (t > (forms ? JUMP + B0 + 4.4 : 10.8)) { t = 0; step = 0; f.x = W / 2; }
      if (forms) { /* 「限定」：接着跳两下、翻脸、当灯官，几个形态都看得到 */ const j = t - JUMP; if (j > 0 && step < 5) { f.press("jump", true); step = 5; } if (j > 0.1 && step === 5) { f.press("jump", false); step = 5.5; } if (j > 0.4 && step === 5.5) { f.press("jump", true); f.press("jump", false); step = 6; } if (j > 2 && step === 6) { const sk = skinOf(f.char); HEAVY[sk] ? HEAVY[sk](f) : f.start("heavy"); step = 7; } if (skinOf(f.char) === "feitie" && f.st === "burrow" && t - JUMP > 2.7) f.emerge(); if (step === 7 && (B0 < 6 || j > 3.7)) { if (B0 > 6) f.start(STAB[skinOf(f.char)]); step = 8; } if (j > B0) { if (big) big(f, B0 + 3.4 - j); if (j > B0 + 1.1 && step === 8) { f.press("attack", true); f.press("attack", false); step = 9; } } }
      if (forms && f.char.wind && !(f.rideT > 0)) f.wind = t > 9.4 && t < 11 ? 100 : Math.min(f.wind, 60); /* 藤希：先把两套走路演完，再让风势满一会儿（踩雪板） */
      const v0 = f.x; f.update(dt, []); if (go) { const d = f.x - v0; f.x = v0; if (f.kitefx) f.kitefx.k.x -= d; /* 燕子跟着人，地往后退 */ for (const a of [f.yxfx, f.pdfx, f.shadowfx, f.candyfx, f.deer, f.koifx, f.starfx, f.lavafx, f.kitefx, f.harvest, f.ftfx, f.boxfx]) if (a) for (const q of a.trail ? [...a.fx, ...a.trail] : a.row ? [...a.fx, ...a.row, ...(a.flock || [])] : a.fx) { q.x -= d; if (q.L) for (const p of q.L) p[0] -= d; /* 「纸箱骑士」跑起来的蜡笔路 */ } const r = f.deer; if (r) { r.x -= d; r.d.x -= d; for (const q of [...r.prints, ...r.rib]) q.x -= d; } /* 原地跑：地往后退，鹿也跟着算，不然它以为她站着 */ } else if (t < (forms ? JUMP - 0.4 : 8.4)) f.x += (W / 2 - f.x) * Math.min(1, dt * 8);
    } else {
    // 手绘皮肤先示范跑步，再接各角色原有的出招展示。
    if (t > 1.2 && step === 0) { f.press("attack", true); step = 1; }
    if (step >= 1 && step <= 3 && f.st === "attack" && f.t > 0.1 && !f.queued) { f.press("attack", true); step++; }
    if (t > 2.6 && step >= 3 && step < 9) { f.face = -f.face; step = 9; }
    if (t > 3.6) { t = 0; step = 0; f.x = W / 2; }
    if (showRun) {
      const running = t >= .32 && t < 1.05;
      f.input.right = running && f.face > 0;
      f.input.left = running && f.face < 0;
    }
    f.update(dt, []);
    if (showRun && f.st === "run") f.x = W / 2;
    }
    f.x = Math.max(W * 0.3, Math.min(W * 0.7, f.x));
    for (const q of fx.parts) q.life -= dt; fx.parts = fx.parts.filter((q) => q.life > 0);
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, W * 0.6);
    g.addColorStop(0, "rgba(255,255,255,0.08)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(0, world.ground, W, 2);
    const far = forms ? 1 - 0.26 * ramp(t, JUMP - 0.7, JUMP - 0.1) * (1 - ramp(t, JUMP + 1.4, JUMP + 1.9)) : 1, led = forms && f.yxfx ? f.yxfx.led : 0, tall = forms && f.candyfx ? f.candyfx.L.led * f.candyfx.L.run * f.candyfx.L.mv : 0, dr = forms ? f.deer : null, wide = dr ? 0.1 + 0.1 * dr.sl : 0, aside = dr ? Math.max(-38, Math.min(38, (f.x - dr.d.x) * 0.45)) : side; ctx.save(); ctx.translate(W / 2, world.ground); const Z = scale * zoom * far * (1 - 0.24 * tall - wide); ctx.scale(Z, Z); ctx.translate(-W / 2 + aside - 13 * led * led * (3 - 2 * led), -world.ground + (forms ? Math.max(0, world.ground - f.y - 10) : 0)); /* 跳起来镜头跟着抬、拉远一点，不然羊灯出框了；羊在前面走的时候人往后站一点；喜灵站到雪球上，拉远一点；驯鹿跑到哪边，镜头往哪边让 */
    f.draw(ctx);
    for (const q of fx.parts) { if (forms && q.vx != null) continue; /* 扬起来的尘土，不是刀光 */ ctx.globalAlpha = q.life / 0.16; ctx.strokeStyle = q.col; ctx.lineWidth = 5; const a = q.face > 0 ? 0 : Math.PI; ctx.beginPath(); ctx.arc(q.x, q.y, 58, a - 1.2, a + 1.2); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.restore();
  }
  raf = requestAnimationFrame(loop);
  return { set, stop: () => cancelAnimationFrame(raf) };
}

// 小头像：画一个静止的角色（战绩页也用，cls 换成小一号的样式）
export function portrait(c, cls = "cs-face") {
  const cv = h("canvas", { class: cls });
  const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), W = 64, H = 64;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const world = { ground: H + 30, width: W, plats: [] };
  const f = new Fighter({ char: c, name: " ", x: W / 2 - 2, face: 1, world, fx: { parts: [], burst() {}, text() {}, slash() {} } });
  f.name = ""; f.inv = 0;
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H); ctx.scale(0.95, 0.95); ctx.translate(-W / 2, -H); f.draw(ctx); ctx.restore();
  };
  draw();
  if (skinOf(c) === "illustrated") loadIllustrated(c.id).then((image) => { if (image && cv.isConnected) draw(); });
  return cv;
}

/* 皮肤的小图（皮肤商店用）：一个站着不动的小人。手绘的图要现下，下好了再画一遍 */
export function skinPic(c, k, W = 132, H = 116) {
  const cv = h("canvas", { class: "shop-pic" }), ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), world = { ground: H - 24, width: W, plats: [] };
  cv.width = W * dpr; cv.height = H * dpr; const { zoom = c.notch ? 0.92 : c.lance ? 0.9 : 1, side = c.notch ? 6 : c.lance ? -20 : 0 } = SKIN_INFO[k];
  const f = new Fighter({ char: { ...c, _skin: k }, name: " ", x: W / 2, face: 1, world, fx: { parts: [], burst() {}, text() {}, slash() {} } }); f.name = ""; f.inv = 0; f._shop = true; if (f.notch && k === "voyage") f.notch.n = 5;
  const draw = () => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.translate(W / 2, world.ground); ctx.scale(0.92 * zoom, 0.92 * zoom); ctx.translate(-W / 2 + side, -world.ground); f.draw(ctx); };
  draw(); for (const ms of [400, 1500, 4000]) setTimeout(() => cv.isConnected && draw(), ms);
  return cv;
}

// blocked(c)：返回一句话就表示这个模式里不能选（比如闯关还没做好的角色），按钮上显示这句话
/* owned：不给 = 谁都能选（电脑、陪练）；"mine" / 数组 / null = 我自己用的，没解锁的英雄要先用源晶买（站长全部都有） */
/* about(c)：别的玩法（长夜乱斗）用自己的一套数值和招式介绍，换掉竞技场那一套 */
export function openCharSelect({ title = "选择角色", current, owned, onPick, onCancel, blocked, note, onBought, about }) {
  let sel = CHARACTERS.find((c) => c.id === current) || CHARACTERS[0];
  const own = (c) => owned === undefined || heroOwned(c) || owned === null || (Array.isArray(owned) && owned.includes(c.id));
  const has = (c) => own(c) && !(blocked && blocked(c));
  let sure = null, busy = false; /* 买英雄：点两次确认 */
  const previewCv = h("canvas", { class: "cs-preview" });
  const info = h("div", { class: "cs-info" });
  const list = h("div", { class: "cs-list" });
  const okBtn = h("button", { class: "btn solid big" }, "选这个");
  const stage = h("div", { class: "cs-stage" }, previewCv, info);
  const body = h("div", { class: "cs-body" }, stage, h("div", { class: "cs-side" }, list, h("div", { class: "cs-ok" }, okBtn)));
  const root = h("div", { class: "cs-root" },
    h("div", { class: "cs-head" }, h("button", { class: "linkish", onclick: () => close(true) }, "← 返回"), h("h2", { text: title }), h("span")),
    body);
  document.body.append(root);
  /* 预览画多大，看放图的那一栏实际有多宽：图和名字左右并排时占一半左右；平板竖着图在上；手机竖着（flat）图自己占一整行。转屏、改窗口大小会重新量 */
  let pv = null, pvKey = "";
  const fit = () => {
    const flat = getComputedStyle(stage).display === "contents", box = flat ? body : stage, cs = getComputedStyle(box), room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const beside = getComputedStyle(info).display === "contents", short = matchMedia("(max-height: 520px)").matches, small = innerWidth < 640;
    const w = Math.floor(beside ? (short ? Math.min(room * 0.5, 220) : Math.min(room * 0.56, 340)) : flat ? room : Math.min(room, 360)), ph = beside ? (short ? 200 : 264) : small ? 170 : 240;
    if (pvKey === w + "x" + ph) return;
    pvKey = w + "x" + ph; if (pv) pv.stop();
    pv = makePreview(previewCv, { w, h: ph, k: beside ? Math.min(1.8, w / (short ? 175 : 200)) : 0 }); pv.set(sel); /* k 放大几倍：并排时图窄，按宽度算，不然挥出去的武器会被切掉 */
  };
  const onSize = () => (root.isConnected ? fit() : removeEventListener("resize", onSize)); /* 按返回换页时界面是被直接收走的，这里自己解绑 */
  addEventListener("resize", onSize);

  const bar = (n, v, max, label) => h("div", { class: "stat" }, h("span", { text: n }), h("div", { class: "bar" }, h("i", { style: `width:${Math.min(100, v / max * 100)}%` })), h("b", { text: label || String(v) }));
  function draw() {
    if (pv) pv.set(sel);
    const hitInfo = realHit(sel), dmg = hitInfo.total; // 跟实际打出来的一样：竞技场 Fighter.mv 算出来的普攻第一刀
    info.replaceChildren(
      h("div", { class: "char-title", text: (sel.era ? sel.era + " · " : "") + sel.title }),
      h("h3", { text: sel.name }), classRow(sel), about ? "" : heroNews(sel.id),
      h("div", { class: "skill" }, h("b", { text: "简介" }), h("span", { text: sel.desc })),
      ...(about ? [] : [h("div", { class: "stats" }, bar("生命", sel.stats.hp, 200, `${sel.stats.hp}`), bar("普攻", dmg, 40, hitInfo.label), bar("速度", sel.stats.speed, 300))]),
      myMastery() ? masteryRow(sel, myMastery()[sel.id]) : "",
      h("button", { class: "skin-btn", onclick: () => openSkins(sel, draw) }, h("span", { text: "皮肤" }), h("b", { text: skinLabel(sel) }), h("i", { text: `${skinsFor(sel).length}/${allSkinsFor(sel).length} 款 ›` })),
      ...(about ? about(sel) : [h("p", { class: "muted admin-only", style: "margin:2px 0 6px;font-size:12px", text: `提醒：竞技场里所有角色血量 ×2.5（${sel.name} ${duelStats(sel).hp} → ${Math.round(duelStats(sel).hp * 2.5)}），对局打得久一点；闯关里是原本的 ${sel.stats.hp}。` }),
      h("div", { class: "skill" }, h("b", { text: "大招 · " + sel.skill.name }), h("span", { text: sel.skill.desc })),
      sel.passive ? h("div", { class: "skill" }, h("b", { text: "被动 · " + sel.passive.name }), h("span", { text: sel.passive.desc })) : "",
      sel.styleDesc ? h("div", { class: "skill" }, h("b", { text: "玩法" }), h("span", { text: sel.styleDesc })) : ""]),
      note ? h("p", { class: "muted", style: "margin:6px 0 0;font-size:12px", text: note }) : "");
    list.replaceChildren(...CHARACTERS.map((c) => h("button", { class: "cs-tile" + (c === sel ? " on" : "") + (own(c) ? "" : " locked"), "data-sfx": "none", onclick: () => { sel = c; draw(); sfx.pick(c.id); /* 每个角色自己的三个音 */ } },
      portrait(c), h("span", { class: "cs-name", text: c.name }), myMastery() && myMastery()[c.id] ? h("span", { class: "cs-mas", style: `color:${masTitle(myMastery()[c.id].lv).col}`, text: `Lv${myMastery()[c.id].lv}` }) : "", h("span", { class: "cs-tag", text: CLASS_OF[c.id] || "" }), blocked && blocked(c) ? h("span", { class: "cs-tag", text: "未开放" }) : own(c) ? "" : h("span", { class: "cs-tag price" + (c.dawn ? " dawn" : ""), text: heroCost(c).tag }))),
      h("div", { class: "cs-tile soon" }, h("span", { class: "cs-q", text: "?" }), h("span", { class: "cs-name", text: "敬请期待" })));
    const why = blocked && blocked(sel);
    okBtn.disabled = !!why || busy || (!own(sel) && isGuest());
    okBtn.textContent = why || (has(sel) ? `选 ${sel.name}` : isGuest() ? `登录后才能解锁（${heroCost(sel).tag}）` : busy ? "解锁中…" : sure === sel ? `确定花 ${heroCost(sel).tag}？再点一次` : `用 ${heroCost(sel).tag} 解锁`);
  }
  okBtn.addEventListener("click", async () => {
    if (has(sel)) { close(false); onPick && onPick(sel); return; }
    if (busy || (blocked && blocked(sel)) || isGuest()) return;
    if (sure !== sel) { sure = sel; draw(); return; }
    const c = sel; busy = true; draw();
    let why = null; try { why = await buyHero(c); } catch (_) { why = "没存上，再试一次"; }
    busy = false; sure = null;
    if (why) toast(why); else { toast(`解锁了 ${c.name}`); try { onBought && await onBought(c); } catch (_) {} }
    if (root.isConnected) draw();
  });
  function close(cancel) { pv.stop(); removeEventListener("resize", onSize); root.remove(); if (cancel && onCancel) onCancel(); }
  draw(); fit(); /* 先把文字放进去再量：文字长了右边会多出滚动条 */
  return { close: () => close(true) };
}

export function charButton(label, char, onPick, opts = {}) {
  return h("button", { class: "char-btn", onclick: () => openCharSelect({ title: opts.title || (label.endsWith("角色") ? `选择${label}` : `选择${label}的角色`), current: char.id, owned: opts.owned, blocked: opts.blocked, note: opts.note, onBought: opts.onBought, onPick }) },
    h("span", { class: "muted", text: label }), portrait(char), h("b", { text: char.name }), h("span", { class: "cs-arrow", text: "›" }));
}

/* 直接打开某一款的介绍（任务页点「看看这款皮肤」用） */
export const openSkin = (c, k, onDone) => openSkins(c, onDone, k);

// ---------- 皮肤：选角色界面点「皮肤」进来，每款都有会动的预览；点一款弹出介绍，再决定用不用 ----------
function openSkins(c, onDone, first) {
  const pvs = [];
  const stopAll = () => { for (const p of pvs) p.stop(); pvs.length = 0; };
  const cur = skinOf(c);
  const grid = h("div", { class: "sk-grid" }), cards = {};
  const root = h("div", { class: "sk-root" },
    h("div", { class: "cs-head" }, h("button", { class: "linkish", onclick: () => close() }, "← 返回"), h("h2", { text: `${c.name} · 皮肤` }), h("span")),
    grid);
  for (const k of allSkinsFor(c)) { /* 没解锁的也列出来，标上价格 */
    const cv = h("canvas", { class: "sk-cv" });
    const own = skinOwned(c, k);
    const card = h("button", { class: "sk-card" + (k === cur ? " on" : "") + (own ? "" : " locked"), onclick: () => pop(k) },
      cv, tierChip(h, k), h("div", { class: "sk-name" }, h("b", { text: SKIN_INFO[k].name }), h("span", { class: "sk-tag" + (own ? "" : " " + skinCost(k).key), text: own ? skinTag(k) : skinCost(k).key === "quest" && !isGuest() ? questTag(c, k) : skinCost(k).tag })),
      k === cur ? h("span", { class: "sk-using", text: "使用中" }) : !own ? h("span", { class: "sk-using sk-lock", text: "未解锁" }) : null);
    grid.append(card);
    const pv = makePreview(cv, { w: 150, h: 130 }); pv.set({ ...c, _skin: k }); pvs.push(pv); cards[k] = pv;
  }
  const kept = keptSkins(c); /* 买过、现在收起来的：说一声，免得以为丢了 */
  if (kept.length) root.append(h("p", { class: "muted sk-kept", text: `你买过的${kept.map((k) => `「${SKIN_INFO[k].name}」`).join("")}先收起来了，没有丢，重新开放以后接着能穿。` }));
  document.body.append(root);
  function pop(k) {
    const cv = h("canvas", { class: "sk-cv big" });
    const using = k === skinOf(c), own = skinOwned(c, k), cost = skinCost(k), quest = !own && cost.key === "quest" ? skinQuest(c.id + ":" + k) : null; /* quest：不卖、做任务拿的，做到哪了 */
    let sure = null, busy = false, tint = tintOf(c, k); const T = tintsOf(k), ways = !own && !quest && !isGuest() && cost.ways || [cost]; /* ways：「精良」曙光、源晶都收，两个按钮，点哪个用哪样付 */
    /* 有几个颜色的：点哪个，上面的人就换哪个。已经解锁的，点了就记住；没解锁的先看看，解锁以后穿的就是正看着的这个 */
    const dots = T && h("div", { class: "sk-tints", role: "radiogroup", "aria-label": "颜色" }, T.map(([id, name, col]) => { const b = h("button", { class: "sk-tint", role: "radio", onclick: () => { tint = id; if (own) { setTint(c, k, id); if (cards[k]) cards[k].set({ ...c, _skin: k }); } paint(); } }, h("i", { style: `background:${col}` }), name); b.tint = id; return b; }));
    const paint = () => { for (const b of dots.children) { b.classList.toggle("on", b.tint === tint); b.setAttribute("aria-checked", b.tint === tint); } pv.set({ ...c, _skin: k, _tint: tint }); };
    /* 没解锁：游客只能用经典；登录的玩家用源晶或者曙光解锁（看品质），点两次确认，解锁了直接换上 */
    const act = h("button", { class: "btn solid", disabled: using || (!own && isGuest()) }, using ? "使用中" : own ? "使用这个皮肤" : isGuest() ? "登录后才能解锁" : quest ? (quest.ready ? "领取" : `去做任务（${quest.have}/${quest.need}）`) : `用 ${ways[0].tag} 解锁`), alt = ways[1] ? h("button", { class: "btn solid", onclick: () => buy(alt, ways[1]) }, `用 ${ways[1].tag} 解锁`) : null;
    act.onclick = async () => {
      if (own) { setSkin(c, k); pv.stop(); box.remove(); close(); return; }
      if (quest) { /* 做完了当场领、直接换上；没做完去任务页 */
        if (!quest.ready) { if (location.hash === "#quest") { pv.stop(); box.remove(); close(); } else location.hash = "#quest"; return; }
        if (busy) return; busy = true; act.disabled = true;
        try { const g = await claimNow(quest.id); if (g) toast(gotText(g)); setSkin(c, k); pv.stop(); box.remove(); close(); } catch (e) { busy = false; act.disabled = false; toast("没领上，再试一次"); }
        return;
      }
      buy(act, ways[0]);
    };
    const buy = async (b, w) => { /* 点两次确认；另一个按钮点过一次的不算 */
      if (busy) return; const calm = () => { act.textContent = `用 ${ways[0].tag} 解锁`; if (alt) alt.textContent = `用 ${ways[1].tag} 解锁`; }, lock = (v) => { busy = v; act.disabled = v; if (alt) alt.disabled = v; };
      if (sure !== b) { calm(); sure = b; b.textContent = `确定花 ${w.tag}？再点一次`; return; }
      lock(true); b.textContent = "解锁中…";
      let why = null; try { why = await buySkin(c, k, w.key); } catch (e) { why = "没存上，再试一次"; }
      if (why) { toast(why); sure = null; lock(false); calm(); return; }
      toast(`解锁了 ${SKIN_INFO[k].name}`); if (tint) setTint(c, k, tint); setSkin(c, k); pv.stop(); box.remove(); close();
    };
    const box = h("div", { class: "sk-pop" },
      h("div", { class: "sk-pop-card" },
        cv,
        h("h3", {}, `${SKIN_INFO[k].name} · ${c.name}`, tierChip(h, k)),
        dots, h("p", { text: SKIN_INFO[k].desc(c) + (T ? `买一次，${T.length} 个颜色都能换。` : "") }),
        shelved(k) ? h("p", { class: "muted", style: "font-size:13px", text: "这款收起来了，玩家看不到，现在只有站长能穿。" }) : null,
        !own ? h("p", { class: "muted", style: "font-size:13px", text: isGuest() ? "游客只能用经典皮肤。登录后可以解锁其他皮肤。" : quest ? quest.say : cost.ways ? `解锁要 ${cost.say}，挑一样付就行。解锁后永久能用，换设备也在。` : `解锁要 ${cost.say}${cost.key === "dawn" ? `（《不死长夜》打完十夜才有）` : ""}，解锁后永久能用，换设备也在。` }) : null,
        h("div", { class: "sk-pop-btns" + (alt ? " two" : "") },
          h("button", { class: "btn ghost", onclick: () => { pv.stop(); box.remove(); } }, "返回"),
          act, alt)));
    root.append(box);
    const pv = makePreview(cv, { w: 240, h: 190 }); if (dots) paint(); else pv.set({ ...c, _skin: k });
    box.addEventListener("click", (e) => { if (e.target === box) { pv.stop(); box.remove(); } });
  }
  function close() { stopAll(); root.remove(); onDone && onDone(); }
  if (first && allSkinsFor(c).includes(first)) pop(first);
}
const questTag = (c, k) => { const q = skinQuest(c.id + ":" + k); return q ? `任务 ${q.have}/${q.need}` : "做任务拿"; };
