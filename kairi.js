// 凯里（精灵王）：分灵手下。竞技场专用（characters.js 里 king: {...}）。
// 手下在凯里自己那台设备上算（人机、走位、出手、号令冲锋、倒戈）；联机对面只看快照（snap 里的 mn），
// 对面打到手下时发 { k: "mhit", id } 事件回来，由凯里这边结算（arena.js）。
import { sfx } from "./sfx.js?v=1797218146";

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* 默认数值：characters.js 的 king 里写了的会盖掉这些 */
export const KING_DEF = {
  heart: 50,      /* 普攻打中一次攒的人心（满 100 叫来一个手下） */
  max: 3,         /* 最多几个手下 */
  hits: 2,        /* 手下挨几下倒 */
  hitInv: 0.5,    /* 手下挨一下后 0.5 秒打不到（一套连招不会直接打死一个） */
  spd: 250,       /* 手下移动速度 */
  reach: 58,      /* 手下够得着的距离 */
  wind: 0.26,     /* 手下出手前摇 */
  atkCd: 1.0,     /* 手下两刀之间 */
  dmg: 1.25,      /* 手下一刀 = 凯里攻击 × 这个 */
  en: 2,          /* 手下打中一次给凯里多少大招能量 */
  leash: 520,     /* 离凯里太远就回来 */
  cmdCd: 4,       /* 号令冷却 */
  cmdSpd: 760,    /* 号令冲锋速度 */
  cmdRange: 460,  /* 号令最远冲多远 */
  cmdDmg: 1.2,    /* 号令撞到 = 凯里攻击 × 这个 */
  ultT: 6,        /* 称王：手下不会倒、伤害翻倍的时间 */
  ultMul: 2,
  turnAt: 0.25    /* 倒戈：血量低于这个比例 */
};
export const kingOf = (f) => ({ ...KING_DEF, ...(f.char.king || {}) });

const groundAt = (o, z) => (o.belt ? o.belt.base.ground + z - o.belt.D / 2 : o.world.ground);

// 分灵手下：竞技场里也算一个“目标”，对面的普攻、箭、大招都能打到它（打两下倒）
export class Minion {
  constructor(owner, id, x, z) {
    this.minion = true; this.owner = owner; this.id = id;
    this.x = x; this.z = z ?? owner.z ?? 0; this.belt = owner.belt; this.world = owner.world;
    this.y = groundAt(this, this.z); this.face = owner.face; this.char = owner.char;
    this.st = "idle"; this.t = 0; this.hits = 0; this.traitor = false; this.dieT = 0; this.spawn = 0.35;
    this.atkCd = rand(0.2, 0.6); this.swing = -1; this.charge = null; this.flashT = 0; this.vx = 0;
    this.walls = []; this.inv = 0; this.records = 0; this.bob = rand(0, 6.28); this.temp = 0;
    this.tx = this.x; this.ty = this.y; this.tz = this.z;
  }
  get ko() { return this.st === "ko"; }
  hurtbox() { return { x0: this.x - 13, x1: this.x + 13, y0: this.y - 58, y1: this.y }; }
  armored() { return false; }
  safe() { return !this.traitor && this.owner.kingT > 0; } /* 称王：手下不会倒 */
  // 挨打：伤害多少都算一下，挨够 2 下倒（称王期间不倒）
  receive(info) {
    if (this.ko || this.spawn > 0.2 || this.inv > 0) return "dodged";
    if (!(info.dmg > 0) && !info.cc) return "immune";
    const fx = this.owner.fx;
    this.flashT = 0.12; this.x += clamp((info.dir || 0) * 14, -14, 14);
    if (this.safe()) { if (!(this._safeTip > 0)) { this._safeTip = 0.5; fx.text(this.x, this.y - 74, "不倒", "#ffe08a"); } fx.burst(this.x, this.y - 30, "#ffe08a", 5, 140); return "hit"; }
    this.hits++; this.inv = KING_DEF.hitInv; fx.burst(this.x, this.y - 30, this.traitor ? "#ff7a7a" : "#cfe9ff", 7, 170);
    if (!this.owner.remote) sfx.from(this.owner).hit(false, "kairi");
    if (this.hits >= kingOf(this.owner).hits) this.die();
    return "hit";
  }
  die() {
    if (this.ko) return;
    this.st = "ko"; this.t = 0; this.charge = null; this.swing = -1;
    const fx = this.owner.fx; fx.burst(this.x, this.y - 30, this.traitor ? "#ff7a7a" : "#d8f0ff", 14, 200);
  }
}

