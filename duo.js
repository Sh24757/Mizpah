// 忍斗 2 对 2（人机版，2026-12-15）：两边各两个人，人机队友和对面两个人机怎么挑目标、怎么配合。
// arena.js 每帧调 duoFoes 排好每个人的“目标列表”（自己现在盯着的人排第一个：忍斗里朝向、替身术都看第一个），
// 人机用 DuoBrain.think 代替 Bot.think：先挑目标，再决定是正常打、先躲另一个人的招，还是绕到目标身后。
// 以后做“护队友”类技能（高尔德）：队友列表在 arena 里叫 sideOf(f)，护盾 / 挡招可以直接拿 mates 用。

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gap = (a, b) => Math.abs(a.x - b.x) + Math.abs((a.z || 0) - (b.z || 0)) * 1.4; // 忍斗里的“远近”：前后差算得重一点（要先对齐）

/* 每个人的目标列表：盯着的人 → 另一个对手 → 对手们的忠心手下 → 自己倒戈的手下（凯里）。倒下的人排到最后 */
export function duoFoes(self, foes, focus) {
  const alive = foes.filter((f) => !f.ko).sort((a, b) => (a === focus ? -1 : b === focus ? 1 : gap(self, a) - gap(self, b)));
  const out = alive.concat(foes.filter((f) => f.ko));
  for (const e of foes) for (const m of e.minions || []) if (!m.ko && !m.traitor) out.push(m);
  for (const m of self.minions || []) if (!m.ko && m.traitor) out.push(m);
  return out;
}

/* 玩家自己：盯着离得最近的对手（自动转向、自动瞄准都看它） */
export function nearestFoe(self, foes) {
  let best = null, bd = 1e9;
  for (const e of foes) { if (e.ko) continue; const d = gap(self, e); if (d < bd) { bd = d; best = e; } }
  return best;
}

/* 这个对手是不是正在打（或马上要打）这个人 */
function pressing(e, m) {
  if (e.ko || m.ko) return false;
  if (e._duoT === m) return true;
  return Math.abs(e.x - m.x) < 150 && Math.abs((e.z || 0) - (m.z || 0)) < 40 && (e.st === "attack" || e.st === "skill" || e.st === "chase");
}

export class DuoBrain {
  constructor(f, bot) { this.f = f; this.bot = bot; this.reset(); }
  reset() { this.T = null; this.reT = 0; this.flank = null; this.flankCd = rand(1, 2.5); this.bot.reset(); }

  // 挑目标：近的、血少的优先；队友已经在打的扣分（两边自然分成两组一对一），
  // 队友残血又被人追着打就去帮他（解围），能收人头的先收；已经盯着的人加一点分，不会来回换
  pick(mates, foes) {
    const f = this.f, alive = foes.filter((e) => !e.ko);
    if (!alive.length) return null;
    if (this.T && !this.T.ko && this.reT > 0) return this.T;
    let best = null, bs = 1e9;
    for (const e of alive) {
      let s = gap(f, e) + 160 * (e.hp / e.max);
      for (const m of mates) {
        if (m === f || m.ko) continue;
        if (m._duoT === e && alive.length > 1) s += 230;                     // 分开打
        if (m.hp < m.max * 0.4 && pressing(e, m)) s -= 260;                 // 解围：队友残血被它追着打
      }
      if (e.hp + (e.barrier || 0) <= f.atkV * 3) s -= 120;                  // 收人头
      if (e === this.T) s -= 90;                                            // 别来回换
      if (e.constT > 0 && alive.length > 1) s += 420;                       /* 岩心恒定中打不到：先去打另一个 */
      if (s < bs) { bs = s; best = e; }
    }
    this.reT = rand(0.55, 0.9);
    return best;
  }

  // 另一个对手正在朝我出招（或飞行物快到了）：这一下先当它是对手来想（会闪、会反打），目标不变
  threat(foes, T) {
    const f = this.f;
    for (const e of foes) {
      if (e === T || e.ko) continue;
      const aligned = f.zOk(e, 34) && Math.abs(e.y - f.y) < 90;
      if (aligned && (e.threatening(170, f) || (e.st === "skill" && Math.abs(e.x - f.x) < 200))) return e;
      if ((e.waves || []).some((w) => Math.sign(f.x - w.x) === Math.sign(w.dx || w.dir) && Math.abs(f.x - w.x) < 200 && Math.abs(f.y - 45 - w.y) < 62 && (w.z == null || Math.abs(w.z - (f.z || 0)) < 40))) return e;
    }
    return null;
  }

