import {avatar} from "./profile.js?v=1798694560";
import { newsUnread, newsLetters } from "./news.js?v=1798694560";
import {h,toast} from "./util.js?v=1798694560";
import {DAWN} from "./characters.js?v=1798694560";
import {letterCard} from "./social.js?v=1798694560";

const labels={pending:"等待审批",approved:"已同意",denied:"已拒绝",revoked:"已撤销"};
const day=86400000;
const stamp=m=>{const t=m&&m.at;return t==null?0:typeof t==="number"?t:t.toMillis?t.toMillis():0};
const link=(href,text)=>h("a",{class:"btn small",href},text);
const card=(title,...body)=>h("section",{class:"card lore-letter"},h("h3",{},title),...body);

export function createMailbox(api,redraw){
  let direct=[],stopDirect,lastRead="",unavailable=false;
  let kept=null; /* 读好的百科：同一个账号十分钟内换页（总页、条目、时代来回点）不重读，重读一次要读一百多个文档。换账号、撤权、连不上就扔掉 */
  const readKey=()=>"msj_letters_"+owner;
  let owner,stop,letters=null,failed=false,epoch=0,seen="";
  const mine=()=>letters?.[0];
  const admin=()=>api.mode==="firebase" && api.user?.isAdmin===true;
  const receipt=()=>mine() ? mine().status+"-"+stamp(mine()) : "";
  const key=()=> "msj_lore_read_"+api.user.uid;
  const allowed=()=>api.mode==="firebase" && !!api.user && (admin() ||
    (owner===api.user.uid && mine()?.uid===owner && mine().status==="approved"));
  function badge(){
    const b=document.querySelector("#lore-post");
    if(!b || !api.user)return;
    const count=(admin()?(letters?.filter(m=>m.status==="pending").length||0):
      (mine() && mine().status!=="pending" && receipt()!==seen ? 1:0))
      + (direct.length && direct[0].id!==lastRead ? 1:0)
      + newsUnread(api); /* 站长公告没看过的 */
    b.classList.toggle("has-mail",!!count);
    b.setAttribute("aria-label",count?"站内邮箱，有 "+"未读来信":"站内邮箱");
  }
  function listen(){
    const u=api.user;
    if(owner===u?.uid && (stop || stopDirect) && !failed){badge();return}
    const current=++epoch;
    stopDirect?.();stopDirect=null;direct=[];lastRead="";unavailable=false;kept=null;
    stop?.();stop=null;letters=null;owner=u?.uid;failed=false;seen="";
    if(!u)return;
    try{seen=localStorage.getItem(key())||""}catch{}
    const receive=(items,error=false)=>{
      if(current!==epoch||api.user?.uid!==owner)return;
      const prev=allowed();
      letters=items;failed=error;badge();
      if(!allowed())kept=null;
      redraw(prev!==allowed());
    };
    if(api.watchLetters){
      try{lastRead=localStorage.getItem(readKey())||""}catch{}
      const update=(rows,error=false)=>{
        if(epoch!==current||api.user?.uid!==owner)return;
        if(rows[0]?.amount&&rows[0].id!==direct[0]?.id)api.syncProfile?.().catch(()=>{});
        direct=rows;unavailable=error;badge();redraw(false);
      };
      stopDirect=api.watchLetters(rows=>update(rows),()=>update([],true));
    }
    if(api.mode==="firebase"&&api.watchLoreMail)stop=api.watchLoreMail(rows=>receive(rows),()=>receive(null,true));
  }
  function action(label,fn,solid=false,confirmation="已提交"){
    const b=h("button",{class:"btn small"+(solid?" solid":"")},label);
    b.onclick=async()=>{
      if(b.disabled)return;
      b.disabled=true;
      try{await fn();toast(confirmation);b.disabled=false}catch(e){toast(api.errText(e));b.disabled=false}
    };
    return b;
  }
  function settings(){
    return card("站内信暂未连接",
      h("p",{},"请检查网络。首次启用需要先在 Firebase 发布百科审批规则，发布后刷新页面。"),
      link("https://console.firebase.google.com/project/mizpah-c5063/firestore/rules","打开 Firestore 规则"),
      link("./firestore.rules","查看仓库规则"),
      action("复制百科规则片段",async()=>{
        const response=await fetch("./firestore.rules",{cache:"no-store"});
        const text=await response.text();
        const start=text.indexOf("    // 百科权限"),end=text.indexOf("    // 玩家名片",start);
        if(!response.ok||start<0||end<=start)throw Error("请打开仓库规则手动复制");
        await navigator.clipboard.writeText(text.slice(start,end));
      },false,"已复制，请替换原来的世界观规则块"),
      h("p",{class:"muted"},"用此片段替换旧的 match /lore/{id} 整段。保留其他规则，发布后刷新，再进百科导入文件。"));
  }
  function inbox(){
    if(api.mode!=="firebase"&&api.mode!=="demo")return approval();
    if(direct.length){
      lastRead=direct[0].id;
      try{localStorage.setItem(readKey(),lastRead)}catch{}
      badge();
    }
    const news=api.mode==="firebase"?newsLetters(api,badge):null; /* 站长公告：一封一行，点开才算看过 */
    const reply=admin()||mine()&&mine().status!=="pending";
    return h("div",{class:"lore-inbox"},
      h("h2",{},"站内邮箱"),link("#friends","我的好友"),h("p",{class:"muted"},"收件箱 · 最近 50 封来信与百科申请动态"),
      unavailable?card("来信暂未连接","百科审批通知仍在下方显示。"):null,
      news,
      !unavailable&&!reply&&!direct.length&&!news&&(api.mode!=="firebase"||letters)?
        card("✉　暂无邮件","信箱里还没有来信。有新消息时，顶栏邮箱会亮起红点。"):null,
      direct.map(d=>{
        const gift=!d.from&&d.dawn; /* 站长送的曙光（只有站长写得进来，规则卡着） */
        const title=h("span",{},d.from?"好友来信":gift?"站长赠礼":"站长来信");
        if(d.from)api.identity(d.from).then(u=>title.replaceChildren(avatar(api,d.from,u.name)," "+u.name+" · "+(d.amount?"好友赠礼":"好友来信"))).catch(()=>{});
        return letterCard(d,title,h("small",{class:"muted"},new Date(stamp(d)).toLocaleString()),
          gift?h("p",{class:"mail-dawn"},DAWN.icon+" "+gift+" 个"+DAWN.name+"已到账"):null,
          gift&&!d.text?null:h("p",{style:"white-space:pre-wrap;overflow-wrap:anywhere"},d.amount?"◆ "+d.amount+" 源晶已到账":d.text));
      }),
      api.mode==="firebase"?approval():null);
  }
  function approval(){
    if(api.mode!=="firebase")return card("百科暂不可用","需要连接正式账号服务，请稍后刷新。");
    if(failed)return admin()?settings():card("暂时无法连接站内邮箱","百科保持关闭，请稍后刷新。");
    if(!letters)return card("站内邮箱","正在连接，等待服务器确认…");
    if(!admin()){
      const m=mine();
      if(typeof location==="undefined"||location.hash==="#mail"){seen=receipt();try{localStorage.setItem(key(),seen)}catch{}}
      badge();
      if(m?.status==="approved")return card("站长已同意你的百科申请",link("#lore","进入百科"));
      if(m?.status==="pending")return card("百科申请已寄出","站长审核后，你会在这里收到结果。");
      const wait=stamp(m)+day-Date.now();
      return card(m?"百科访问 · "+labels[m.status]:"申请阅读百科",
        h("p",{},"站长会收到你的昵称和数字账号。同意后可进入百科，原有源晶解锁记录保留。"),
        m && wait>0?h("p",{},"可再次申请的时间："+new Date(stamp(m)+day).toLocaleString()):
          action("向站长发送申请",()=>api.requestLore(),true));
    }
    const sorted=letters.slice().sort((a,b)=>Number(b.status==="pending")-Number(a.status==="pending")||stamp(b)-stamp(a));
    const count=sorted.filter(m=>m.status==="pending").length;
    return h("div",{class:"lore-inbox"},
      h("p",{class:"muted"},"百科访问申请 · "+count+" 封待处理"),
      !sorted.length?card("暂无申请","新申请会在这里显示。"):null,
      sorted.map(m=>{
        const decide=status=>api.decideLore(m.uid,status);
        return card(h("span",{},avatar(api,m.uid,m.name)," ",m.name+" · "+m.num),
          h("p",{},labels[m.status]+"　"+new Date(stamp(m)).toLocaleString()),
          m.status==="pending"?h("div",{class:"row"},action("同意",()=>decide("approved"),true),action("拒绝",()=>decide("denied"))):
          m.status==="approved"?action("撤销访问",()=>decide("revoked")):null);
      }));
  }
  /* path：空 = 总页，era-xx = 一个时代，lore-xx = 一条设定 */
  async function open(view,path=""){
    if(!allowed()){kept=null;view.append(approval());return}
    const uid=api.user.uid;
    const active=()=>view.isConnected && api.user?.uid===uid && allowed();
    if(kept&&kept.uid===uid&&Date.now()-kept.at<600000){kept.book.show(view,path);return}
    view.append(card("百科","正在读取…"));
    /* 以前是一样一样排队：读完正文→下页面代码→读改动→读存档，每一步都要等一来一回。
       现在四样同时开始，等最慢的那一样就行 */
    const quiet=p=>(p.catch(()=>{}),p);
    const lorePage=quiet(import("./view-lore.js?v=1798694560"));
    const pre={overrides:quiet(api.loreOverrides()),me:api.getPlayer().catch(()=>null)};
    try{
      const book=await api.loreBook();
      if(!active())return;
      if(!book){
        if(!admin()){view.replaceChildren(card("百科整理中","站长还未完成导入。"));return}
        const input=h("input",{type:"file",accept:".json,application/json"});
        view.replaceChildren(card("首次启用 · 导入百科",
          h("p",{},"选择 Mizpah-Lore.json。只需导入一次，之前在线编辑的内容仍然保留。"),input,
          action("导入并打开",async()=>{
            const file=input.files[0];
            if(!file)throw Error("请先选择百科文件");
            const raw=await file.text();
            const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
            const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
            if(hash!=="1f630ea8926f703a203af0ec7beec95003f93669c445242826e9900be74839ed")throw Error("文件与原版百科不符");
            if(!active())return;
            await api.importBook(raw);
            if(active())await open(view,path);
          },true)));
        return;
      }
      const {openBook}=await lorePage;
      if(!active())return;
      const S=await openBook({api,pre},book);
      if(!active())return;
      kept={uid,at:Date.now(),book:S};
      S.show(view,path);
    }catch(e){
      if(active())view.replaceChildren(admin()?settings():card("百科暂不可用","请检查连接或前往站内邮箱查看授权。"));
    }
  }
  return {listen,badge,inbox,open,allowed};
}
