// 简单音效：用浏览器自己合成，不需要声音文件。暂停菜单里可以关。
let ctx = null, on = (() => { try { return localStorage.getItem("msj_sfx") !== "off"; } catch (_) { return true; } })();
const last = {};

function ac() {
  if (!on) return null;
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}
// 手机要先碰一下屏幕才能出声
addEventListener("pointerdown", () => { if (on) ac(); }, { passive: true });

function noise(dur, freq, q, vol, type = "bandpass") {
  const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(a.destination); src.start();
}
function tone(f0, f1, dur, vol, type = "triangle") {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, a.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
const throttle = (k, ms) => { const now = performance.now(); if (last[k] && now - last[k] < ms) return true; last[k] = now; return false; };

export const sfx = {
  get on() { return on; },
  set(v) { on = v; try { localStorage.setItem("msj_sfx", v ? "on" : "off"); } catch (_) {} },
  swing(heavy) { if (throttle("sw", 60)) return; noise(heavy ? 0.22 : 0.12, heavy ? 900 : 1800, 0.8, heavy ? 0.25 : 0.16, "bandpass"); },
  hit(heavy) { if (throttle("hit", 40)) return; noise(0.08, heavy ? 500 : 1100, 1.2, heavy ? 0.5 : 0.35, "lowpass"); tone(heavy ? 180 : 320, 60, heavy ? 0.16 : 0.09, heavy ? 0.35 : 0.22, "square"); },
  dash() { if (throttle("dash", 80)) return; noise(0.18, 2400, 0.6, 0.12, "highpass"); },
  heal() { if (throttle("heal", 150)) return; tone(660, 990, 0.12, 0.06, "sine"); },
  skill() { tone(220, 880, 0.35, 0.18, "sawtooth"); noise(0.3, 1500, 0.5, 0.2); },
  hurt() { if (throttle("hurt", 80)) return; tone(220, 90, 0.14, 0.25, "square"); }
};

// 暂停菜单里的开关
export function sfxToggle(h) {
  const b = h("button", { class: "btn small ghost" });
  const draw = () => (b.textContent = sfx.on ? "音效：开" : "音效：关");
  b.addEventListener("click", () => { sfx.set(!sfx.on); draw(); });
  draw();
  return b;
}

