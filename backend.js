// 后端：填了 Firebase 配置就用 Firebase，没填就用浏览器本地的演示模式。
import { firebaseBooks, demoBooks } from "./books-api.js?v=1798850451";
import { firebaseConfig, ADMIN_ID } from "./firebase-config.js?v=1798850451";

export function publicStats(p={},full=true){ /* full：带上账号等级和熟练度（Firebase 规则发布了新版才收得下，见 syncProfile） */
  const ids=v=>Array.isArray(v)?v.filter(x=>typeof x==="string"):[];
  let streak=p.streak;
  if(!Number.isSafeInteger(streak)){
    streak=0;
    for(const r of p.records||[]){if(!r.win)break;streak++}
  }
  const base={owned:ids(p.owned),skins:ids(p.skins),crystals:p.crystals||0,streak};
  if(!full)return base;
  const mas={};for(const [id,m] of Object.entries(p.mastery||{}))if(/^[a-z0-9_]{1,30}$/.test(id)&&Number.isSafeInteger(m&&m.lv))mas[id]=Math.max(1,Math.min(10,m.lv));
  const n=(v,max)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
  const look=(v,ok,fb)=>typeof v==="string"&&ok.includes(v)?v:fb;
  const out={...base,lv:Number.isSafeInteger(p.lv)?Math.max(1,Math.min(50,p.lv)):1,mas,ld:n(p.loginDays,100000),ls:n(p.loginStreak,100000)};
  /* 默认装扮不写进公开名片：线上规则还没加上 cf/cb/nc 时，没换装的人名片同步不会被拒 */
  const cf=look(p.cf||(p.lookSel&&p.lookSel.frame),["plain","silver","laurel","glass","abyss","cupsilver","cupgold"],"plain");
  const cb=look(p.cb||(p.lookSel&&p.lookSel.bg),["night","mist","lake","ember","galaxy"],"night");
  const nc=look(p.nc||(p.lookSel&&p.lookSel.name),["plain","stardust","amber","crimson","jade","aurora"],"plain");
  if(cf!=="plain")out.cf=cf; if(cb!=="night")out.cb=cb; if(nc!=="plain")out.nc=nc;
  /* 称号和陈列柜：默认空不写，免得没抽过的人也被新字段卡住 */
  const titles=["starwatch","nightwalk","glassmith","auroradream","crimsonbard"];
  const relics=["shard","feather","watch","vial","wick","leaf","astrolabe","compass","sachet","bell","shell","harp","prism","casket"];
  const tt=look(p.tt||p.titleSel,titles,"");
  if(tt)out.tt=tt;
  const cab=[];
  if(Array.isArray(p.cab))for(const id of p.cab){if(typeof id==="string"&&relics.includes(id)&&!cab.includes(id))cab.push(id);if(cab.length>=3)break}
  if(cab.length)out.cab=cab;
  return out;
}
/* 星夜滑翔的周榜：每周一 0 点（美东时间）换一周，返回这一周的名字，比如 w20261221（那周的星期一）。大家用同一个时区，不会各算各的 */
export function weekKey(ms = Date.now()) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms).split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d)); t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7);
  return "w" + t.toISOString().slice(0, 10).replace(/-/g, "");
}
const originBalance=Symbol("balance");
/* 读存档时每一格长什么样：存的时候拿来比，没改过的格子不写回去。不然拿着几秒前的旧存档一存，会把这几秒里别处刚买的皮肤、刚升的熟练度盖回旧的 */
const shotOf=p=>{const m={};for(const k of Object.keys(p))m[k]=JSON.stringify(p[k]);return m};
const FB_VER = "10.12.2"; /* 改版本时 index.html 里预先下载 Firebase 的那三行（modulepreload）也要一起改 */
const FB = (m) => `https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}.js`;

export const ROOMS = [
  { id: "tavern", name: "酒馆闲聊" },
  { id: "lore", name: "世界观讨论" },
  { id: "game", name: "游戏讨论" }
];

