/* 剧情信件：剧情里的人写的信，放在站内邮箱里，一封一行，点开看全文。
   加一封：在 STORY_MAIL 最上面加一项，id 不能重复。
     chapter / act = 看完哪一章的第几幕才收到（和剧情进度 localStorage msj_story 对应；站长全部能看）
     from 谁写的，to 写给谁，when 信上的年代，body 一段一句，sign 落款，after 信后面的旁白（可以不写）
   看过哪些存在这台设备（localStorage msj_storymail_<账号>）。 */
import { h, modal } from "./util.js?v=1797944914";

export const STORY_MAIL = [
  { id: "xigong-ximeng", chapter: "ximeng", act: 2, title: "天亮以后再拆", from: "西工", to: "西蒙", when: "第二时代 · 起义前夜",
    body: [
      "西蒙：",
      "我从工棚回来，你睡着了。鞋摆在床边，鞋底的泥还是湿的。",
      "我没叫你。你听见了多少，就是多少吧。",
      "老工头说，你问过他，封顶了我是不是就能回来了。他没答上来。我想了一晚上，也没答上来。",
      "神殿修了快二十年。你长这么高，我没看见几回。都是过些日子回家一趟，发现门框又矮了一点。",
      "老井在工地上干了十八年。今天他没了，监工说，剩下的活分一分。我不想哪天也有人这么跟你说我。",
      "所以明天我得去。不是去打架，是去说几句话。太子替我们说过一回，不能老等着别人来说。",
      "你那把竹弓，我看见了。弓背削得一边厚一边薄，箭才老往左偏。薄的那边别再削了，削厚的那边。",
      "我以前说你射木桩是不干正事。这话不算数。",
      "那件衣服你好好穿着。丑是丑，暖和。",
      "饭在锅里，是家里的饭，不是给马吃的。",
      "要是我回来了，这封信你就当没看见。"
    ],
    sign: "爸",
    after: "信托给了老工头，说好天亮以后，等西蒙来找他时再给。那天天亮，西蒙没能来。" }
];

const key = (api) => "msj_storymail_" + ((api.user && api.user.uid) || "");
const seen = (api) => { try { return new Set(JSON.parse(localStorage.getItem(key(api)) || "[]")); } catch (_) { return new Set(); } };
const markRead = (api, id) => { const s = seen(api); s.add(id); try { localStorage.setItem(key(api), JSON.stringify([...s])); } catch (_) {} };
/* 已经收到的信：看完那一幕才有，免得剧透 */
function received(api) {
  if (!api.user) return [];
  if (api.user.isAdmin) return STORY_MAIL;
  let prog = {};
  try { prog = JSON.parse(localStorage.getItem("msj_story") || "{}") || {}; } catch (_) {}
  return STORY_MAIL.filter((m) => (prog[m.chapter] || 0) >= m.act);
}
/* 信箱红点用：有几封没看过 */
export const storyMailUnread = (api) => { const s = seen(api); return received(api).filter((m) => !s.has(m.id)).length; };

/* 信箱里的剧情信件；一封都没收到就不显示这一栏。onRead：看完一封，刷新红点 */
export function storyLetters(api, onRead) {
  const list = received(api);
  if (!list.length) return null;
  const s = seen(api);
  const row = (m) => {
    const b = h("button", { class: "news-row" + (s.has(m.id) ? "" : " unread") },
      h("span", { class: "news-env", text: "✉" }), h("span", { class: "news-title", text: m.title }), h("span", { class: "news-date muted", text: `${m.from}　致　${m.to}` }));
    b.addEventListener("click", () => {
      markRead(api, m.id); b.classList.remove("unread"); onRead && onRead();
      let close = null;
      close = modal(h("h3", { text: m.title }), h("small", { class: "muted", text: `${m.from}　致　${m.to} · ${m.when}` }),
        h("div", { class: "story-mail" }, m.body.map((t) => h("p", { text: t })), h("p", { class: "sm-sign", text: m.sign }),
          m.after ? h("p", { class: "sm-after muted", text: m.after }) : null),
        h("button", { class: "btn", onclick: () => close && close() }, "收好"));
    });
    return b;
  };
  return h("section", { class: "card lore-letter news-box" }, h("h3", {}, "剧情信件"), h("div", { class: "news-rows" }, list.map(row)));
}
