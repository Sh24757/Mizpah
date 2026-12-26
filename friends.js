import {h,toast,modal,fmtTime} from "./util.js?v=1798300878";
import {avatar} from "./profile.js?v=1798300878";
import {mailPicker,refreshSocial} from "./social.js?v=1798300878";

let rows=[],owner,off,ready=false,problem=false,version=0,active="";
const listeners=new Set(),names=new Map();
const peer=r=>r.members.find(u=>u!==owner);
const find=uid=>rows.find(r=>peer(r)===uid);
const stamp=r=>{const t=r&&r.at;return t==null?0:typeof t==="number"?t:t.toMillis?t.toMillis():0};
function unread(r){
  if(r.state==="pending")return r.from!==owner;
  if(r.last!==peer(r)||active===r.id)return false;
  try{return stamp(r)>Number(localStorage.getItem("dm:"+owner+":"+r.id)||0)}catch{return false}
}
export function friendBadge(){
  document.querySelectorAll('.nav [href="#friends"]').forEach(a=>a.classList.toggle("social-dot",rows.some(unread)));
  document.querySelector(".nav-more-btn")?.classList.toggle("social-dot",rows.some(unread)); /* 好友收在「更多」里，按钮上也要亮红点 */
}
function redraw(){
  friendBadge();
  for(const item of listeners){if(item[0].isConnected)item[1]();else listeners.delete(item)}
}
/* 好友的名字和数字账号记在这台手机上（只记这两样），下次打开好友页先用记下的马上显示，服务器读回来有变化再换，
   不用每个好友都等一次服务器 */
