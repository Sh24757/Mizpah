/* 角色卡片：首页点角色、看别人名片点角色时弹出来的那张。
   单独一个小文件，跟着首屏一起下，点下去马上就有。别在这里 import charselect.js / fighter.js：那会把整个打斗核心（1 MB 多）带进首屏。 */
import { h } from "./util.js?v=1798667187";
import { CLASS_OF, CLASS_INFO } from "./characters.js?v=1798667187";
import { masteryRow } from "./progress.js?v=1798667187";
import { heroNews } from "./news.js?v=1798667187";

/* 首页的图都在 art/home/：角色（<角色id>.webp，默认的经典造型，不放皮肤）和封面（c-xxx.webp）都是游戏里的真实画面，加角色、小游戏时要补图。换了图就把 v 加一，不然老访客还看旧的 */
export const homeArt = (n) => `art/home/${n}.webp?v=10`;
export const classRow = (c) => (CLASS_OF[c.id] ? h("div", { class: "cs-class" }, h("b", { text: CLASS_OF[c.id] }), h("span", { text: CLASS_INFO[CLASS_OF[c.id]] })) : "");

/* 立绘、名字、定位、最近改过什么、招式名、熟练度。lv：这个玩家的熟练度；mine：看的是自己（没打过就不写「还没用过」）；inLore：从百科里点开的，不再放「百科」 */
export function openHeroCard(c, lv, mine, inLore) {
  const back = h("div", { class: "modal-back" });
  const close = () => back.remove();
  back.append(h("div", { class: "modal hero-card" },
    h("div", { class: "hero-card-top" }, h("img", { class: "cs-face big", src: homeArt(c.id), alt: "" }), h("div", {},
      h("div", { class: "char-title", text: (c.era ? c.era + " · " : "") + (c.title || "") }), h("h3", { text: c.name }), classRow(c))),
    lv ? masteryRow(c, lv) : mine ? "" : h("p", { class: "muted", text: "还没用这个角色打过。" }),
    heroNews(c.id),
    h("div", { class: "skill" }, h("b", { text: "简介" }), h("span", { text: c.desc || "" })),
    h("div", { class: "skill" }, h("b", { text: "大招 · " + c.skill.name }), h("span", { text: c.skill.desc })),
    c.passive ? h("div", { class: "skill" }, h("b", { text: "被动 · " + c.passive.name }), h("span", { text: c.passive.desc })) : "",
    c.styleDesc ? h("div", { class: "skill" }, h("b", { text: "玩法" }), h("span", { text: c.styleDesc })) : "",
    h("div", { class: "row" }, h("button", { class: "btn small", onclick: close }, "关闭"), inLore ? "" : h("a", { class: "btn small ghost", href: "#lore-" + c.id, onclick: close }, "百科"))));
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  document.body.append(back);
}