// 叫来一个手下（在凯里身后一点）
export function summon(f, n = 1, temp = 0) {
  const K = kingOf(f);
  for (let i = 0; i < n; i++) {
    if (loyal(f).length >= K.max) return;
    f.minionSeq = (f.minionSeq || 0) + 1;
    const x = clamp(f.x - f.face * rand(30, 70), 30, f.world.width - 30);
    const m = new Minion(f, f.minionSeq, x, f.belt ? clamp((f.z || 0) + rand(-30, 30), 0, f.belt.D) : 0);
    m.temp = temp; f.minions.push(m);
    f.fx.burst(m.x, m.y - 30, f.C.glow, 12, 180);
  }
}
export const loyal = (f) => (f.minions || []).filter((m) => !m.ko && !m.traitor);
export const traitors = (f) => (f.minions || []).filter((m) => !m.ko && m.traitor);

// 竞技场每帧给一个角色的“目标”：对手本人 + 对手还忠心的手下 + 自己倒戈的手下
export function foesFor(self, other) {
  const out = [other];
  for (const m of other.minions || []) if (!m.ko && !m.traitor) out.push(m);
  for (const m of self.minions || []) if (!m.ko && m.traitor) out.push(m);
  return out;
}

// 普攻打中：攒人心，满了叫手下
export function gainHeart(f) {
  const K = kingOf(f);
  if (loyal(f).length >= K.max) { f.heart = 100; return; }
  f.heart = Math.min(100, (f.heart || 0) + K.heart);
  if (f.heart >= 100) { f.heart = 0; summon(f, 1); if (!f.remote) { f.fx.text(f.x, f.y - 128, "聚人", f.C.glow); sfx.from(f).summon(); } }
}

// 重击·号令：所有手下冲向瞄的地方（没瞄就冲最近的对手）
export function command(f) {
  const K = kingOf(f), L = loyal(f);
  if (f.cmdCd > 0) { if (!f.bot && !(f._cmdTip > f.anim)) { f._cmdTip = f.anim + 0.6; f.fx.text(f.x, f.y - 118, `号令 ${f.cmdCd.toFixed(1)}`, f.C.glow); } return false; }
  if (!L.length) { if (!f.bot && !(f._cmdTip > f.anim)) { f._cmdTip = f.anim + 0.6; f.fx.text(f.x, f.y - 118, "没有手下", "#cfc7b0"); } return false; }
  if (f.busy() || (f.st === "attack" && f.move === "heavy")) return false;
  let tx, tz = f.z || 0;
  const aim = f.input.meleeAim || f.input.atkAim;
  if (aim && Math.hypot(aim[0], aim[1]) > 0.2) { const l = Math.hypot(aim[0], aim[1]); tx = f.x + aim[0] / l * K.cmdRange; if (f.belt) tz = (f.z || 0) + aim[1] / l * K.cmdRange * 0.6; }
  else { const T = f.nearFoe(900); tx = T ? T.x : f.x + f.face * K.cmdRange; if (T && f.belt) tz = T.z; }
  tx = clamp(tx, 25, f.world.width - 25); if (f.belt) tz = clamp(tz, 0, f.belt.D);
  if (Math.abs(tx - f.x) > 4) f.face = Math.sign(tx - f.x);
  f.cmdCd = K.cmdCd; f.cmdAt = f.anim;
  L.forEach((m, i) => { m.charge = { x: tx + (i - (L.length - 1) / 2) * 22, z: tz, t: 0, hit: new Set() }; m.swing = -1; });
  f.act = (f.act || 0) + 1; f.st = "attack"; f.move = "heavy"; f.t = 0; f.queued = false; f.hitSet = new Set(); f.slashed = true; f.enDone = true; f.segHits = new Set(); f.shot = true;
  f.M = { t: 0.32, a0: 0.08, a1: 0.12, rx: 0, ry: 0, dmg: 0, kb: 0, up: 0, step: 0, cc: false, cmd: true };
  f.vx = 0;
  if (!f.remote) { f.fx.text(f.x, f.y - 128, "号令", f.C.glow, true); sfx.from(f).command(); }
  f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.3, col: f.C.glow, R: 70 });
  return true;
}

