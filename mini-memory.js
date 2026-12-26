// 小游戏《星之书》：翻开书页，把相同的符号配成一对。步数越少越好。
import { h } from "./util.js?v=1798263341";
import { sfx } from "./sfx.js?v=1798263341";
import { miniBack, bestNote } from "./mini-shell.js?v=1798263341";

export const meta = { id: "memory", name: "星之书", desc: "月恩把自己写进了书里。翻开书页，把七情灵与源的符号两两配对，用最少的步数读完整本书。", icon: "✦" };

const SYMBOLS = [
  { s: "喜", c: "#ffd36b" }, { s: "怒", c: "#ff7a6b" }, { s: "忧", c: "#8fa3c9" }, { s: "思", c: "#c8b4ff" },
  { s: "哀", c: "#9fd1ff" }, { s: "恐", c: "#d68fff" }, { s: "惊", c: "#fff3b0" }, { s: "源", c: "#9ff0b0" }
];

export function create(root, { onScore, getBest = () => 0 }) {
  const grid = h("div", { class: "mem-grid" });
  const info = h("div", { class: "mem-info" });
  const box = h("div", { class: "mem" }, miniBack(), info, grid, h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: () => start() }, "重新开始")));
  root.append(box);
  let first = null, lock = false, moves = 0, found = 0, t0 = 0, timer = 0, back = 0;

  function start() {
    const deck = [...SYMBOLS, ...SYMBOLS];
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } /* 每张落在每一格的机会都一样 */
    first = null; lock = false; moves = 0; found = 0; t0 = 0; clearInterval(timer); clearTimeout(back); box.classList.remove("won");
    grid.replaceChildren(...deck.map((card) => {
      const el = h("button", { class: "mem-card", type: "button", "aria-label": "书页", "data-sfx": "none" },
        h("span", { class: "back", text: "✦" }), h("span", { class: "front", text: card.s, style: `color:${card.c}` }));
      el.addEventListener("click", () => flip(el, card));
      return el;
    }));
    tick();
  }
  function tick() {
    const s = t0 ? Math.floor((Date.now() - t0) / 1000) : 0;
    info.textContent = `步数 ${moves} · 用时 ${s} 秒 · 已配对 ${found}/8`;
  }
  function flip(el, card) {
    if (lock || el.classList.contains("open")) return;
    if (!t0) { t0 = Date.now(); timer = setInterval(tick, 1000); }
    el.classList.add("open"); sfx.page();
    if (!first) { first = { el, card }; return; }
    moves++;
    if (first.card.s === card.s) {
      first.el.classList.add("done"); el.classList.add("done"); first = null; found++; found < 8 ? sfx.coin() : sfx.win();
      if (found === 8) {
        clearInterval(timer);
        const secs = Math.floor((Date.now() - t0) / 1000), score = Math.max(10, 1000 - moves * 20 - secs * 3), note = bestNote(score, getBest());
        onScore && onScore(score);
        info.textContent = `读完了！${moves} 步，${secs} 秒，得分 ${score}${note}`;
        box.classList.add("won");
        return;
      }
    } else {
      lock = true; const a = first.el; first = null;
      back = setTimeout(() => { a.classList.remove("open"); el.classList.remove("open"); lock = false; }, 750);
    }
    tick();
  }
  start();
  return { destroy() { clearInterval(timer); clearTimeout(back); } };
}

