// ===== 第一步：把 Firebase 给你的配置粘贴到这里 =====
// 在 Firebase 控制台 → 项目设置 → 你的应用 → “SDK 设置和配置” 里能找到。
// 没填之前，网站会以「演示模式」运行：登录和聊天只存在你自己的浏览器里，别人看不到。

export const firebaseConfig = {
  apiKey: "AIzaSyC1NFgzl5U5CyQHJDMn5BYWKJLreDQZcys",
  authDomain: "mizpah-c5063.firebaseapp.com",
  projectId: "mizpah-c5063",
  databaseURL: "https://mizpah-c5063-default-rtdb.firebaseio.com",   // Realtime Database：竞技场匹配 / 好友对战用
  storageBucket: "mizpah-c5063.firebasestorage.app",
  messagingSenderId: "16917419118",
  appId: "1:16917419118:web:58aafa7625154f36e1027f"
};

// ===== 站长的数字账号 =====
// 注册后系统会给你一个 8 位数字账号，把它填在这里，那个账号就是站长：
// 可以编辑百科、隐藏条目、删除聊天消息。firestore.rules 里也要填同一个数字。
export const ADMIN_ID = "13429347";

// 网站名字，可以随便改
export const SITE_NAME = "Mizpah";