// 大招·称王：立刻补满 3 个手下；6 秒内手下不会倒、伤害翻倍
export function crown(f) {
  const K = kingOf(f);
  f.en -= 100; f.ultAt = f.anim; f.kingT = K.ultT; f.fx.flash = 0.18; f.fx.shake = 7;
  for (const m of loyal(f)) m.hits = 0;
  summon(f, K.max);
  f.fx.text(f.x, f.y - 130, f.char.skill.name, f.C.glow, true);
  f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.45, col: "#ffe08a", R: 150 }, { ring: true, x: f.x, y: f.y - 45, life: 0.3, col: f.C.glow, R: 90 });
}

// 尘洛复刻称王：叫来 2 个临时手下（4.2 秒后散掉），这段时间不会倒、伤害 ×1.7（70% 威力）
export function copyCrown(f, p) {
  f.kingT = KING_DEF.ultT * p; summon(f, 2, KING_DEF.ultT * p);
  f.copyKingMul = 1 + (KING_DEF.ultMul - 1) * p;
}

// 每帧：手下的走位、出手、号令冲锋、倒戈（只在凯里自己那台设备上算）
export function kingTick(f, dt, targets) {
  const K = kingOf(f);
  f.cmdCd = Math.max(0, (f.cmdCd || 0) - dt); f.kingT = Math.max(0, (f.kingT || 0) - dt);
  if (f.remote) { netTick(f, dt); return; }
  if (f.ko) { for (const m of f.minions) if (!m.ko) m.die(); }
  /* 倒戈：血量第一次掉到 25% 以下，离他最远的手下反过去打他（每回合一次） */
  if (f.char.king && f.turnArmed && !f.ko && f.hp > 0 && f.hp < f.max * K.turnAt) {
    const L = loyal(f).filter((m) => !m.temp);
    if (L.length) {
      const m = L.reduce((a, b) => (Math.abs(b.x - f.x) > Math.abs(a.x - f.x) ? b : a));
      m.traitor = true; m.hits = 0; m.charge = null; m.swing = -1; m.atkCd = 0.6; f.turnArmed = false;
      f.fx.text(m.x, m.y - 80, "倒戈", "#ff6b6b", true); f.fx.burst(m.x, m.y - 30, "#ff6b6b", 16, 220);
    }
  }
  const mul = f.kingT > 0 ? (f.char.king ? K.ultMul : f.copyKingMul || 1) : 1;
  for (const m of f.minions) {
    m.t += dt; m.flashT -= dt; m.spawn -= dt; m.inv -= dt; m._safeTip = (m._safeTip || 0) - dt; m.belt = f.belt; m.world = f.world;
    if (m.ko) { m.dieT += dt; continue; }
    if (m.temp && (m.temp -= dt) <= 0) { m.die(); continue; }
    if (f.ko) { m.die(); continue; }
    m.atkCd -= dt;
    const foes = m.traitor ? [f] : targets.filter((T) => T && !T.ko && T !== m && !(T.minion && T.owner === f && !T.traitor) && T.st !== "burrow" && !(T.constT > 0));
    let T = null, bd = 1e9;
    for (const e of foes) { const d = Math.abs(e.x - m.x) + Math.abs((e.z || 0) - m.z) * 0.8; if (d < bd) { bd = d; T = e; } }
    const far = !m.traitor && Math.abs(f.x - m.x) > K.leash;
    let gx = m.x, gz = m.z, sp = K.spd;
    if (m.charge) { // 号令：冲过去，路上撞到的对手各挨一下
      const c = m.charge; c.t += dt; sp = K.cmdSpd; gx = c.x; gz = c.z;
      for (const e of foes) {
        if (c.hit.has(e) || e.minion && e.owner === f) continue;
        const b = e.hurtbox();
        if (b.x1 > m.x - 22 && b.x0 < m.x + 22 && b.y1 > m.y - 70 && b.y0 < m.y + 10 && (!m.belt || Math.abs((e.z || 0) - m.z) < 40)) {
          c.hit.add(e); landHit(f, m, e, Math.round(f.atkV * K.cmdDmg * mul), true);
        }
      }
      if (Math.abs(c.x - m.x) < 10 && (!m.belt || Math.abs(c.z - m.z) < 10) || c.t > 0.85) { m.charge = null; m.atkCd = Math.min(m.atkCd, 0.25); }
    } else if (T && !far && (m.traitor || bd < 700)) {
      const dx = T.x - m.x, dz = (T.z || 0) - m.z;
      m.face = Math.sign(dx) || m.face;
      const inReach = Math.abs(dx) < K.reach && (!m.belt || Math.abs(dz) < 26) && Math.abs(T.y - (m.belt ? (T.z || 0) - m.z : 0) - m.y) < 90;
      if (m.swing >= 0) { // 出手中
        m.swing += dt;
        if (m.swing >= K.wind && !m.swung) {
          m.swung = true;
          const b = T.hurtbox();
          if (Math.abs((b.x0 + b.x1) / 2 - m.x) < K.reach + 14 && (!m.belt || Math.abs(dz) < 34)) {
            const dmg = Math.round(f.atkV * K.dmg * (m.traitor ? 1 : mul));
            if (m.traitor) { if (!f.ko) f.receive({ dmg, kb: 60, up: 0, dir: m.face, heavy: false, cc: false }); }
            else landHit(f, m, T, dmg, false);
          }
        }
        if (m.swing >= K.wind + 0.18) { m.swing = -1; m.atkCd = K.atkCd * rand(0.9, 1.15); }
      } else if (inReach) { if (m.atkCd <= 0) { m.swing = 0; m.swung = false; } }
      else { gx = T.x - Math.sign(dx || 1) * K.reach * 0.6; gz = T.z || m.z; }
    } else { // 跟着凯里：在他身后排成一排
      const idx = loyal(f).indexOf(m), side = -f.face;
      gx = f.x + side * (46 + idx * 30); gz = f.belt ? clamp((f.z || 0) + (idx - 1) * 22, 0, f.belt.D) : 0;
    }
    if (m.swing < 0 || m.charge) {
      const dx = gx - m.x; m.vx = Math.abs(dx) < 4 ? 0 : Math.sign(dx) * Math.min(sp, Math.abs(dx) / dt);
      m.x = clamp(m.x + m.vx * dt, 20, f.world.width - 20); if (Math.abs(dx) > 4 && !m.charge) m.face = Math.sign(dx);
      if (m.charge) m.face = Math.sign(m.charge.x - m.x) || m.face;
      if (m.belt) { const dz = gz - m.z; m.z = clamp(m.z + clamp(dz, -sp * 0.62 * dt, sp * 0.62 * dt), 0, m.belt.D); }
    } else m.vx = 0;
    /* 分灵是飘着的：高度慢慢跟上要打的人（打不到天上太高的人） */
    const g = groundAt(m, m.z), want = m.charge ? g : T && !far ? Math.min(g, T.y - (m.belt ? (T.z || 0) - m.z : 0)) : Math.min(g, f.y);
    m.y += (Math.max(want, g - 150) - m.y) * Math.min(1, dt * 6); if (m.y > g) m.y = g;
  }
  f.minions = f.minions.filter((m) => !m.ko || m.dieT < 0.5);
}
function landHit(f, m, T, dmg, charge) {
  const dir = Math.sign(T.x - m.x) || m.face;
  f.hit(T, charge ? { dmg, kb: 160, up: 120, dir, heavy: true, cc: true, minion: true, noRec: true }
                  : { dmg, kb: 40, up: 0, dir, heavy: false, cc: false, minion: true, noRec: true });
  if (!T.minion) f.gainEn(kingOf(f).en);
  f.fx.slash(m.x, m.y - 32, dir, f.kingT > 0 ? "#ffe08a" : f.C.glow);
}