const isConfigured = () => !!(firebaseConfig.apiKey && firebaseConfig.projectId);
// 账号：注册时随机发一个 8 位数字。登录时可以填数字、名字或邮箱，再加密码。
// Firebase 只认邮箱格式，所以内部用 “数字@mizpah.app” 当登录标识，用户看不到。
export const numLogin = (num) => num + "@mizpah.app";
const randNum = () => String(Math.floor(10000000 + Math.random() * 90000000));
const isAdminNum = (num) => !!num && !!ADMIN_ID && String(num) === String(ADMIN_ID);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function checkName(name) {
  if (!name || name.length < 2) throw new Error("名字至少 2 个字");
  if (name.length > 12) throw new Error("名字最多 12 个字");
  if (/\s|@/.test(name)) throw new Error("名字里不能有空格或 @");
  if (/^\d+$/.test(name)) throw new Error("名字不能全是数字（会和数字账号搞混）");
}
function checkReg(name, email, pw) {
  if (!name || name.length < 2) throw new Error("名字至少 2 个字");
  if (name.length > 12) throw new Error("名字最多 12 个字");
  if (/\s|@/.test(name)) throw new Error("名字里不能有空格或 @");
  if (/^\d+$/.test(name)) throw new Error("名字不能全是数字（会和数字账号搞混）");
  if (email && !EMAIL_RE.test(email)) throw new Error("邮箱格式不对");
  if (!pw || pw.length < 6) throw new Error("密码至少 6 位");
}
async function sha(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* 站长改动：从 scores 那一条里拿出来 / 把这次改的并进去 */
const tuneOf = (d) => { try { const m = JSON.parse(d.tune.j); return m && typeof m === "object" ? m : {}; } catch (_) { return {}; } };
function mergeTune(map, changes) {
  const m = { ...map };
  for (const k in changes) if (changes[k] === null) delete m[k]; else m[k] = changes[k];
  if (JSON.stringify(m).length > 300000) throw new Error("改的字太多，存不下了");
  return m;
}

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

  const emit = () => listeners.forEach((cb) => cb(user));
  /* 登录信息里马上就有的：uid、数字账号（站长就是看它）、名字 */
  const baseUser = (u) => {
    const num = (u.email || "").split("@")[0];
    return { uid: u.uid, num, name: u.displayName || "旅人", email: "", isAdmin: isAdminNum(num) };
  };
  /* 还要从 Firestore 补的：没设 displayName 的老账号的名字、邮箱 */
  const extraInfo = async (u) => {
    let name = u.displayName, email = "";
    try {
      const [s, p] = await Promise.all([F.getDoc(F.doc(db, "users", u.uid)), F.getDoc(F.doc(db, "private", u.uid))]);
      if (s.exists()) name = name || s.data().name;
      if (p.exists()) email = p.data().email || "";
    } catch (_) {}
    return { name: name || "旅人", email };
  };

  /* 以前这里要等 Firestore 读完两份资料才把用户发出去，手机上第一次连 Firestore 要好几秒，
     这几秒里登录已经返回、页面跳回首页却还显示「还没登录」，站长就会再登一次。
     现在先用登录信息马上发一次（站长身份、名字都有了），资料读回来有变化再补发一次。 */
  let authSeq = 0;
  /* authKnown：第一次知道「登没登录」时 resolve（Firebase 要先从手机本地读一下登录记录）。
     在这之前页面不要急着显示「要先登录」，app.js 会先显示「正在连接账号…」 */
  let authKnownDone;
  const authKnown = new Promise((done) => { authKnownDone = done; });
  A.onAuthStateChanged(auth, async (u) => {
    const seq = ++authSeq;
    if (!u) { user = null; emit(); authKnownDone(); return; }
    const same = user && user.uid === u.uid;
    user = same ? { ...baseUser(u), name: user.name, email: user.email } : baseUser(u);
    emit(); authKnownDone();
    const extra = await extraInfo(u);
    if (seq !== authSeq || !user || user.uid !== u.uid) return; /* 这期间退出或换了号，旧结果不要了 */
    if (extra.name !== user.name || extra.email !== user.email) { user = { ...user, ...extra }; emit(); }
  });
  /* 等 user 变成这个 uid（最多 ms 毫秒），登录返回时页面就已经是登上的样子 */
  const untilUser = (uid, ms) => new Promise((done) => {
    if (user && user.uid === uid) return done();
    const cb = (v) => { if (v && v.uid === uid) { listeners.delete(cb); clearTimeout(t); done(); } };
    const t = setTimeout(() => { listeners.delete(cb); done(); }, ms);
    listeners.add(cb);
  });

  const errText = (e) => {
    const c = (e && e.code) || "";
    const map = {
      "auth/invalid-email": "名字里有不支持的字符",
      "auth/weak-password": "密码太短，至少 6 位",
      "auth/invalid-credential": "账号或密码不对",
      "auth/wrong-password": "密码不对",
      "auth/too-many-requests": "试太多次了，等一会儿再来",
      "auth/unauthorized-domain": "这个网址还没加进 Firebase 的“已授权网域”",
      "permission-denied": "没有权限（检查 Firestore 规则）"
    };
    return map[c] || (e && e.message) || "出错了";
  };

  return {
    ...firebaseBooks(F, db, () => user), /* 书架（books-api.js） */
    mode: "firebase",
    authKnown,
    errText,
    get user() { return user; },
    onAuth(cb) { listeners.add(cb); cb(user); return () => listeners.delete(cb); },
    // 注册：名字 + 密码（邮箱选填），返回发给他的 8 位数字账号
    async register(name, email, pw) {
      checkReg(name, email, pw);
      const nameKey = "name_" + encodeURIComponent(name.toLowerCase());
      if ((await F.getDoc(F.doc(db, "lookup", nameKey))).exists()) throw new Error("这个名字已经有人用了");
      const mailKey = email ? "mail_" + (await sha(email.toLowerCase())) : null;
      if (mailKey && (await F.getDoc(F.doc(db, "lookup", mailKey))).exists()) throw new Error("这个邮箱已经注册过了");
      let cred = null, num = "";
      for (let k = 0; k < 6 && !cred; k++) {
        num = randNum();
        try { cred = await A.createUserWithEmailAndPassword(auth, numLogin(num), pw); }
        catch (e) { if (!(e && e.code === "auth/email-already-in-use")) throw e; }
      }
      if (!cred) throw new Error("没分到数字账号，再试一次");
      await A.updateProfile(cred.user, { displayName: name });
      await F.setDoc(F.doc(db, "users", cred.user.uid), { name, num, createdAt: F.serverTimestamp() });
      await F.setDoc(F.doc(db, "lookup", nameKey), { num });
      if (mailKey) { await F.setDoc(F.doc(db, "lookup", mailKey), { num }); await F.setDoc(F.doc(db, "private", cred.user.uid), { email }); }
      user = { uid: cred.user.uid, num, name, email: email || "", isAdmin: isAdminNum(num) };
      listeners.forEach((cb) => cb(user));
      return num;
    },
    // 登录：账号可以是 8 位数字、名字或邮箱
    async login(account, pw) {
      account = (account || "").trim();
      if (!account) throw new Error("填数字账号、名字或邮箱");
      if (!pw) throw new Error("要填密码");
      let num = /^\d{8}$/.test(account) ? account : null;
      if (!num) {
        const key = account.includes("@") ? "mail_" + (await sha(account.toLowerCase())) : "name_" + encodeURIComponent(account.toLowerCase());
        const s = await F.getDoc(F.doc(db, "lookup", key));
        if (!s.exists()) throw new Error("没有这个账号");
        num = s.data().num;
      }
      const cred = await A.signInWithEmailAndPassword(auth, numLogin(num), pw);
      await untilUser(cred.user.uid, 4000);
    },
    async signOut() { await A.signOut(auth); },
    // 改名字：旧名字仍然能用来登录（对照表不能删），新名字也能登录
    async rename(name) {
      if (!user) throw new Error("先登录");
      name = (name || "").trim(); checkName(name);
      if (name === user.name) return;
      const nameKey = "name_" + encodeURIComponent(name.toLowerCase());
      if ((await F.getDoc(F.doc(db, "lookup", nameKey))).exists()) throw new Error("这个名字已经有人用了");
      await F.setDoc(F.doc(db, "lookup", nameKey), { num: user.num });
      await F.updateDoc(F.doc(db, "users", user.uid), { name });
      await A.updateProfile(auth.currentUser, { displayName: name });
      user = { ...user, name }; listeners.forEach((cb) => cb(user));
    },

    subscribeRoom(room, cb, onErr) {
      const q = F.query(
        F.collection(db, "rooms", room, "messages"),
        F.orderBy("createdAt", "desc"), F.limit(80)
      );
      return F.onSnapshot(q, (snap) => {
        const list = snap.docs.map((d) => {
          const x = d.data();
          return { id: d.id, uid: x.uid, name: x.name, text: x.text, nc: x.nc, fx: x.fx,
                   time: x.createdAt ? x.createdAt.toMillis() : Date.now() };
        }).reverse();
        cb(list);
      }, (e) => onErr && onErr(errText(e)));
    },
    async send(room, text, extra) {
      if (!user) throw new Error("先登录");
      const nc = extra && typeof extra.nc === "string" ? extra.nc : "";
      const fx = extra && typeof extra.fx === "string" ? extra.fx : "";
      const msg = { uid: user.uid, name: user.name, text, createdAt: F.serverTimestamp() };
      if (nc && nc !== "plain") msg.nc = nc; /* 名字颜色：只记装备 id，显示时再对表，不把任意样式写进页面 */
      if (fx && room === "tavern" && ["toast", "firework", "aurora"].includes(fx)) msg.fx = fx;
      await F.addDoc(F.collection(db, "rooms", room, "messages"), msg);
    },
    async deleteMessage(room, id) { await F.deleteDoc(F.doc(db, "rooms", room, "messages", id)); },

    watchPairs(next,fail){
      const q=F.query(F.collection(db,"pairs"),F.where("members","array-contains",user.uid));
      return F.onSnapshot(q,s=>next(s.docs.map(d=>({...d.data(),id:d.id}))),fail);
    },
    async invite(uid){
      const from=user.uid;
      if(from===uid)throw Error("不能添加自己");
      const members=[from,uid].sort();
      await F.setDoc(F.doc(db,"pairs",members.join("_")),{members,from,state:"pending",at:F.serverTimestamp()});
    },
    async respond(id,accept){
      const ref=F.doc(db,"pairs",id);
      if(accept)return F.updateDoc(ref,{state:"friends",at:F.serverTimestamp()});
      return F.deleteDoc(ref);
    },
    async identity(uid){
      const u=(await F.getDoc(F.doc(db,"users",uid))).data();
      return {name:u?.name||"旅人",num:u?.num||""};
    },
    watchChat(id,next,fail){
      const q=F.query(F.collection(db,"pairs",id,"messages"),F.orderBy("at","desc"),F.limit(80));
      return F.onSnapshot(q,s=>next(s.docs.map(d=>d.data()).reverse()),fail);
    },
    async whisper(id,text){
      const pair=F.doc(db,"pairs",id),batch=F.writeBatch(db);
      batch.set(F.doc(F.collection(pair,"messages")),{from:user.uid,text,at:F.serverTimestamp()});
      batch.update(pair,{last:user.uid,at:F.serverTimestamp()});
      await batch.commit();
    },
    async friendPost(uid,pair,text,amount=0,skin){
      const from=user.uid;
      if(uid===from||!Number.isSafeInteger(amount)||amount<0)throw Error("赠送数量无效");
      const ref=F.doc(F.collection(db,"inboxes",uid,"letters"));
      const letter={from,pair,at:F.serverTimestamp()};
      const paper=skin&&typeof skin.paper==="string"?skin.paper:"", wax=skin&&typeof skin.wax==="string"?skin.wax:"";
      if(paper&&paper!=="plain")letter.paper=paper;
      if(wax&&wax!=="plain")letter.wax=wax;
      if(!amount)return F.setDoc(ref,{...letter,text});
      const mine=F.doc(db,"players",from),other=F.doc(db,"players",uid);
      await F.runTransaction(db,async tx=>{
        const balance=(await tx.get(mine)).data()?.crystals||0;
        if(balance<amount)throw Error("源晶不足");
        tx.update(mine,{crystals:balance-amount,sentGift:{to:uid,id:ref.id}});
        tx.set(other,{crystals:F.increment(amount),giftId:ref.id},{merge:true});
        tx.set(ref,{...letter,amount});
      });
      this.syncProfile().catch(()=>{});
    },
    watchLetters(next,fail){
      const ref=F.collection(db,"inboxes",user.uid,"letters");
      return F.onSnapshot(F.query(ref,F.orderBy("at","desc"),F.limit(50)),
        snap=>next(snap.docs.map(d=>({...d.data(),id:d.id}))),fail);
    },
    async sendLetter(uid,text){
      await F.addDoc(F.collection(db,"inboxes",uid,"letters"),{text,at:F.serverTimestamp()});
    },
    /* 站长送曙光：对方存档加 n 个，同一笔里写一封信，少一样规则都不放行。只有站长能送是 firestore.rules 卡的，这里的检查只是早点说清楚。
       不读对方的存档（规则只让本人读），也不扣站长自己的。信的编号先定好：网络抖一下重发时，这封信已经在了就会被拒，不会加两次 */
    async sendDawn(uid,n,text=""){
      if(!user?.isAdmin)throw Error("只有站长能送");
      if(uid===user.uid||!Number.isSafeInteger(n)||n<1||n>9999)throw Error("送的数量不对");
      const ref=F.doc(F.collection(db,"inboxes",uid,"letters"));
      await F.runTransaction(db,async tx=>{
        tx.set(F.doc(db,"players",uid),{dawn:F.increment(n),dawnId:ref.id},{merge:true});
        tx.set(ref,{dawn:n,at:F.serverTimestamp(),...(text?{text}:{})});
      });
    },
    async profile(uid){
      const account=(await F.getDoc(F.doc(db,"users",uid))).data();
      if(uid===user?.uid)return {account,stats:publicStats(await this.getPlayer())};
      const stats=await F.getDoc(F.doc(db,"profiles",uid)).then(s=>s.data()).catch(()=>null);
      return {account,stats};
    },
    async syncProfile(){
      if(!user)return;
      const uid=user.uid;
      const run=full=>F.runTransaction(db,async tx=>{
        const p=await tx.get(F.doc(db,"players",uid));
        const ref=F.doc(db,"profiles",uid);
        const old=(await tx.get(ref)).data();
        const stats=publicStats(p.data(),full);
        if(!old||Object.keys(stats).some(k=>JSON.stringify(old[k])!==JSON.stringify(stats[k])))tx.set(ref,stats);
      });
      try{await run(true)}catch(e){if(/permission/i.test(String(e&&(e.code||e.message))))await run(false);else throw e} /* 新规则还没发布：先按旧字段同步，名片照样能用 */
    },
    async saveResult(rec,local,merge){
      const ref=F.doc(db,"players",user.uid);
      const result=await F.runTransaction(db,async tx=>{
        const p=(await tx.get(ref)).data()||{};
        const records=merge(local,p.records);
        const streak=rec.win?publicStats(p).streak+1:0;
        tx.set(ref,{records,streak,crystals:p.crystals||0},{merge:true});
        return records;
      });
      this.syncProfile().catch(()=>{});
      return result;
    },
    watchLoreMail(next, fail) {
      const u = user;
      const ref = u.isAdmin ? F.collection(db, "loreMail") : F.doc(db, "loreMail", u.uid);
      return F.onSnapshot(ref, {includeMetadataChanges:true}, snap => {
        if (snap.metadata.hasPendingWrites) return;
        if (snap.metadata.fromCache) { next(null); return; }
        const docs = u.isAdmin ? snap.docs : snap.exists() ? [snap] : [];
        next(docs.map(d=>({...d.data(), uid:d.id})));
      }, fail);
    },
    async requestLore() {
      const u=user;
      await F.setDoc(F.doc(db,"loreMail",u.uid),{
        name:u.name,num:u.num,status:"pending",at:F.serverTimestamp()
      });
    },
    async decideLore(uid,status) {
      if(!user?.isAdmin) throw new Error("仅站长可审批");
      await F.updateDoc(F.doc(db,"loreMail",uid),{status,at:F.serverTimestamp()});
    },
    async loreBook() {
      const doc=await F.getDocFromServer(F.doc(db,"loreBase","book"));
      return doc.exists()?JSON.parse(doc.data().json):null;
    },
    async importBook(json) {
      if(!user?.isAdmin) throw new Error("仅站长可初始化");
      await F.setDoc(F.doc(db,"loreBase","book"),{json});
    },

    async loreOverrides() {
      const snap = await F.getDocsFromServer(F.collection(db, "lore"));
      const out = {};
      snap.forEach((d) => { out[d.id] = d.data(); });
      return out;
    },
    async saveLore(id, data) { await F.setDoc(F.doc(db, "lore", id), data); },
    async deleteLore(id) { await F.setDoc(F.doc(db, "lore", id), { deleted: true }); },

    /* 忧灵的长期记忆：放在只有自己能读写的 private/{uid} 里的 youling 字段（现有规则就允许，不用改控制台）。
       uid 不对（中途换了账号）就不读不写，免得写到别人账上。 */
    async getYoulingMemory(uid) {
      if (!user || user.uid !== uid) return null;
      const s = await F.getDoc(F.doc(db, "private", uid));
      return s.exists() ? (s.data().youling || null) : null;
    },
    async saveYoulingMemory(uid, mem) {
      if (!user || user.uid !== uid) return;
      await F.setDoc(F.doc(db, "private", uid), { youling: mem }, { merge: true });
    },
    async forgetYoulingMemory(uid) {
      if (!user || user.uid !== uid) return;
      await F.setDoc(F.doc(db, "private", uid), { youling: F.deleteField() }, { merge: true });
    },
    /* 跟着账号走的设置、彩窗、草稿（sync.js）：private/{uid} 的 sync 字段，跟忧灵的记忆放一起。fn(现在的) 返回要改的几样（null = 删掉），不用改就返回 null。读和写在同一笔事务里 */
    async editSync(fn) {
      if (!user) return null;
      const uid = user.uid, ref = F.doc(db, "private", uid);
      return F.runTransaction(db, async (tx) => {
        const s = await tx.get(ref), cur = (s.exists() && s.data().sync) || {};
        if (user?.uid !== uid) throw Error("账号已切换");
        const d = fn({ ...cur }); if (!d) return cur;
        tx.set(ref, { sync: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v || F.deleteField()])) }, { merge: true });
        const all = { ...cur, ...d }; for (const k in all) if (!all[k]) delete all[k]; return all;
      });
    },
    async getPlayer() {
      if (!user) return null;
      const uid=user.uid;
      const snap = await F.getDoc(F.doc(db, "players", uid));
      if(user?.uid!==uid)throw Error("账号已切换");
      const p=snap.exists()?snap.data():{crystals:0,owned:["lenie"]};
      delete p.sentGift;delete p.giftId;delete p.sentTip;delete p.tipId;
      return {...p,[originBalance]:{uid:user.uid,value:p.crystals,dawn:p.dawn||0,was:snap.exists()?shotOf(p):null}};
    },
    async savePlayer(data) { // 合并存档；键位只有键位设置自己能改（别的地方拿着旧存档保存，不会把新键位盖掉）
      if (!user) return;
      const d = { ...data }; if (!d.__keys) delete d.keys; delete d.__keys;
      delete d.streak; delete d.records;
      delete d.quest; delete d.run; delete d.ny27; delete d.week; delete d.bookFav; /* ny27：元旦活动（newyear.js） */ /* 任务进度、最近一局存到哪：只有 editPlayer 能改。别处拿着旧存档保存，不会把刚攒的盖掉 */
      const base=d[originBalance],ref=F.doc(db,"players",user.uid);
      delete d[originBalance];delete d.giftId;delete d.sentGift;delete d.tipId;delete d.sentTip;
      if(base&&base.uid!==user.uid)throw Error("账号已切换，请刷新");
      /* 源晶、曙光都只存「加了多少、减了多少」：别处同时在存、好友刚送了源晶，都不会互相盖掉 */
      const was=base&&base.was;if(was)for(const k of Object.keys(d))if(k!=="crystals"&&k!=="dawn"&&was[k]===JSON.stringify(d[k]))delete d[k]; /* 没改过的不写 */
      const delta=base?d.crystals-base.value:0,light=base?(d.dawn||0)-base.dawn:0;
      const now=await F.runTransaction(db,async tx=>{
        const cur=(await tx.get(ref)).data()||{};
        const crystals=(cur.crystals||0)+delta,dawn=(cur.dawn||0)+light;
        for(const n of [crystals,dawn])if(!Number.isSafeInteger(n)||n<0)throw Error("余额有变化，请刷新再试");
        tx.set(ref,{...d,crystals,dawn},{merge:true});
        return {crystals,dawn};
      });
      data[originBalance]={uid:ref.id,value:now.crystals,dawn:now.dawn,was:was?{...was,...shotOf(d)}:null};Object.assign(data,now);
      this.syncProfile().catch(()=>{});
    },
    /* 拿最新的存档改一笔，读和写在同一笔事务里：两台设备、两个标签页同时做，也不会多发、漏记（发源晶、记任务、领奖励都走这里）。
       fn(最新的存档) 返回要改的那几样，整样换掉；返回 null 就不存。可能会被叫好几遍（有人抢着存的时候重来），所以 fn 里别攒东西。返回改完的存档 */
    async editPlayer(fn) {
      if (!user) return null;
      const uid = user.uid, ref = F.doc(db, "players", uid);
      const now = await F.runTransaction(db, async (tx) => {
        const snap = await tx.get(ref), cur = snap.exists() ? snap.data() : { crystals: 0, owned: ["lenie"] };
        if (user?.uid !== uid) throw Error("账号已切换");
        const d = fn({ ...cur }); if (!d) return cur;
        const set = { ...(snap.exists() ? {} : cur), crystals: cur.crystals || 0, ...d };
        for (const n of [set.crystals, set.dawn ?? 0]) if (!Number.isSafeInteger(n) || n < 0) throw Error("余额有变化，请刷新再试");
        tx.set(ref, set, { mergeFields: Object.keys(set) });
        return { ...cur, ...set };
      });
      this.syncProfile().catch(() => {});
      const p = { ...now }; delete p.sentGift; delete p.giftId; delete p.sentTip; delete p.tipId;
      return { ...p, [originBalance]: { uid, value: p.crystals, dawn: p.dawn || 0, was: shotOf(p) } };
    },
    /* 给公开书的作者打赏：扣自己、加对方、写下打赏记录，同一笔事务 */
    async tipBook(bookId, amount, note) {
      if (!user) throw new Error("先登录");
      amount = Math.round(amount);
      if (![100, 500, 1000, 5000].includes(amount)) throw new Error("打赏档位不对");
      note = String(note || "").replace(/\s+/g, " ").trim().slice(0, 40);
      const bookRef = F.doc(db, "books", bookId);
      const tipRef = F.doc(F.collection(db, "books", bookId, "tips"));
      const mine = F.doc(db, "players", user.uid);
      const name = ((await F.getDoc(F.doc(db, "users", user.uid))).data() || {}).name || user.name;
      const left = await F.runTransaction(db, async (tx) => {
        const book = await tx.get(bookRef);
        if (!book.exists()) throw new Error("这本书已经不在了");
        const b = book.data();
        if (!(b.pub && (b.pub.toMillis ? b.pub.toMillis() : b.pub) > 0)) throw new Error("公开以后才能打赏");
        if (b.uid === user.uid) throw new Error("不能给自己打赏");
        const author = F.doc(db, "players", b.uid);
        const me = (await tx.get(mine)).data() || {};
        const have = Number.isSafeInteger(me.crystals) ? me.crystals : 0;
        if (have < amount) throw new Error("源晶不足");
        tx.set(mine, { crystals: have - amount, sentTip: { to: b.uid, id: tipRef.id, book: bookId } }, { merge: true });
        tx.set(author, { crystals: F.increment(amount), tipId: tipRef.id }, { merge: true }); /* 不能先读作者的存档：规则只让本人读，读了整笔就被拒。跟好友送源晶一样直接加 */
        tx.set(tipRef, { from: user.uid, name, amount, note, at: F.serverTimestamp() });
        return have - amount;
      });
      this.syncProfile().catch(() => {});
      return { ok: true, left };
    },
    // ---------- 竞技场联机（Realtime Database） ----------
    // 匹配：排队找一个也在匹配的人。等的人当房主，后来的人加入。返回 { promise（匹配到了给出连接）, cancel }
    arenaMatch(key = "pt_single", cfg = null) { // key：同一种设置（场地 + 模式）的人才会配到一起
      const api = this; let cancelled = false, conn = null, D, rdb, qRef, beat = null;
      const promise = (async () => {
        if (!user) throw new Error("先登录才能匹配");
        if (!firebaseConfig.databaseURL) throw new Error("联机服务器还没开（要在 Firebase 打开 Realtime Database，见部署说明第四步）");
        D = await import(FB("database")); rdb = D.getDatabase(app); qRef = D.ref(rdb, "match/waiting/" + key);
        const mine = String(Math.floor(100000 + Math.random() * 900000));
        let joinCode = null;
        await D.runTransaction(qRef, (cur) => {
          if (cur && cur.uid !== user.uid && Date.now() - cur.t < 60000) { joinCode = cur.code; return null; } // 有人在等：把他从队里拿走，我去加入
          joinCode = null; return { code: mine, uid: user.uid, name: user.name, t: Date.now() };          // 没人等：我来等
        });
        if (cancelled) throw new Error("已取消");
        if (joinCode) { conn = await api.arenaOpen(joinCode); return conn; }
        D.onDisconnect(qRef).remove();
        conn = await api.arenaOpen(null, mine, cfg);
        // 还在等：每 20 秒刷新一下排队时间，别被后来的人当成过期的排队
        beat = setInterval(() => { if (cancelled) return clearInterval(beat); D.runTransaction(qRef, (cur) => (cur && cur.uid === user.uid ? { ...cur, t: Date.now() } : cur)).then((r) => { if (!r.snapshot.exists() || (r.snapshot.val() || {}).uid !== user.uid) clearInterval(beat); }).catch(() => {}); }, 20000);
        return conn;
      })();
      return { promise, cancel() { cancelled = true; clearInterval(beat); if (qRef) D.runTransaction(qRef, (cur) => (cur && cur.uid === user.uid ? null : cur)); if (conn) conn.close(); } };
    },
    async arenaOpen(code, preset, cfg) { // cfg：房主定的对战设置（场地、模式），加入的人照着用
      if (!user) throw new Error("先登录才能和好友对战");
      if (!firebaseConfig.databaseURL) throw new Error("还没开启 Realtime Database（见部署说明第四步）");
      const D = await import(FB("database"));
      const rdb = D.getDatabase(app);
      const host = !code;
      code = code || preset || String(Math.floor(100000 + Math.random() * 900000));
      const base = `arenas/${code}`;
      const me = { uid: user.uid, name: user.name };
      if (host) {
        await D.set(D.ref(rdb, base + "/meta"), { host: me, guest: null, t: D.serverTimestamp(), cfg: cfg || null });
        D.onDisconnect(D.ref(rdb, base)).remove();
      } else {
        const snap = await D.get(D.ref(rdb, base + "/meta"));
        if (!snap.exists()) throw new Error("没有这个房间号");
        const m = snap.val();
        if (m.host.uid === me.uid) throw new Error("不能加入自己开的房间");
        if (m.guest && m.guest.uid !== me.uid) throw new Error("房间已经满了");
        cfg = m.cfg || null;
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
          peerCb(peer, !peer); /* 对面断线，服务器把他从房间里拿掉了：也算走了，不用再等 10 秒 */
        }
      });
      const evRef = D.ref(rdb, base + "/ev/" + me.uid);
      const offEv = D.onChildAdded(evRef, (s) => { evCb(s.val()); D.remove(s.ref); });
      return {
        code, host, me, cfg,
        onPeer(cb) { peerCb = cb; if (peer) cb(peer); },
        onState(cb) { stCb = cb; }, onEvent(cb) { evCb = cb; },
        sendState(st) { D.set(D.ref(rdb, base + "/state/" + me.uid), st); },
        sendEvent(e) { if (peer) return D.push(D.ref(rdb, base + "/ev/" + peer.uid), e); }, /* 返回 Promise：投降 / 退出时等它发出去再关房间 */
        /* 我这边的网还通不通：写一格自己的状态，服务器收到了才算（5 秒没回话 = 断了）。对面没动静时用它分清是谁掉线 */
        alive() { return Promise.race([D.set(D.ref(rdb, base + "/state/" + me.uid + "/hb"), Date.now()).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 5000))]); },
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
      await F.setDoc(ref, { name: user.name, score, wave, time: F.serverTimestamp() }, { merge: true }); /* 合并：同一条里还有星夜滑翔的周分 */
      return true;
    },
    async topScores() {
      const q = F.query(F.collection(db, "scores"), F.orderBy("score", "desc"), F.limit(10));
      const snap = await F.getDocs(q);
      return snap.docs.map((d) => ({...d.data(),tune:undefined,maps:undefined,uid:d.id})).filter((r) => r.score > 0); /* 只玩过星夜滑翔的人 score 是 0，不算上榜 */
    },
    /* 站长改过的价格、数值、文字（tune.js）：存在站长自己那条 scores/{uid} 里，多一格 tune = { v 第几次改, j 全部改动的 JSON }。
       现有规则正好是「谁都能看，每人只能写自己那条」，所以玩家改不了，也不用去控制台发布新规则。
       站长是哪一条：users 里数字账号 = ADMIN_ID 的那个（规则保证别人注册不出这个号），查到以后记在本机，下次少查一回 */
    async watchTune(cb, onMaps) { /* onMaps：站长自己摆的地图（own-map.js），存在同一条里的 maps = { v, j }，顺手一起读到 */
      let id = user && user.isAdmin ? user.uid : null;
      if (!id) try { id = localStorage.getItem("msj_boss"); } catch (_) {}
      if (!id) {
        const s = await F.getDocs(F.query(F.collection(db, "users"), F.where("num", "==", ADMIN_ID), F.limit(1)));
        if (s.empty) return; id = s.docs[0].id;
        try { localStorage.setItem("msj_boss", id); } catch (_) {}
      }
      F.onSnapshot(F.doc(db, "scores", id), (s) => { if (!s.exists()) return; cb(tuneOf(s.data())); if (onMaps) onMaps((s.data().maps || {}).j); }, () => {}); /* 读不到就用默认的（或者上次记在本机的） */
    },
    /* changes：{ 全名: 新值，null = 恢复默认 }。只动这几项，别的设备刚改的别的项不会被盖掉。返回改完以后的全部 */
    async saveTune(changes) {
      if (!user || !user.isAdmin) throw new Error("只有站长能改");
      const ref = F.doc(db, "scores", user.uid), name = user.name;
      return F.runTransaction(db, async (tx) => {
        const old = (await tx.get(ref)).data() || {}, map = mergeTune(tuneOf(old), changes);
        tx.set(ref, { name, score: Number.isSafeInteger(old.score) ? old.score : 0, tune: { v: ((old.tune && old.tune.v) || 0) + 1, j: JSON.stringify(map) } }, { mergeFields: ["name", "score", "tune"] });
        return map;
      });
    },
    /* 站长的地图：整份一起存（最多十来张，几万个字）。规则同上：只能写自己那条 */
    async saveMaps(list) {
      if (!user || !user.isAdmin) throw new Error("只有站长能改");
      const ref = F.doc(db, "scores", user.uid), name = user.name, j = JSON.stringify(list);
      return F.runTransaction(db, async (tx) => { const old = (await tx.get(ref)).data() || {}; tx.set(ref, { name, score: Number.isSafeInteger(old.score) ? old.score : 0, maps: { v: ((old.maps && old.maps.v) || 0) + 1, j } }, { mergeFields: ["name", "score", "maps"] }); return j; });
    },
    /* 星夜滑翔本周最高分：和不死长夜共用 scores/{uid}，多一个 glide = { w20261221: 分数 }，只留这一周的。
       现有规则只要求 score 是整数，所以不用去控制台改规则；没打过不死长夜的人 score 先记 0 */
    async submitGlide(pts) {
      if (!user) return false;
      const ref = F.doc(db, "scores", user.uid), wk = weekKey(), name = user.name;
      return F.runTransaction(db, async (tx) => {
        const old = (await tx.get(ref)).data();
        if (old && old.glide && old.glide[wk] >= pts) return false;
        tx.set(ref, { name, score: (old && old.score) || 0, glide: { [wk]: pts } }, { mergeFields: ["name", "score", "glide"] });
        return true;
      });
    },
    async topGlide(n = 50) {
      const wk = weekKey();
      const snap = await F.getDocs(F.query(F.collection(db, "scores"), F.orderBy("glide." + wk, "desc"), F.limit(n)));
      return snap.docs.map((d) => ({ uid: d.id, name: d.data().name || "旅人", pts: d.data().glide[wk] }));
    },
    // 熟练度排行榜：每人一条 masboard/{uid} = { name, total, h: { 角色id: 熟练分 } }，只放满 10 级的角色
    async submitMastery(h, total) {
      if (!user) return;
      await F.setDoc(F.doc(db, "masboard", user.uid), { name: user.name, total, h });
    },
    async topMastery(hero, n = 50) {
      const key = hero ? "h." + hero : "total";
      const q = F.query(F.collection(db, "masboard"), F.orderBy(key, "desc"), F.limit(n));
      const snap = await F.getDocs(q);
      return snap.docs.map((d) => { const v = d.data(); return { uid: d.id, name: v.name, pts: hero ? (v.h || {})[hero] : v.total }; }).filter((r) => r.pts > 0);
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
  if (user && !user.num) user = null; // 旧版本留下的登录状态
  const listeners = new Set();
  const roomSubs = {};
  let pairSubs = [], mailSubs = [];
  const dmSubs = {};
  const emit = () => listeners.forEach((cb) => cb(user));
  const fire = (room) => (roomSubs[room] || []).forEach((cb) => cb(store.get("room_" + room, [])));
  const uid = () => Math.random().toString(36).slice(2, 10);

  return {
    ...demoBooks(store, () => user),
    mode: "demo",
    authKnown: Promise.resolve(), /* 演示模式的登录状态存在本机，马上就知道 */
    errText: (e) => (e && e.message) || "出错了",
    get user() { return user; },
    onAuth(cb) { listeners.add(cb); cb(user); return () => listeners.delete(cb); },
    async register(name, email, pw) {
      checkReg(name, email, pw);
      const users = store.get("users3", {});
      const all = Object.entries(users);
      if (all.some(([, u]) => u.name.toLowerCase() === name.toLowerCase())) throw new Error("这个名字已经有人用了");
      if (email && all.some(([, u]) => (u.email || "").toLowerCase() === email.toLowerCase())) throw new Error("这个邮箱已经注册过了");
      let num; do { num = randNum(); } while (users[num]);
      users[num] = { uid: uid(), name, email: email || "", pw };
      store.set("users3", users);
      user = { uid: users[num].uid, num, name, email: email || "", isAdmin: isAdminNum(num) };
      store.set("session", user); emit();
      return num;
    },
    async login(account, pw) {
      account = (account || "").trim();
      if (!account) throw new Error("填数字账号、名字或邮箱");
      if (!pw) throw new Error("要填密码");
      const users = store.get("users3", {});
      const a = account.toLowerCase();
      const hit = Object.entries(users).find(([num, u]) => num === account || u.name.toLowerCase() === a || (u.email && u.email.toLowerCase() === a));
      if (!hit) throw new Error("没有这个账号");
      const [num, u] = hit;
      if (u.pw !== pw) throw new Error("账号或密码不对");
      user = { uid: u.uid, num, name: u.name, email: u.email || "", isAdmin: isAdminNum(num) };
      store.set("session", user); emit();
    },
    async signOut() { user = null; store.set("session", null); emit(); },
    async rename(name) {
      if (!user) throw new Error("先登录");
      name = (name || "").trim(); checkName(name);
      if (name === user.name) return;
      const users = store.get("users3", {});
      if (Object.entries(users).some(([n, u]) => n !== user.num && u.name.toLowerCase() === name.toLowerCase())) throw new Error("这个名字已经有人用了");
      if (users[user.num]) { users[user.num].name = name; store.set("users3", users); }
      user = { ...user, name }; store.set("session", user); emit();
    },

    subscribeRoom(room, cb) {
      (roomSubs[room] = roomSubs[room] || []).push(cb);
      cb(store.get("room_" + room, []));
      return () => { roomSubs[room] = roomSubs[room].filter((f) => f !== cb); };
    },
    async send(room, text, extra) {
      if (!user) throw new Error("先登录");
      const list = store.get("room_" + room, []);
      const nc = extra && typeof extra.nc === "string" ? extra.nc : "";
      const fx = extra && typeof extra.fx === "string" ? extra.fx : "";
      list.push({ id: uid(), uid: user.uid, name: user.name, text, time: Date.now(), ...(nc && nc !== "plain" ? { nc } : {}), ...(fx && room === "tavern" && ["toast", "firework", "aurora"].includes(fx) ? { fx } : {}) });
      store.set("room_" + room, list.slice(-80)); fire(room);
    },
    async deleteMessage(room, id) {
      store.set("room_" + room, store.get("room_" + room, []).filter((m) => m.id !== id)); fire(room);
    },

    async loreOverrides() { return store.get("lore", {}); },
    async saveLore(id, data) { const l = store.get("lore", {}); l[id] = data; store.set("lore", l); },
    async deleteLore(id) { const l = store.get("lore", {}); l[id] = { deleted: true }; store.set("lore", l); },

    async getYoulingMemory(uid) { return user && user.uid === uid ? store.get("yl_mem_" + uid, null) : null; },
    async saveYoulingMemory(uid, mem) { if (user && user.uid === uid) store.set("yl_mem_" + uid, mem); },
    async forgetYoulingMemory(uid) { try { localStorage.removeItem("msj_yl_mem_" + uid); } catch (_) {} },
    async getPlayer() {
      if (!user) return null;
      return store.get("player_" + user.uid, { crystals: 0, owned: ["lenie"] });
    },
    async profile(uid){
      const entry=Object.entries(store.get("users3",{})).find(([,u])=>u.uid===uid);
      return {account:entry&&{name:entry[1].name,num:entry[0]},stats:publicStats(store.get("player_"+uid,{}))};
    },
    async editSync(fn) { if (!user) return null; const k = "cloud_" + user.uid, cur = store.get(k, {}), d = fn({ ...cur }); if (!d) return cur; const all = { ...cur, ...d }; for (const x in all) if (!all[x]) delete all[x]; store.set(k, all); return all; }, /* 说明见正式版那个 */
    async savePlayer(data) { if (!user) return; const d = { ...data }; if (!d.__keys) delete d.keys; delete d.__keys; delete d.quest; delete d.run; delete d.ny27; delete d.week; delete d.bookFav; store.set("player_" + user.uid, { ...store.get("player_" + user.uid, {}), ...d }); },
    async editPlayer(fn) { if (!user) return null; const k = "player_" + user.uid, cur = store.get(k, { crystals: 0, owned: ["lenie"] }), d = fn({ ...cur }); if (!d) return cur; const p = { ...cur, ...d }; store.set(k, p); return p; }, /* 说明见正式版那个 */
    async tipBook(bookId, amount, note) {
      if (!user) throw new Error("先登录");
      amount = Math.round(amount);
      if (![100, 500, 1000, 5000].includes(amount)) throw new Error("打赏档位不对");
      note = String(note || "").replace(/\s+/g, " ").trim().slice(0, 40);
      const books = store.get("books", {}), b = books[bookId];
      if (!b) throw new Error("这本书已经不在了");
      if (!b.pub) throw new Error("公开以后才能打赏");
      if (b.uid === user.uid) throw new Error("不能给自己打赏");
      const mine = store.get("player_" + user.uid, { crystals: 0, owned: ["lenie"] });
      const have = Number.isSafeInteger(mine.crystals) ? mine.crystals : 0;
      if (have < amount) throw new Error("源晶不足");
      const other = store.get("player_" + b.uid, { crystals: 0, owned: ["lenie"] });
      mine.crystals = have - amount;
      other.crystals = (Number.isSafeInteger(other.crystals) ? other.crystals : 0) + amount;
      store.set("player_" + user.uid, mine);
      store.set("player_" + b.uid, other);
      b.tips = Array.isArray(b.tips) ? b.tips : [];
      b.tips.unshift({ id: uid(), from: user.uid, name: user.name, amount, note, at: Date.now() });
      store.set("books", books);
      return { ok: true, left: mine.crystals };
    },
    watchPairs(next) {
      const fire = () => next(store.get("pairs", []).filter((r) => r.members.includes(user.uid)));
      (pairSubs.push(fire), fire());
      return () => { pairSubs = pairSubs.filter((f) => f !== fire); };
    },
    async invite(uid) {
      if (!user) throw new Error("先登录");
      if (user.uid === uid) throw Error("不能添加自己");
      const members = [user.uid, uid].sort(), id = members.join("_");
      const rows = store.get("pairs", []);
      if (rows.some((r) => r.id === id)) throw Error("已经申请过或已是好友");
      rows.push({ id, members, from: user.uid, state: "pending", at: Date.now() });
      store.set("pairs", rows); pairSubs.forEach((f) => f());
    },
    async respond(id, accept) {
      const rows = store.get("pairs", []), i = rows.findIndex((r) => r.id === id);
      if (i < 0) return;
      if (accept) rows[i] = { ...rows[i], state: "friends", at: Date.now() };
      else rows.splice(i, 1);
      store.set("pairs", rows); pairSubs.forEach((f) => f());
    },
    async identity(uid) {
      const hit = Object.entries(store.get("users3", {})).find(([, u]) => u.uid === uid);
      return { name: (hit && hit[1].name) || "旅人", num: hit ? hit[0] : "" };
    },
    watchChat(id, next) {
      const fire = () => next(store.get("dm_" + id, []));
      ((dmSubs[id] = dmSubs[id] || []).push(fire), fire());
      return () => { dmSubs[id] = (dmSubs[id] || []).filter((f) => f !== fire); };
    },
    async whisper(id, text) {
      if (!user) throw new Error("先登录");
      const list = store.get("dm_" + id, []);
      list.push({ from: user.uid, text, at: Date.now() });
      store.set("dm_" + id, list.slice(-80));
      const rows = store.get("pairs", []), r = rows.find((x) => x.id === id);
      if (r) { r.last = user.uid; r.at = Date.now(); store.set("pairs", rows); }
      (dmSubs[id] || []).forEach((f) => f()); pairSubs.forEach((f) => f());
    },
    async friendPost(to, pair, text, amount = 0, skin) {
      if (!user) throw new Error("先登录");
      if (to === user.uid || !Number.isSafeInteger(amount) || amount < 0) throw Error("赠送数量无效");
      const rows = store.get("pairs", []), r = rows.find((x) => x.id === pair);
      if (!r || r.state !== "friends" || !r.members.includes(user.uid) || !r.members.includes(to)) throw Error("好友关系已变化");
      const id = uid(), letter = { id, from: user.uid, pair, at: Date.now() };
      const paper = skin && typeof skin.paper === "string" ? skin.paper : "", wax = skin && typeof skin.wax === "string" ? skin.wax : "";
      if (paper && paper !== "plain") letter.paper = paper;
      if (wax && wax !== "plain") letter.wax = wax;
      if (amount) {
        const mine = store.get("player_" + user.uid, { crystals: 0, owned: ["lenie"] });
        const have = Number.isSafeInteger(mine.crystals) ? mine.crystals : 0;
        if (have < amount) throw Error("源晶不足");
        const other = store.get("player_" + to, { crystals: 0, owned: ["lenie"] });
        mine.crystals = have - amount;
        other.crystals = (Number.isSafeInteger(other.crystals) ? other.crystals : 0) + amount;
        store.set("player_" + user.uid, mine); store.set("player_" + to, other);
        letter.amount = amount;
      } else letter.text = text;
      const box = store.get("inbox_" + to, []);
      box.unshift(letter); store.set("inbox_" + to, box.slice(0, 50));
      mailSubs.forEach((f) => f.to === to && f.cb(store.get("inbox_" + to, [])));
    },
    watchLetters(next) {
      const pack = { to: user.uid, cb: next };
      mailSubs.push(pack); next(store.get("inbox_" + user.uid, []));
      return () => { mailSubs = mailSubs.filter((f) => f !== pack); };
    },
    async sendLetter(to, text) {
      if (!user || !user.isAdmin) throw new Error("仅站长可写信");
      const box = store.get("inbox_" + to, []);
      box.unshift({ id: uid(), text, at: Date.now() });
      store.set("inbox_" + to, box.slice(0, 50));
      mailSubs.forEach((f) => f.to === to && f.cb(store.get("inbox_" + to, [])));
    },
    async sendDawn(to, n, text = "") { /* 站长送曙光，跟正式版一样：不扣自己的，对方收到一封信 */
      if (!user || !user.isAdmin) throw new Error("只有站长能送");
      if (to === user.uid || !Number.isSafeInteger(n) || n < 1 || n > 9999) throw new Error("送的数量不对");
      const p = store.get("player_" + to, { crystals: 0, owned: ["lenie"] });
      store.set("player_" + to, { ...p, dawn: (p.dawn || 0) + n });
      const box = store.get("inbox_" + to, []);
      box.unshift({ id: uid(), dawn: n, ...(text ? { text } : {}), at: Date.now() });
      store.set("inbox_" + to, box.slice(0, 50));
      mailSubs.forEach((f) => f.to === to && f.cb(store.get("inbox_" + to, [])));
    },
    // 演示模式：同一台电脑开两个浏览器标签页就能互打（BroadcastChannel）
    // 演示模式的匹配：同一台电脑的两个标签页都点“匹配”，就会配到一起
    arenaMatch(key = "pt_single", cfg = null) {
      const api = this; let ch = null, done = false, conn = null;
      const myId = uid();
      const promise = new Promise((res, rej) => {
        if (typeof BroadcastChannel === "undefined") return rej(new Error("这个浏览器不支持演示联机"));
        ch = new BroadcastChannel("mizpah-match-" + key);
        const seek = () => !done && ch.postMessage({ t: "seek", id: myId });
        ch.onmessage = async ({ data: m }) => {
          if (done || m.id === myId) return;
          if (m.t === "seek" && myId < m.id) { // id 小的当房主
            done = true; try { conn = await api.arenaOpen(null, null, cfg); ch.postMessage({ t: "room", id: myId, to: m.id, code: conn.code }); res(conn); } catch (e) { rej(e); }
          } else if (m.t === "room" && m.to === myId) {
            done = true; try { conn = await api.arenaOpen(m.code); res(conn); } catch (e) { rej(e); }
          }
        };
        seek(); const iv = setInterval(() => { if (done) clearInterval(iv); else seek(); }, 800);
      });
      return { promise, cancel() { done = true; ch && ch.close(); conn && conn.close(); } };
    },
    async arenaOpen(code, preset, cfg) {
      if (typeof BroadcastChannel === "undefined") throw new Error("这个浏览器不支持演示联机");
      const host = !code;
      code = code || String(Math.floor(100000 + Math.random() * 900000));
      const tabId = uid(); /* 每次进房间现取一个。以前记在 sessionStorage，浏览器「复制标签页」会连它一起复制，两边一样就都把对方当成自己、配不上 */
      const me = { uid: tabId, name: ((user && user.name) || "旅人") + (host ? "" : "·二号") };
      const ch = new BroadcastChannel("mizpah-arena-" + code);
      let peer = null, stCb = () => {}, evCb = () => {}, peerCb = () => {};
      const post = (m) => ch.postMessage({ ...m, from: me.uid });
      ch.onmessage = ({ data: m }) => {
        if (m.from === me.uid) return;
        if (m.t === "join" && host && !peer) { peer = { uid: m.from, name: m.name }; post({ t: "ack", name: me.name, cfg: cfg || null }); peerCb(peer); }
        else if (m.t === "ack" && !host && !peer) { peer = { uid: m.from, name: m.name }; cfg = m.cfg || null; peerCb(peer); }
        else if (m.t === "state" && peer && m.from === peer.uid) stCb(m.s);
        else if (m.t === "ev" && peer && m.from === peer.uid) evCb(m.e);
        else if (m.t === "leave" && peer && m.from === peer.uid) { peer = null; peerCb(null, true); }
      };
      if (!host) {
        post({ t: "join", name: me.name });
        await new Promise((res, rej) => { const t0 = Date.now(); (function wait() { if (peer) return res(); if (Date.now() - t0 > 2500) return rej(new Error("没找到这个房间（演示模式只能在同一台电脑的另一个标签页里开房）")); setTimeout(wait, 100); })(); });
      }
      return {
        code, host, me, get cfg() { return cfg; },
        onPeer(cb) { peerCb = cb; if (peer) cb(peer); },
        onState(cb) { stCb = cb; }, onEvent(cb) { evCb = cb; },
        sendState(st) { post({ t: "state", s: st }); },
        sendEvent(e) { post({ t: "ev", e }); },
        alive: () => Promise.resolve(true),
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
      return Object.entries(store.get("scores", {})).map(([uid,d])=>({...d,uid})).sort((a, b) => b.score - a.score).slice(0, 10);
    },
    async watchTune(cb, onMaps) {
      const send = () => { const t = store.get("tune", null); if (t) cb(tuneOf({ tune: t })); }, maps = () => { const t = store.get("maps", null); if (t && onMaps) onMaps(t.j); };
      send(); maps(); addEventListener("storage", (e) => { if (e.key === "msj_tune") send(); if (e.key === "msj_maps") maps(); });
    },
    async saveMaps(list) { if (!user || !user.isAdmin) throw new Error("只有站长能改"); const t = store.get("maps", null), j = JSON.stringify(list); store.set("maps", { v: ((t && t.v) || 0) + 1, j }); return j; },
    async saveTune(changes) {
      if (!user || !user.isAdmin) throw new Error("只有站长能改");
      const t = store.get("tune", null), map = mergeTune(tuneOf({ tune: t }), changes);
      store.set("tune", { v: ((t && t.v) || 0) + 1, j: JSON.stringify(map) }); return map;
    },
    async submitGlide(pts) {
      if (!user) return false;
      const s = store.get("glide", {}), wk = weekKey(), old = s[user.uid];
      if (old && old.wk === wk && old.pts >= pts) return false;
      s[user.uid] = { name: user.name, wk, pts }; store.set("glide", s); return true;
    },
    async topGlide(n = 50) {
      const wk = weekKey();
      return Object.entries(store.get("glide", {})).filter(([, v]) => v.wk === wk).map(([uid, v]) => ({ uid, name: v.name, pts: v.pts })).sort((a, b) => b.pts - a.pts).slice(0, n);
    },
    async submitMastery(h, total) { if (!user) return; const b = store.get("masboard", {}); b[user.uid] = { name: user.name, total, h }; store.set("masboard", b); },
    async topMastery(hero, n = 50) {
      return Object.entries(store.get("masboard", {})).map(([uid, v]) => ({ uid, name: v.name, pts: hero ? (v.h || {})[hero] : v.total })).filter((r) => r.pts > 0).sort((a, b) => b.pts - a.pts).slice(0, n);
    }
  };
}

/* 不等后端就能先把页面画出来：先给一个“还没连上”的替身 api（没登录、mode = "loading"），
   Firebase 从 gstatic 下完后自动换成真的。第一次打开网站时 Firebase 要下好几百 KB，以前要等它下完才画页面，手机上会空白好几秒甚至一直空白，刷新（有缓存）才好。
   ready：真后端准备好时 resolve。替身期间调用的方法会排队，等真后端好了再执行。 */
export function startBackend() {
  let real = null;
  const subs = new Map(); /* 替身期间登记的 onAuth：真后端好了转过去 */
  const ready = createBackend().then((r) => { real = r; subs.forEach((box, cb) => { if (!box.dead) box.off = r.onAuth(cb); }); subs.clear(); return r; });
  /* 同步返回对象的方法（订阅聊天、匹配）：先给一个能取消的壳，真后端好了再接上 */
  const later = (name, wrap) => (...a) => {
    if (real) return real[name](...a);
    let inner = null, dead = false;
    const p = ready.then((r) => { if (dead) return; inner = r[name](...a); return inner; });
    return wrap(p, () => { dead = true; if (inner) (typeof inner === "function" ? inner() : inner.cancel && inner.cancel()); });
  };
  let authSettled = false;
  const authKnown = ready.then((r) => r.authKnown).then(() => { authSettled = true; });
  const local = {
    ready,
    authKnown, /* 知道登没登录了（见 makeFirebase 里的说明） */
    get authSettled() { return authSettled; },
    get user() { return real ? real.user : null; },
    get mode() { return real ? real.mode : "loading"; },
    errText: (e) => (real ? real.errText(e) : (e && e.message) || "出错了"),
    onAuth(cb) {
      if (real) return real.onAuth(cb);
      const box = { off: null, dead: false }; subs.set(cb, box); cb(null);
      return () => { box.dead = true; subs.delete(cb); box.off && box.off(); };
    },
    subscribeRoom: later("subscribeRoom", (p, stop) => stop),
    arenaMatch: later("arenaMatch", (p, stop) => ({ promise: p.then((m) => m && m.promise), cancel: stop }))
  };
  return new Proxy(local, {
    get(t, k) {
      if (k in t) return Reflect.get(t, k);
      if (typeof k !== "string" || k === "then") return undefined; /* 别让 await 把它当 Promise */
      if (real) { const v = real[k]; return typeof v === "function" ? v.bind(real) : v; }
      return (...a) => ready.then((r) => r[k](...a));
    }
  });
}

export async function createBackend() {
  if (isConfigured()) {
    try { return await makeFirebase(); }
    catch (e) { console.error("Firebase 加载失败，改用演示模式", e); }
  }
  return makeDemo();
}