const nameKey=()=>"msj_names_"+owner;
function cachedName(uid){try{return JSON.parse(localStorage.getItem(nameKey())||"{}")[uid]||null}catch{return null}}
function rememberName(uid,v){
  try{
    const m=JSON.parse(localStorage.getItem(nameKey())||"{}"),o=m[uid];
    if(o&&o.name===v.name&&o.num===v.num)return;
    delete m[uid];m[uid]={name:v.name,num:v.num};
    const ks=Object.keys(m);if(ks.length>200)delete m[ks[0]];
    localStorage.setItem(nameKey(),JSON.stringify(m));
  }catch{}
}
function bind(el,draw){const item=[el,draw];listeners.add(item);draw();return ()=>listeners.delete(item)}
export function watchFriends(api){
  if(off&&owner===api.user?.uid&&!problem)return;
  off?.();off=null;const v=++version;
  rows=[];owner=api.user?.uid;active="";ready=false;problem=false;names.clear();listeners.clear();friendBadge();
  if(!owner||(api.mode!=="firebase"&&api.mode!=="demo"))return;
  off=api.watchPairs(list=>{
    if(v!==version)return;
    ready=true;rows=list.sort((a,b)=>stamp(b)-stamp(a));redraw();
  },()=>{if(v===version){problem=true;rows=[];redraw()}});
}
function action(label,fn){
  const b=h("button",{class:"btn small"},label);
  b.onclick=async()=>{
    if(b.disabled)return;
    b.disabled=true;
    try{await fn()}catch(e){toast(e.code?"操作失败，请检查好友关系、网络和权限":e.message)}
    finally{b.disabled=false}
  };
  return b;
}
function write(api,r,name,gift){
  const uid=peer(r),sender=owner;
  const input=gift?h("input",{inputmode:"numeric",placeholder:"输入正整数",maxlength:15}):
    h("textarea",{rows:5,maxlength:500,placeholder:"写一封信…"});
  const picker=gift?null:mailPicker(api);
  const send=action(gift?"确认赠送":"寄出",async()=>{
    const value=input.value.trim();
    if(!value||gift&&!/^[1-9]\d{0,14}$/.test(value))return toast(gift?"请输入正整数":"请填写内容");
    if(sender!==owner||find(uid)?.state!=="friends")return toast("好友关系已变化");
    if(gift&&!confirm("确认给 "+name+" 赠送 "+value+" 源晶？到账后无法撤回。"))return;
    if(!gift)await refreshSocial(api);
    await api.friendPost(uid,r.id,gift?"":value,gift?Number(value):0,gift?null:picker.sel());
    close();toast(gift?"已赠送 "+value+" 源晶":"信已寄出");
  });
  const hint=h("p",{class:"muted"},gift?"正在读取余额…":"对方将在站内邮箱收到来信。可选用已解锁的信纸和火漆。");
  const close=modal(h("h3",{},(gift?"赠送源晶给 ":"写信给 ")+name),hint,input,picker&&picker.el,
    h("div",{class:"row"},send,action("取消",()=>close())));
  if(gift)api.getPlayer().then(p=>hint.textContent="可用源晶 ◆ "+p.crystals).catch(()=>hint.textContent="余额暂不可用");
  input.focus();
}
function controls(api,uid,name){
  const r=find(uid);
  if(problem)return ["好友服务暂未连接"];
  if(!ready)return ["读取好友关系…"];
  if(!r)return [action("＋ 加好友",async()=>{await api.invite(uid);toast("已发送好友申请")})];
  if(r.state==="pending")return r.from===owner?["等待同意",action("撤回",()=>api.respond(r.id,false))]:
    [action("同意",()=>api.respond(r.id,true)),action("拒绝",()=>api.respond(r.id,false))];
  return [h("a",{class:"btn small solid",href:"#dm-"+uid,onclick:()=>{
    if(location.hash==="#dm-"+uid)document.querySelectorAll(".modal-back").forEach(m=>m.remove());
  }},unread(r)?"● 私聊":"私聊"),
    action("写信",()=>write(api,r,name,false)),action("送源晶",()=>write(api,r,name,true)),
    action("解除好友",()=>confirm("确认解除与 "+name+" 的好友关系？")&&api.respond(r.id,false))];
}
export function friendPanel(api,uid,name){
  const el=h("div",{class:"row friend-tools"});
  const release=bind(el,()=>el.replaceChildren(...controls(api,uid,name)));
  const observer=new MutationObserver(()=>{if(!el.isConnected){release();observer.disconnect()}});
  observer.observe(document.body,{childList:true,subtree:true});
  return el;
}
export function friendsPage(api,root){
  const box=h("div",{class:"lore-inbox"});
  root.append(h("h2",{},"好友"),h("p",{class:"muted"},"点聊天、排行榜或真人战绩里的头像就能申请好友。"),box);
  return bind(box,()=>{
    box.replaceChildren();
    if(problem||!ready||!rows.length){
      box.append(h("p",{class:"card"},problem?"好友服务暂未连接，请检查网络和 Firestore 规则。":ready?"暂无好友或申请。":"读取中…"));return;
    }
    for(const [title,list] of [["收到的申请",rows.filter(r=>r.state==="pending"&&r.from!==owner)],["好友",rows.filter(r=>r.state==="friends")],["已发出的申请",rows.filter(r=>r.state==="pending"&&r.from===owner)]]){
      if(!list.length)continue;
      box.append(h("h3",{},title+" · "+list.length));
      for(const r of list){
        const uid=peer(r),card=h("section",{class:"card"},"读取中…");
        box.append(card);
        if(!names.has(uid))names.set(uid,api.identity(uid).then(v=>(rememberName(uid,v),v)).catch(()=>cachedName(uid)||({name:"旅人",num:""})));
        const fill=({name,num})=>{
          if(!card.isConnected)return;
          card.replaceChildren(h("div",{class:"row"},avatar(api,uid,name),h("b",{},name),h("small",{class:"muted"},num)),
            h("div",{class:"row friend-tools"},...controls(api,uid,name)));
        };
        const early=cachedName(uid);
        if(early)fill(early);
        names.get(uid).then(v=>{if(!early||early.name!==v.name||early.num!==v.num)fill(v)});
      }
    }
  });
}
export function chatPage(api,root,uid){
  const box=h("section",{class:"card"}),msgs=h("div",{class:"msgs private-msgs"});
  const input=h("input",{maxlength:500,placeholder:"发一条私信…",enterkeyhint:"send"});
  const title=h("h3",{},"好友私聊");
  root.append(h("a",{class:"btn small",href:"#friends"},"← 我的好友"),title,box);
  let stop,sending=false;
  const send=action("发送",async()=>{
    const text=input.value.trim(),r=find(uid);
    if(!text||sending||r?.state!=="friends")return;
    sending=true;
    try{await api.whisper(r.id,text);if(input.value.trim()===text)input.value="";input.focus()}finally{sending=false}
  });
  input.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)send.click()};
  const unbind=bind(box,()=>{
    const r=find(uid);
    if(r?.state!=="friends"){
      stop?.();stop=null;active="";box.textContent=problem?"连接失败":ready?"成为好友后才能私聊。":"正在连接…";return;
    }
    if(stop)return;
    active=r.id;
    api.identity(uid).then(u=>title.replaceChildren(avatar(api,uid,u.name)," "+u.name)).catch(()=>{});
    box.replaceChildren(msgs,h("div",{class:"composer"},input,send));
    stop=api.watchChat(r.id,list=>{
      if(active!==r.id||find(uid)?.state!=="friends")return;
      msgs.replaceChildren(...list.map(m=>h("div",{class:"msg"+(m.from===owner?" me":"")},
        h("small",{class:"muted"},stamp(m)?fmtTime(stamp(m)):"发送中"),h("div",{class:"bubble"},m.text))));
      if(!list.length)msgs.textContent="还没有聊天记录，打个招呼吧。";
      msgs.scrollTop=msgs.scrollHeight;
      try{localStorage.setItem("dm:"+owner+":"+r.id,Math.max(0,...list.map(stamp)))}catch{}
      friendBadge();
    },()=>msgs.textContent="无法读取私聊，请检查好友关系。");
  });
  return ()=>{unbind();stop?.();active="";friendBadge()};
}