// 联机对面 / 回放：手下的位置照快照平滑过去
function netTick(f, dt) {
  const k = Math.min(1, dt * 14);
  for (const m of f.minions) {
    m.t += dt; m.flashT -= dt; m.spawn -= dt; m.belt = f.belt; m.world = f.world;
    if (m.ko) { m.dieT += dt; continue; }
    m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; m.z += (m.tz - m.z) * k;
  }
  f.minions = f.minions.filter((m) => !m.ko || m.dieT < 0.5);
}

// 快照：[id, x, y 相对凯里, z, 朝向, 状态位, 挨了几下]；状态位 1 倒戈 2 冲锋 4 出手中 8 临时
export function snapMinions(f) {
  if (!f.minions || !f.minions.length) return f.char.king ? [Math.round(f.heart || 0), +(f.cmdCd || 0).toFixed(1), +(f.kingT || 0).toFixed(1), f.turnArmed ? 1 : 0] : null;
  return [Math.round(f.heart || 0), +(f.cmdCd || 0).toFixed(1), +(f.kingT || 0).toFixed(1), f.turnArmed ? 1 : 0,
    f.minions.filter((m) => !m.ko).map((m) => [m.id, Math.round(m.x), Math.round(m.y - f.y), Math.round(m.z || 0), m.face, (m.traitor ? 1 : 0) | (m.charge ? 2 : 0) | (m.swing >= 0 ? 4 : 0) | (m.temp ? 8 : 0), m.hits])];
}
export function loadMinions(f, s, y) {
  if (!s) { if (f.minions && f.minions.length) for (const m of f.minions) if (!m.ko) m.die(); f.kingT = 0; return; }
  const [heart = 0, cmdCd = 0, kingT = 0, armed = 1, list = []] = s;
  f.heart = heart; f.cmdCd = cmdCd; f.kingT = kingT; f.turnArmed = !!armed;
  const seen = new Set();
  for (const [id, x, dy, z, face, flags, hits] of list) {
    seen.add(id);
    let m = f.minions.find((q) => q.id === id && !q.ko);
    if (!m) { m = new Minion(f, id, x, z); m.y = y + dy; m.spawn = 0.35; f.minions.push(m); f.fx.burst(x, y + dy - 30, f.C.glow, 10, 160); }
    m.tx = x; m.ty = y + dy; m.tz = z; m.face = face; m.traitor = !!(flags & 1); m.charge = flags & 2 ? {} : null; m.temp = flags & 8 ? 1 : 0;
    if ((flags & 4) && m.swing < 0) { m.swing = 0; m.swung = true; } else if (!(flags & 4)) m.swing = -1;
    if (hits > m.hits) m.flashT = 0.12; m.hits = hits;
    if (Math.abs(m.x - x) > 200) { m.x = x; m.y = y + dy; m.z = z; }
  }
  for (const m of f.minions) if (!m.ko && !seen.has(m.id)) m.die();
}

