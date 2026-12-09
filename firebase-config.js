// ===== 第一步：把 Firebase 给你的配置粘贴到这里 =====
// 在 Firebase 控制台 → 项目设置 → 你的应用 → “SDK 设置和配置” 里能找到。
// 没填之前，网站会以「演示模式」运行：登录和聊天只存在你自己的浏览器里，别人看不到。

export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  databaseURL: "",   // 开了 Realtime Database 才有，竞技场好友对战要用
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

// ===== 第二步：填你自己的邮箱（站长） =====
// 用这个邮箱注册的账号可以编辑世界观、隐藏条目、删除聊天消息。
// 这里要和 firestore.rules 里写的邮箱一模一样。
export const ADMIN_EMAIL = "yanchenglong247@gmail.com";

// 网站名字，可以随便改
export const SITE_NAME = "Mizpah";
