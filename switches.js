/* 全站的开关：改这里就行，不用到处找。
   STORY_OPEN：剧情模式对玩家开不开放。false = 只有站长能看；true = 所有人都能看（导航、首页、忧灵说的话都会跟着变）。
   FRAME_SKINS_OPEN：手绘版、优化版、专属皮肤（西蒙的「王」、岩心的「源王」、藤希的「森林之子」）、潮琳的「引潮者」对玩家开不开放（站长 2026-12-30：帧数皮肤还不成熟，先收起来）。
     false = 只有站长看得到、能穿；玩家的皮肤页、商店、曙光窗口、忧灵都不再提。买过的还记在存档里，改回 true 就接着能穿。是哪几款写在 skins.js 的 SHELF。 */
export const STORY_OPEN = false;
export const FRAME_SKINS_OPEN = false;
