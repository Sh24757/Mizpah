import {friendPanel} from "./friends.js?v=1798695105";
import {openHeroCard} from "./hero-card.js?v=1798695105";
import {masTitle} from "./progress.js?v=1798695105";
import {h,modal,toast} from "./util.js?v=1798695105";
import {giveDawn} from "./dawn.js?v=1798695105";
import {CHARACTERS,DAWN} from "./characters.js?v=1798695105";
import {SKIN_INFO,allSkinsFor,heroOwnedIn} from "./skins.js?v=1798695105";
import {ADMIN_ID} from "./firebase-config.js?v=1798695105";
import {applyCardLook,nameClass,publicLooks} from "./looks.js?v=1798695105";
import {publicWish,titleOf,relicOf,wishIcon} from "./wish.js?v=1798695105";

function seal(uid,name){
  const hue=Array.from(uid).reduce((n,c)=>(n*31+c.codePointAt(0))%360,0);
  return h("span",{class:"seal",style:"--h:"+hue},Array.from(name||"旅")[0]);
}
export function avatar(api,uid,name){
  if(!uid||typeof uid!=="string"||uid.includes("/"))return null;
  return h("button",{class:"profile-btn",type:"button","aria-label":"查看"+name+"的资料",
    onclick:e=>{e.preventDefault();e.stopPropagation();openProfile(api,uid,name)}},seal(uid,name));
}
function compose(api,uid,name){
  const input=h("textarea",{maxlength:500,rows:6,placeholder:"写下要告诉这位玩家的话…"});
  const send=h("button",{class:"btn solid"},"寄出");
  const close=modal(h("h3",{},"致 "+name),input,h("div",{class:"row"},send,
    h("button",{class:"btn",onclick:()=>close()},"取消")));
  send.onclick=async()=>{
    const text=input.value.trim();
    if(!text)return toast("请先填写信件内容");
    send.disabled=true;
    try{await api.sendLetter(uid,text);close();toast("信已寄出")}
    catch{send.disabled=false;toast("寄送失败，请检查网络和站内信规则")}
  };
  input.focus();
}
export async function openProfile(api,uid,name){
  if(!api.user)return toast("登录后查看玩家资料");
  const viewer=api.user.uid;
  const body=h("div",{class:"profile-body"},"正在读取资料…");
  const close=modal(body,h("button",{class:"btn small",onclick:()=>close()},"关闭"));
  try{
    const {account,stats}=await api.profile(uid);
    if(api.user?.uid!==viewer)return close();
    if(!account)throw Error();
    name=account.name||name;
    const looks=publicLooks(stats||{});
    const wish=publicWish(stats||{});
    const title=wish.tt&&titleOf(wish.tt);
    const cab=(wish.cab||[]).map(id=>relicOf(id)).filter(Boolean);
    const card=h("div",{class:"profile-card look-card","data-frame":looks.cf,"data-bg":looks.cb},
      h("div",{class:"profile-head look-card-in"},seal(uid,name),h("div",{},
        h("strong",{class:nameClass(looks.nc)||null},name),
        title?h("div",{class:"wish-title-tag",text:title.name}):null,
        h("div",{class:"muted"},"账号 · "+account.num))),
      cab.length?h("div",{class:"wish-cab profile-cab"},cab.map(item=>h("span",{class:"wish-cab-item",title:item.name},wishIcon(item.id),h("small",{text:item.name})))):null);
    applyCardLook(card,stats||{});
    body.replaceChildren(...[card,
      viewer===uid?h("a",{class:"btn small",href:"#looks",onclick:()=>close()},"名片与装扮"):null,
      viewer===uid?h("a",{class:"btn small",href:"#wish",onclick:()=>close()},"星愿与陈列柜"):null,
      viewer!==uid&&(api.mode==="firebase"||api.mode==="demo")&&api.invite?friendPanel(api,uid,name):null,
      api.user.isAdmin&&viewer!==uid&&(api.mode==="firebase"||api.mode==="demo")?
        h("div",{class:"row"},h("button",{class:"btn small",onclick:()=>compose(api,uid,name)},"✉ 以站长身份写信"),
          h("button",{class:"btn small",onclick:()=>giveDawn(api,uid,name)},DAWN.icon+" 送"+DAWN.name)):null].filter(Boolean));
    if(!stats){body.append(h("p",{class:"muted"},"资料尚未同步，暂时看不到战绩和收藏。"));return}
    const admin=account.num===ADMIN_ID;
    const heroes=CHARACTERS.filter(c=>heroOwnedIn(stats,c,admin));
    const skins=CHARACTERS.flatMap(c=>allSkinsFor(c,admin).filter(k=>k!=="classic"&&
      (admin||stats.skins?.includes(c.id+":"+k))).map(k=>c.name+" · "+SKIN_INFO[k].name));
    const group=(label,items)=>h("details",{},h("summary",{},label+" · "+items.length),
      h("div",{class:"collection"},items.length?items.map(t=>h("span",{},t)):"暂无收藏"));
    body.append(h("div",{class:"profile-counts"},
      [["账号等级",stats.lv||1],["连续登录",stats.ls||0],["上线天数",stats.ld||0],...(api.user.isAdmin?[["当前连胜",stats.streak]]:[]),/* 连胜只算竞技场，竞技场现在只有站长能进 */["角色",heroes.length],["皮肤",skins.length],["源晶",stats.crystals]]
      .map(([label,n])=>h("div",{},h("b",{},Number(n||0).toLocaleString()),label))),
      stats.mas&&Object.keys(stats.mas).length?group("修行称号",Object.entries(stats.mas).sort((a,b)=>b[1]-a[1]).map(([id,l])=>{const c=CHARACTERS.find(x=>x.id===id);return c?`${c.name} · ${masTitle(l).name} Lv${l}`:null}).filter(Boolean)):"",
      h("details",{},h("summary",{},"角色 · "+heroes.length),h("div",{class:"collection"},heroes.length?heroes.map(c=>{const l=stats.mas&&stats.mas[c.id];
        return h("button",{class:"hero-chip",onclick:()=>openHeroCard(c,l||0)},c.name+(l?` · Lv${l}`:""))}):"暂无收藏")),
      group("皮肤",skins),
      h("small",{class:"muted"},(api.user.isAdmin?"连胜按竞技场战绩计算，含人机。":"")+"皮肤不含经典款。"));
  }catch{body.replaceChildren("暂时无法读取玩家资料，请稍后重试。")}
}
