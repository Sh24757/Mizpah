// 后端：填了 Firebase 配置就用 Firebase，没填就用浏览器本地的演示模式。
import { firebaseConfig, ADMIN_EMAIL } from "./firebase-config.js";

const FB_VER = "10.12.2";
const FB = (m) => `https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}.js`;

export const ROOMS = [
  { id: "tavern", name: "酒馆闲聊" },
  { id: "lore", name: "世界观讨论" },
  { id: "game", name: "游戏讨论" }
];

const isConfigured = () => !!(firebaseConfig.apiKey && firebaseConfig.projectId);
const isAdminEmail = (email) =>
  !!email && !!ADMIN_EMAIL && email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

// ---------------- Firebase 版 ----------------
async function makeFirebase() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(FB("app")), import(FB("auth")), import(FB("firestore"))
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  let user = null;
  const listeners = new Set();

  const toUser = async (u) => {
    if (!u) return null;
    let name = u.displayName;
    if (!name) {
      try {
        const s = await F.getDoc(F.doc(db, "users", u.uid));
        name = s.exists() ? s.data().name : null;
      } catch (_) {}
    }
    return { uid: u.uid, email: u.email, name: name || "旅人", isAdmin: isAdminEmail(u.email) };
  };

  A.onAuthStateChanged(auth, async (u) => {
    user = await toUser(u);
    listeners.forEach((cb) => cb(user));
  });

  const errText = (e) => {
    const c = (e && e.code) || "";
    const map = {
      "auth/email-already-in-use": "这个邮箱已经注册过了，直接登录吧",
      "auth/invalid-email": "邮箱格式不对",
      "auth/weak-password": "密码太短，至少 6 位",
      "auth/invalid-credential": "邮箱或密码不对",
      "auth/wrong-password": "邮箱或密码不对",
      "auth/user-not-found": "没有这个账号，先注册",
      "auth/too-many-requests": "试太多次了，等一会儿再来",
      "auth/unauthorized-domain": "这个网址还没加进 Firebase 的“已授权网域”",
      "permission-denied": "没有权限（检查 Firestore 规则）"
    };
    return map[c] || (e && e.message) || "出错了";
  };

  return {
    mode: "firebase",
    errText,
    get user() { return user; },
    onAuth(cb) { listeners.add(cb); cb(user); return () => listeners.delete(cb); },
    async signUp(email, pw, name) {
      const cred = await A.createUserWithEmailAndPassword(auth, email, pw);
      await A.updateProfile(cred.user, { displayName: name });
      await F.setDoc(F.doc(db, "users", cred.user.uid), { name, createdAt: F.serverTimestamp() });
      user = await toUser(cred.user);
      user.name = name;
      listeners.forEach((cb) => cb(user));
    },
    async signIn(email, pw) { await A.signInWithEmailAndPassword(auth, email, pw); },
    async resetPassword(email) { await A.sendPasswordResetEmail(auth, email); },
    async signOut() { await A.signOut(auth); },

    subscribeRoom(room, cb, onErr) {
      const q = F.query(
        F.collection(db, "rooms", room, "messages"),
        F.orderBy("createdAt", "desc"), F.limit(80)
      );
      return F.onSnapshot(q, (snap) => {
        const list = snap.docs.map((d) => {
          const x = d.data();
          return { id: d.id, uid: x.uid, name: x.name, text: x.text,
                   time: x.createdAt ? x.createdAt.toMillis() : Date.now() };
        }).reverse();
        cb(list);
      }, (e) => onErr && onErr(errText(e)));
    },
    async send(room, text) {
      if (!user) throw new Error("先登录");
      await F.addDoc(F.collection(db, "rooms", room, "messages"), {
        uid: user.uid, name: user.name, text, createdAt: F.serverTimestamp()
      });
    },
    async deleteMessage(room, id) { await F.deleteDoc(F.doc(db, "rooms", room, "messages", id)); },

    async loreOverrides() {
      const snap = await F.getDocs(F.collection(db, "lore"));
      const out = {};
      snap.forEach((d) => { out[d.id] = d.data(); });
      return out;
    },
    async saveLore(id, data) { await F.setDoc(F.doc(db, "lore", id), data); },
    async deleteLore(id) { await F.setDoc(F.doc(db, "lore", id), { deleted: true }); },

    async getPlayer() {
      if (!user) return null;
      const snap = await F.getDoc(F.doc(db, "players", user.uid));
      return snap.exists() ? snap.data() : { crystals: 0, owned: ["lenie"] };
    },
    async savePlayer(data) {
      if (!user) return;
      await F.setDoc(F.doc(db, "players", user.uid), data);
    },
    // ---------- 竞技场联机（Realtime Database） ----------
    async arenaOpen(code) {
      if (!user) throw new Error("先登录才能和好友对战");
      if (!firebaseConfig.databaseURL) throw new Error("还没开启 Realtime Database（见部署说明第四步）");
      const D = await import(FB("database"));
      const rdb = D.getDatabase(app);
      const host = !code;
      code = code || String(Math.floor(100000 + Math.random() * 900000));
      const base = `arenas/${code}`;
      const me = { uid: user.uid, name: user.name };
      if (host) {
        await D.set(D.ref(rdb, base + "/meta"), { host: me, guest: null, t: D.serverTimestamp() });
        D.onDisconnect(D.ref(rdb, base)).remove();
      } else {
        const snap = await D.get(D.ref(rdb, base + "/meta"));
        if (!snap.exists()) throw new Error("没有这个房间号");
        const m = snap.val();
        if (m.host.uid === me.uid) throw new Error("不能加入自己开的房间");
        if (m.guest && m.guest.uid !== me.uid) throw new Error("房间已经满了");
        await D.set(D.ref(rdb, base + "/meta/guest"), me);
        D.onDisconnect(D.ref(rdb, base + "/meta/guest")).remove();
        D.onDisconnect(D.ref(rdb, base + "/state/" + me.uid)).remove();
      }
      let peer = null, stCb = () => {}, evCb = () => {}, peerCb = () => {}, offState = null;
      const offMeta = D.onValue(D.ref(rdb, base + "/meta"), (snap) => {
        const m = snap.val();
        if (!m) { if (peer || !host) { peer = null; peerCb(null, true); } return; }
        const p = host ? m.guest : m.host;
        if ((p && p.uid) !== (peer && peer.uid)) {
          offState && offState(); offState = null; peer = p || null;
          if (peer) offState = D.onValue(D.ref(rdb, base + "/state/" + peer.uid), (s) => { const v = s.val(); if (v) stCb(v); });
          peerCb(peer);
        }
      });
      const evRef = D.ref(rdb, base + "/ev/" + me.uid);
      const offEv = D.onChildAdded(evRef, (s) => { evCb(s.val()); D.remove(s.ref); });
      return {
        code, host, me,
        onPeer(cb) { peerCb = cb; if (peer) cb(peer); },
        onState(cb) { stCb = cb; }, onEvent(cb) { evCb = cb; },
        sendState(st) { D.set(D.ref(rdb, base + "/state/" + me.uid), st); },
        sendEvent(e) { if (peer) D.push(D.ref(rdb, base + "/ev/" + peer.uid), e); },
        close() {
          offMeta(); offEv(); offState && offState();
          if (host) D.remove(D.ref(rdb, base));
          else { D.remove(D.ref(rdb, base + "/meta/guest")); D.remove(D.ref(rdb, base + "/state/" + me.uid)); }
        }
      };
    },
    async submitScore(score, wave) {
      if (!user) return false;
      const ref = F.doc(db, "scores", user.uid);
      const old = await F.getDoc(ref);
      if (old.exists() && old.data().score >= score) return false;
      await F.setDoc(ref, { name: user.name, score, wave, time: F.serverTimestamp() });
      return true;
    },
    async topScores() {
      const q = F.query(F.collection(db, "scores"), F.orderBy("score", "desc"), F.limit(10));
      const snap = await F.getDocs(q);
      return snap.docs.map((d) => d.data());
    }
  };
}

