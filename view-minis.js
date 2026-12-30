// 小游戏大厅。以后加新小游戏：新建一个 mini-名字.js 文件（导出 meta 和 create），再加到下面的 GAMES 里。
import { h } from "./util.js?v=1798648551";
import * as topdown from "./mini-topdown.js?v=1798648551";
import * as snake from "./mini-snake.js?v=1798648551";
import * as memory from "./mini-memory.js?v=1798648551";
import * as glass from "./mini-glass.js?v=1798648551";
import * as glide from "./mini-glide.js?v=1798648551";
import { miniDone } from "./quests.js?v=1798648551";

const GAMES = [glide, topdown, snake, memory, glass];

const bestKey = (api, id) => `msj_best_${id}_${(api.user && api.user.uid) || "guest"}`;
const getBest = (api, id) => { try { return Number(localStorage.getItem(bestKey(api, id))) || 0; } catch (_) { return 0; } };
const setBest = (api, id, v) => { try { localStorage.setItem(bestKey(api, id), String(v)); } catch (_) {} };

export function viewMinis({ api, $view, setCleanup }, gameId) {
  const g = GAMES.find((x) => x.meta.id === gameId);
  if (!g) {
    $view.append(
      h("div", { class: "page-head" }, h("h2", { text: "小游戏" })),
      h("div", { class: "mini-list" }, GAMES.map(({ meta }) =>
        h("a", { class: "mini-card", href: "#mini-" + meta.id },
          h("span", { class: "mini-icon", text: meta.icon }),
          h("span", { class: "mini-main" },
            h("b", { text: meta.name }),
            h("span", { class: "muted", text: meta.brief || meta.desc }),
            getBest(api, meta.id) ? h("span", { class: "mini-best", text: `最高 ${getBest(api, meta.id)} 分` }) : null)))),
      h("p", { class: "muted", style: "margin-top:16px", text: "更多小游戏陆续加入。" }));
    return;
  }
  const root = h("div");
  $view.append(h("a", { class: "back", href: "#mini" }, "← 所有小游戏"),
    h("div", { class: "page-head" }, h("h2", { text: g.meta.name }), h("span", { class: "muted", text: g.meta.desc })), root);
  const inst = g.create(root, { api, getBest: () => getBest(api, g.meta.id), /* 用到时再读：刚打开网页时还不知道是谁登录 */ onScore: (s) => { if (s > getBest(api, g.meta.id)) setBest(api, g.meta.id, s); miniDone(api, g.meta.id, s); /* 一局完了：记给任务 */ } });
  setCleanup(() => inst.destroy());
}

