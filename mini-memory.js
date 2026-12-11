// 小游戏《星之书》：翻开书页，把相同的符号配成一对。步数越少越好。
import { h } from "./util.js?v=1796959496";

export const meta = { id: "memory", name: "星之书", desc: "月恩把自己写进了书里。翻开书页，把七情灵与源的符号两两配对，用最少的步数读完整本书。", icon: "✦" };

const SYMBOLS = [
  { s: "喜", c: "#ffd36b" }, { s: "怒", c: "#ff7a6b" }, { s: "忧", c: "#8fa3c9" }, { s: "思", c: "#c8b4ff" },
  { s: "哀", c: "#9fd1ff" }, { s: "恐", c: "#d68fff" }, { s: "惊", c: "#fff3b0" }, { s: "源", c: "#9ff0b0" }
];

export function create(root, { onScore }) {
  const grid = h("div", { class: "mem-grid" });
  const info = h("div", { class: "mem-info" });
  const box = h("div", { class: "mem" }, info, grid, h("div", { class: "row" }, h("button", { class: "btn", onclick: () => start() }, "重新开始")));
  root.append(box);
  let first = null, lock = false, moves = 0, found = 0, t0 = 0, timer = 0;

  function start() {
    const deck = [...SYMBOLS, ...SYMBOLS].map((x, i) => ({ ...x, id: i })).sort(() => Math.random() - 0.5);
    first = null; lock = false; moves = 0; found = 0; t0 = 0; clearInterval(timer);
    grid.replaceChildren(...deck.map((card) => {
      const el = h("button", { class: "mem-card", "aria-label": "书页" },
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
    el.classList.add("open");
    if (!first) { first = { el, card }; return; }
    moves++;
    if (first.card.s === card.s) {
      first.el.classList.add("done"); el.classList.add("done"); first = null; found++;
      if (found === 8) {
        clearInterval(timer);
        const secs = Math.floor((Date.now() - t0) / 1000), score = Math.max(10, 1000 - moves * 20 - secs * 3);
        onScore && onScore(score);
        info.textContent = `读完了！${moves} 步，${secs} 秒，得分 ${score}`;
        return;
      }
    } else {
      lock = true; const a = first.el; first = null;
      setTimeout(() => { a.classList.remove("open"); el.classList.remove("open"); lock = false; }, 750);
    }
    tick();
  }
  start();
  return { destroy() { clearInterval(timer); } };
}