  // 绕后：两个人打同一个目标、又站在同一边时，离得远的那个换一条前后的线绕到目标另一边，别挤在一起排队
  wantFlank(mates, T) {
    const f = this.f, C = f.char;
    if (this.flankCd > 0 || C.style === "ranged" || C.tide || C.wind || C.burrow || f.busy() || f.st === "attack") return false;
    const side = Math.sign(f.x - T.x) || 1, far = Math.abs(f.x - T.x);
    if (far > 380 || far < 30) return false;
    const goal = T.x - side * 75;
    if (goal < 50 || goal > f.world.width - 50) return false;                // 目标背后贴墙：绕不过去
    return mates.some((m) => m !== f && !m.ko && (m._duoT === T || (!m.bot && pressing(m, T) )) &&
      Math.sign(m.x - T.x) === side && Math.abs(m.x - T.x) <= far + 10 && Math.abs(m.x - T.x) < 170);
  }

  think(dt, mates, foes) {
    const f = this.f, B = this.bot;
    this.reT -= dt; this.flankCd -= dt;
    if (f.ko) { f._duoT = null; this.flank = null; return; }
    const T = this.T = this.pick(mates, foes);
    f._duoT = T;
    if (!T) { f.press("left", false); f.press("right", false); f.input.up = f.input.down = false; return; }
    /* 岩心恒定中打不到、强化普攻打中又会刷新大招：人机别站在它脸前白打，先退开换条线，等恒定结束再上 */
    const rock = foes.find((e) => !e.ko && e.char.stone && (e.constT > 0 || e.empT > 0 || (e.st === "attack" && e.empOn)) && Math.abs(e.x - f.x) < 200 && Math.abs((e.z || 0) - (f.z || 0)) < 56);
    if (rock && !f.char.stone && !f.busy() && f.st !== "attack") {
      this.flank = null;
      const away = Math.sign(f.x - rock.x) || (f.x < f.world.width / 2 ? 1 : -1), room = away > 0 ? f.world.width - 40 - f.x : f.x - 40;
      const dir = room > 30 ? away : -away, D = f.belt ? f.belt.D : 0, dz = (f.z || 0) - (rock.z || 0);
      f.press(dir > 0 ? "right" : "left", true); f.press(dir > 0 ? "left" : "right", false);
      const upward = dz < 0 ? (f.z || 0) > 12 : (f.z || 0) > D - 12;
      f.input.up = upward; f.input.down = !upward;
      return;
    }
    const danger = this.threat(foes, T);
    if (danger) { this.flank = null; B.think(dt, f, danger); return; }
    if (!this.flank && this.wantFlank(mates, T)) {
      const side = Math.sign(f.x - T.x) || 1, D = f.belt ? f.belt.D : 0;
      this.flank = { side, t: 2.2, lane: clamp((T.z || 0) + ((T.z || 0) > D / 2 ? -60 : 60), 0, D) };
      this.flankCd = rand(3, 4.5);
    }
    if (this.flank) {
      const F = this.flank; F.t -= dt;
      const past = Math.sign(f.x - T.x) === -F.side && Math.abs(f.x - T.x) > 35;
      if (past || F.t <= 0 || T.ko || f.busy() || f.st === "hurt" || f.st === "stun") { this.flank = null; B.cd = 0; }
      else {
        const dir = -F.side; // 往目标另一边走
        f.press(dir > 0 ? "right" : "left", true); f.press(dir > 0 ? "left" : "right", false);
        const near = Math.abs(f.x - T.x) < 110, wantZ = near ? F.lane : (T.z || 0), dz = wantZ - (f.z || 0); // 走近目标时换到旁边那条线，穿过去
        f.input.up = dz < -10; f.input.down = dz > 10;
        return;
      }
    }
    B.think(dt, f, T);
  }
}