// ---------------- 演示版（只存在本机浏览器） ----------------
function makeDemo() {
  const store = {
    get(k, d) { try { const v = localStorage.getItem("msj_" + k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem("msj_" + k, JSON.stringify(v)); } catch (_) {} }
  };
  let user = store.get("session", null);
  const listeners = new Set();
  const roomSubs = {};
  const emit = () => listeners.forEach((cb) => cb(user));
  const fire = (room) => (roomSubs[room] || []).forEach((cb) => cb(store.get("room_" + room, [])));
  const uid = () => Math.random().toString(36).slice(2, 10);

  // 演示模式里第一个注册的账号当站长，方便你试编辑功能
  return {
    mode: "demo",
    errText: (e) => (e && e.message) || "出错了",
    get user() { return user; },
    onAuth(cb) { listeners.add(cb); cb(user); return () => listeners.delete(cb); },
    async signUp(email, pw, name) {
      const users = store.get("users", {});
      if (users[email]) throw new Error("这个邮箱已经注册过了，直接登录吧");
      if (pw.length < 6) throw new Error("密码太短，至少 6 位");
      const first = Object.keys(users).length === 0;
      users[email] = { uid: uid(), name, pw, isAdmin: first || isAdminEmail(email) };
      store.set("users", users);
      user = { uid: users[email].uid, email, name, isAdmin: users[email].isAdmin };
      store.set("session", user); emit();
    },
    async signIn(email, pw) {
      const u = store.get("users", {})[email];
      if (!u || u.pw !== pw) throw new Error("邮箱或密码不对");
      user = { uid: u.uid, email, name: u.name, isAdmin: u.isAdmin };
      store.set("session", user); emit();
    },
    async resetPassword() { throw new Error("演示模式不能发重置邮件"); },
    async signOut() { user = null; store.set("session", null); emit(); },

    subscribeRoom(room, cb) {
      (roomSubs[room] = roomSubs[room] || []).push(cb);
      cb(store.get("room_" + room, []));
      return () => { roomSubs[room] = roomSubs[room].filter((f) => f !== cb); };
    },
    async send(room, text) {
      if (!user) throw new Error("先登录");
      const list = store.get("room_" + room, []);
      list.push({ id: uid(), uid: user.uid, name: user.name, text, time: Date.now() });
      store.set("room_" + room, list.slice(-80)); fire(room);
    },
    async deleteMessage(room, id) {
      store.set("room_" + room, store.get("room_" + room, []).filter((m) => m.id !== id)); fire(room);
    },

    async loreOverrides() { return store.get("lore", {}); },
    async saveLore(id, data) { const l = store.get("lore", {}); l[id] = data; store.set("lore", l); },
    async deleteLore(id) { const l = store.get("lore", {}); l[id] = { deleted: true }; store.set("lore", l); },

    async getPlayer() {
      if (!user) return null;
      return store.get("player_" + user.uid, { crystals: 0, owned: ["lenie"] });
    },
    async savePlayer(data) { if (user) store.set("player_" + user.uid, data); },
    // 演示模式：同一台电脑开两个浏览器标签页就能互打（BroadcastChannel）
    async arenaOpen(code) {
      if (typeof BroadcastChannel === "undefined") throw new Error("这个浏览器不支持演示联机");
      const host = !code;
      code = code || String(Math.floor(100000 + Math.random() * 900000));
      let tabId; try { tabId = sessionStorage.getItem("msj_tab") || uid(); sessionStorage.setItem("msj_tab", tabId); } catch (_) { tabId = uid(); }
      const me = { uid: tabId, name: ((user && user.name) || "旅人") + (host ? "" : "·二号") };
      const ch = new BroadcastChannel("mizpah-arena-" + code);
      let peer = null, stCb = () => {}, evCb = () => {}, peerCb = () => {};
      const post = (m) => ch.postMessage({ ...m, from: me.uid });
      ch.onmessage = ({ data: m }) => {
        if (m.from === me.uid) return;
        if (m.t === "join" && host && !peer) { peer = { uid: m.from, name: m.name }; post({ t: "ack", name: me.name }); peerCb(peer); }
        else if (m.t === "ack" && !host && !peer) { peer = { uid: m.from, name: m.name }; peerCb(peer); }
        else if (m.t === "state" && peer && m.from === peer.uid) stCb(m.s);
        else if (m.t === "ev" && peer && m.from === peer.uid) evCb(m.e);
        else if (m.t === "leave" && peer && m.from === peer.uid) { peer = null; peerCb(null, true); }
      };
      if (!host) {
        post({ t: "join", name: me.name });
        await new Promise((res, rej) => { const t0 = Date.now(); (function wait() { if (peer) return res(); if (Date.now() - t0 > 2500) return rej(new Error("没找到这个房间（演示模式只能在同一台电脑的另一个标签页里开房）")); setTimeout(wait, 100); })(); });
      }
      return {
        code, host, me,
        onPeer(cb) { peerCb = cb; if (peer) cb(peer); },
        onState(cb) { stCb = cb; }, onEvent(cb) { evCb = cb; },
        sendState(st) { post({ t: "state", s: st }); },
        sendEvent(e) { post({ t: "ev", e }); },
        close() { post({ t: "leave" }); ch.close(); }
      };
    },
    async submitScore(score, wave) {
      if (!user) return false;
      const s = store.get("scores", {});
      if (s[user.uid] && s[user.uid].score >= score) return false;
      s[user.uid] = { name: user.name, score, wave, time: Date.now() };
      store.set("scores", s); return true;
    },
    async topScores() {
      return Object.values(store.get("scores", {})).sort((a, b) => b.score - a.score).slice(0, 10);
    }
  };
}

export async function createBackend() {
  if (isConfigured()) {
    try { return await makeFirebase(); }
    catch (e) { console.error("Firebase 加载失败，改用演示模式", e); }
  }
  return makeDemo();
}
