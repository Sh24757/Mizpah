// 皮肤：每个角色自己选一种画法（存在这台设备 localStorage 的 msj_skin_角色id）。
// art = 立绘纸片人（有立绘的角色才有）；pixel = 像素小人；smooth = 平滑矢量小人；classic = 最早的经典版（旧版动作）。
// 有立绘的角色默认立绘；没有的默认照以前的「画风 / 动作」设置。
import { OPTIMIZED_LOOKS } from "./costumes.js?v=1797218397";
import { ART, ANIM } from "./art.js?v=1797218397";
import { pixelOn, animNew } from "./pixel.js?v=1797218397";

import { ILLUSTRATED_LOOKS } from "./illustrated.js?v=1797218397";

export const SKIN_INFO = {
  forestChild: { name: "森林之子", tag: "藤希专属", desc: () => "白花别在发间，枝叶随风舒展。乘风时，脚下的花环随云升起。" },
  sourceKing: { name: "源王", tag: "岩心专属", desc: () => "浮石环绕金冠，熔金沿着岩甲流动。发动恒定时，岩石合拢成晶壳。" },
  king: { name: "王", tag: "西蒙专属", desc: () => "金冠、太阳纹王袍与黄金长弓。蓄力时王徽亮起，松手射出重箭。" },
  tideIllustrated: { name: "引潮者", tag: "平涂手绘", desc: () => "沿用概念图的低马尾、浪边披风和玉头短杖。" },
  illustrated: { name: "手绘版", tag: "专属造型", desc: (c) => `${c.name}的平涂手绘皮肤，${ILLUSTRATED_LOOKS[c.id]}。` },
  optimized: { name: "优化版", tag: "专属造型", desc: (c) => `${c.name}的专属优化版：${OPTIMIZED_LOOKS[c.id]}。衣服、头饰随身体动作，保留现有出招节奏。` },
  anim: { name: "逐帧动画", tag: "站长专用", desc: (c) => c.id === "selians" ? `一帧一帧画好的塞连斯（站长用 GPT 画的序列图）：站姿、跑、跳、二段跳空翻、落地、闪避、三连斩、回旋重击、空中攻击、下砸、下砸落地、大招、受伤、被击飞、眩晕、倒地、后退、蓄力都是手绘帧。` : `一帧一帧画好的${c.name}（站长用 GPT 画的序列图）：站姿、跑、后退、跳、空翻、闪避、三连斩、跳劈、冲刺斩、空中攻击、空中蓄力和剑气、下砸、破魔斩、大招破魔、受伤、被击飞、眩晕、倒地都是手绘帧；还没画的动作暂时用代码画的小人。` },
  pixel: { name: "像素", tag: "复古", desc: (c) => `像素版的${c.name}：一格一格的复古像素小人，动作和逐帧动画一样（站姿、跑、空翻、各种出招）。` },
  smooth: { name: "平滑", tag: "矢量", desc: (c) => `代码画的${c.name}：线条平滑的矢量小人。` },
  classic: { name: "经典", tag: "初版", desc: (c) => `网站刚做出来时${c.name}的样子：简单的小人加旧版动作，怀旧用。` }
};

let canUseFrameSkin = false;
export function updateSkinAccess(user) {
  canUseFrameSkin = user?.isAdmin === true;
}

export function skinsFor(c) {
  if (c?.tide) return ["tideIllustrated", "optimized", "pixel", "smooth", "classic"];
  const choices = [];
  if (c?.id === "tengxi") choices.push("forestChild");
  if (c?.id === "yanxin") choices.push("sourceKing");
  if (c?.id === "ximeng") choices.push("king");
  if (c && canUseFrameSkin && ANIM[c.id]) choices.push("anim");
  if (c && ART[c.id + "3d"]) choices.push("art3d");
  if (c && ART[c.id]) choices.push("art");
  if (c && ILLUSTRATED_LOOKS[c.id]) choices.push("illustrated");
  if (c && OPTIMIZED_LOOKS[c.id]) choices.push("optimized");
  return choices.concat("pixel", "smooth", "classic");
}

export function skinOf(c) {
  if (!c) return "pixel";
  const choices = skinsFor(c);
  if (choices.includes(c._skin)) return c._skin; // 皮肤预览
  let v = null; try { v = localStorage.getItem("msj_skin_" + c.id); } catch (_) {}
  if (choices.includes(v)) return v;
  if (c.tide) return "tideIllustrated";
  if (choices.includes("anim")) return "anim";
  if (choices.includes("art3d")) return "art3d";
  if (choices.includes("art")) return "art";
  return !animNew() ? "classic" : pixelOn() ? "pixel" : "smooth";
}

export function setSkin(c, k) {
  if (!c || !skinsFor(c).includes(k)) return;
  try { localStorage.setItem("msj_skin_" + c.id, k); } catch (_) {}
}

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

