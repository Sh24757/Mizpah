// 皮肤：每个角色自己选一种画法（存在这台设备 localStorage 的 msj_skin_角色id）。
// art = 立绘纸片人（有立绘的角色才有）；pixel = 像素小人；smooth = 平滑矢量小人；classic = 最早的经典版（旧版动作）。
// 有立绘的角色默认立绘；没有的默认照以前的「画风 / 动作」设置。
import { OPTIMIZED_LOOKS } from "./costumes.js?v=20261211-chaolin";
import { ART, ANIM } from "./art.js?v=1796990870";
import { pixelOn, animNew } from "./pixel.js?v=1796990870";

export const SKIN_INFO = {
  tideIllustrated: { name: "引潮者", tag: "平涂手绘", desc: () => "沿用概念图的低马尾、浪边披风和玉头短杖。" },
  optimized: { name: "优化版", tag: "专属造型", desc: (c) => `${c.name}的专属优化版：${OPTIMIZED_LOOKS[c.id]}。衣服、头饰随身体动作，保留现有出招节奏。` },
  anim: { name: "逐帧动画", tag: "手绘帧", desc: (c) => c.id === "selians" ? `一帧一帧画好的塞连斯（站长用 GPT 画的序列图）：站姿、跑、跳、二段跳空翻、落地、闪避、三连斩、回旋重击、空中攻击、下砸、下砸落地、大招、受伤、被击飞、眩晕、倒地、后退、蓄力都是手绘帧。` : `一帧一帧画好的${c.name}（站长用 GPT 画的序列图）：站姿、跑、后退、跳、空翻、闪避、三连斩、跳劈、冲刺斩、空中攻击、空中蓄力和剑气、下砸、破魔斩、大招破魔、受伤、被击飞、眩晕、倒地都是手绘帧；还没画的动作暂时用代码画的小人。` },
  pixel: { name: "像素", tag: "复古", desc: (c) => `像素版的${c.name}：一格一格的复古像素小人，动作和逐帧动画一样（站姿、跑、空翻、各种出招）。` },
  smooth: { name: "平滑", tag: "矢量", desc: (c) => `代码画的${c.name}：线条平滑的矢量小人。` },
  classic: { name: "经典", tag: "初版", desc: (c) => `网站刚做出来时${c.name}的样子：简单的小人加旧版动作，怀旧用。` }
};

export function skinsFor(c) { if (c?.tide) return ["tideIllustrated", "optimized", "pixel", "smooth", "classic"]; return (c && ANIM[c.id] ? ["anim"] : []).concat(c && ART[c.id + "3d"] ? ["art3d"] : []).concat(c && ART[c.id] ? ["art"] : [], (c && OPTIMIZED_LOOKS[c.id] ? ["optimized"] : []).concat(["pixel", "smooth", "classic"])); }

export function skinOf(c) {
  if (!c) return "pixel";
  if (c._skin) return c._skin; // 选皮肤界面里的预览：临时指定
  let v = null; try { v = localStorage.getItem("msj_skin_" + c.id); } catch (_) {}
  if (v && skinsFor(c).includes(v)) return v;
  if (c.tide) return "tideIllustrated";
  if (ANIM[c.id]) return "anim"; // 有逐帧动画的默认用它
  if (ART[c.id + "3d"]) return "art3d"; // 有斜侧面立绘的默认用它
  if (ART[c.id]) return "art";
  return !animNew() ? "classic" : pixelOn() ? "pixel" : "smooth";
}
export function setSkin(c, k) { try { localStorage.setItem("msj_skin_" + c.id, k); } catch (_) {} }

// 暂停菜单里：点一下换下一个皮肤
export function skinToggle(h, getChar) {
  const label = () => { const c = getChar(); return `皮肤：${SKIN_INFO[skinOf(c)].name}`; };
  const b = h("button", { class: "btn", onclick: () => { const c = getChar(); const L = skinsFor(c), i = L.indexOf(skinOf(c)); setSkin(c, L[(i + 1) % L.length]); b.textContent = label(); } }, label());
  return b;
}

// 站长专用：动作速度按钮（暂停菜单里点一下换一档：1× → ½ → ¼ → ⅒）
const SPEEDS = [[1, "1×"], [0.5, "½"], [0.25, "¼"], [0.1, "⅒"]];
export function speedToggle(h, get, set) {
  const b = h("button", { class: "btn" });
  const lab = () => { b.textContent = "动作速度 " + (SPEEDS.find(([k]) => k === get()) || SPEEDS[0])[1]; };
  b.onclick = () => { const i = SPEEDS.findIndex(([k]) => k === get()); set(SPEEDS[(i + 1) % SPEEDS.length][0]); lab(); };
  lab(); return b;
}