// ---------- 画 ----------
// 分灵：半透明的小精灵（尖耳朵、短刃），倒戈的变红，称王时戴小金冠
export function drawMinions(ctx, f) {
  if (!f.minions || !f.minions.length) return;
  const K = kingOf(f);
  for (const m of f.minions) {
    const a = m.ko ? Math.max(0, 1 - m.dieT / 0.5) : Math.min(1, 1 - Math.max(0, m.spawn) / 0.35);
    if (a <= 0) continue;
    const king = !m.traitor && f.kingT > 0, col = m.traitor ? "#ff8a8a" : f.C.glow, dark = m.traitor ? "#7a2a34" : f.C.cloakDark;
    const bob = Math.sin(f.anim * 4 + m.bob) * 2.5, x = m.x, y = m.y - (m.ko ? m.dieT * 40 : 0) - 6 + bob, s = m.face || 1;
    ctx.save(); ctx.globalAlpha = a * (m.ko ? 0.6 : 0.88);
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(x, groundAt(m, m.z), 13, 3.5, 0, 0, 7); ctx.fill();
    ctx.translate(x, y); ctx.scale(s, 1);
    ctx.shadowColor = king ? "#ffe08a" : col; ctx.shadowBlur = king ? 16 : 9;
    /* 身子：一团往下变淡的长袍（飘着，没有脚） */
    const g = ctx.createLinearGradient(0, -46, 0, 2); g.addColorStop(0, dark); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-9, -40); ctx.quadraticCurveTo(-14, -12, -7 + Math.sin(f.anim * 6 + m.bob) * 3, 2); ctx.lineTo(8, 2); ctx.quadraticCurveTo(12, -14, 9, -40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.globalAlpha = a * 0.35; ctx.fillRect(-6, -40, 12, 22); ctx.globalAlpha = a * (m.ko ? 0.6 : 0.88);
    /* 头 + 尖耳朵 */
    ctx.fillStyle = m.flashT > 0 ? "#ffffff" : m.traitor ? "#f3c2c2" : "#e8f4f0";
    ctx.beginPath(); ctx.arc(1, -48, 8, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-5, -50); ctx.lineTo(-15, -56); ctx.lineTo(-6, -45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = m.traitor ? "#3a0a10" : "#1b2830"; ctx.fillRect(4, -50, 2.5, 2.5);
    if (king) { ctx.fillStyle = "#ffd76a"; ctx.beginPath(); ctx.moveTo(-6, -55); ctx.lineTo(-6, -61); ctx.lineTo(-3, -58); ctx.lineTo(1, -63); ctx.lineTo(4, -58); ctx.lineTo(7, -61); ctx.lineTo(7, -55); ctx.closePath(); ctx.fill(); }
    /* 手里的短刃：出手时往前劈，冲锋时往前指 */
    const sw = m.swing >= 0 ? Math.min(1, m.swing / Math.max(0.05, K.wind)) : 0;
    const ang = m.charge ? -0.1 : m.swing >= 0 ? (m.swung ? 0.9 : -1.6 + 2.5 * sw) : 0.7 + Math.sin(f.anim * 3 + m.bob) * 0.1;
    ctx.save(); ctx.translate(5, -32); ctx.rotate(ang);
    ctx.strokeStyle = m.traitor ? "#ffb0b0" : f.C.blade || "#dfe8f0"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, 0); ctx.stroke();
    ctx.restore();
    if (m.charge) { ctx.globalAlpha = a * 0.4; ctx.strokeStyle = col; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-12 - i * 7, -40 + i * 10); ctx.lineTo(-26 - i * 9, -40 + i * 10); ctx.stroke(); } }
    ctx.restore();
    if (!m.ko && !m.safe() && m.hits > 0) { ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(x - 11, y - 70, 22, 4); ctx.fillStyle = m.traitor ? "#ff6b6b" : "#cfe9ff"; ctx.fillRect(x - 10, y - 69, 20 * (1 - m.hits / K.hits), 2); ctx.restore(); }
  }
}
