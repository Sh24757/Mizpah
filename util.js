// 小工具：建元素、提示条、时间格式
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

let toastT;
export function toast(msg, ms = 2600) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), ms);
}

export const fmtTime = (ms) => {
  const d = new Date(ms), now = new Date();
  const hm = d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === now.toDateString() ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
};

/* 横着滑的一排：右边还有就在右边露一截渐隐和一个小箭头，滑到头自己收起来；左边也一样。电脑上没有触屏，点箭头滑一屏 */
export function hscroll(row, label = "") {
  const go = (d) => row.scrollBy({ left: d * row.clientWidth * 0.8, behavior: "smooth" });
  const btn = (d) => h("button", { class: "hs-go " + (d < 0 ? "l" : "r"), type: "button", "aria-label": (d < 0 ? "往左看" : "往右看") + label, tabindex: "-1", onclick: () => go(d) }, d < 0 ? "‹" : "›");
  const box = h("div", { class: "hs" }, row, btn(-1), btn(1));
  const see = () => { const left = row.scrollWidth - row.clientWidth - row.scrollLeft; box.classList.toggle("more-r", left > 6); box.classList.toggle("more-l", row.scrollLeft > 6); };
  row.addEventListener("scroll", see, { passive: true }); new ResizeObserver(see).observe(row); new MutationObserver(see).observe(row, { childList: true });
  return box;
}

// 弹窗：返回关闭函数
export function modal(...content) {
  const back = h("div", { class: "modal-back" }, h("div", { class: "modal" }, ...content));
  back.addEventListener("click", (e) => { if (e.target === back) back.remove(); });
  document.body.append(back);
  return () => back.remove();
}

