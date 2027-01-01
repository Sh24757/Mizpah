import { CHARACTERS, CLASS_OF, CLASS_INFO, DAWN, DODGE_ATK, canDodgeAtk, heroCost, wan, gemSay } from "./characters.js?v=1798840097";
import { SKIN_PRICE, SKIN_INFO, allSkinsFor, skinCost, dawnShop, questSkins, shelved } from "./skins.js?v=1798840097";
import { questSay, QUEST_INFO } from "./quests.js?v=1798840097";
import { SPELLS } from "./spells.js?v=1798840097";
import { ownOf } from "./talents.js?v=1798840097";
import { keysFor, keyName } from "./keybinds.js?v=1798840097";
import { ACTS, PEOPLE, LINKS, TOPICS, storyProgress, findPeople, findTopic, findLink, gate, dunnoAt } from "./youling-kb.js?v=1798840097";
import { STORY_OPEN } from "./switches.js?v=1798840097";
import { h } from "./util.js?v=1798840097";

/* 忧灵：站内向导。先问后台的 AI（智谱 GLM-4-Flash，经 Cloudflare Worker 转发，见下面「接 AI」一节）；
   接不上、超时、出错时，用下面这一套规则回答。规则是这样的：先把问题洗一遍（同义词、错别字），再按 RULES 的顺序找第一条对得上的；
   都对不上，就拿每条规则的 ex（例句）跟问题比像不像（字的两两组合重合多少），够像就按那条回答。
   世界观的事查 youling-kb.js，按玩家的剧情进度决定能说多少。说明见 开发说明.md 的「忧灵」一节。 */

const paths = {
  train:["去2D训练场","arena-train"], bot:["试试2D人机对决","arena-bot"], friends:["好友对战","arena-pvp"],
  game:["不死长夜","game"], lore:["翻开百科","lore"], story:["看西蒙的故事","story"],
  records:["查看战绩","arena-records"], mini:["挑个小游戏","mini"], login:["登录 / 注册","login"], chat:["进入聊天","chat"], settings:["打开设置","settings"],
  arena:["去竞技场","arena"], ninja:["试试2.5D人机对决","arena-ninja"],
  quest:["看今天的任务","quest"]
};
const home = ["第一次来","你是谁？","随便聊聊"];
const talk = ["你在担心什么？","讲个笑话","今天有点累"];
const more = ["为什么看不见你？","其他情灵呢？","喜灵是谁？"];
const play = ["怎么练招？","怎么赚源晶？","怎么和朋友玩？"];
const tips = {
  arena:["想找个肯站着挨打的对手？我替你问过了，木桩没意见。",play],
  game:["第一次过长夜？先选「普通」。打怪会攒天赋，满一格就能当场挑一个。",["怎么跳过一夜？","怎么过第五夜？","怎么赚源晶？"]],
  lore:["数到第六位就停了？……再数数。",more],
  story:["你读到哪儿了？算了，我忍住，免得说漏了结局。",["剧情从哪看？","西蒙是谁？","普利斯是谁？"]],
  mini:["只想歇一小会儿？那就挑个小游戏吧。",talk],
  quest:["今天的四个，做完记得回来领。……我怕你打着打着就忘了。",["五次天亮是什么？","怎么赚源晶？","怎么跳过一夜？"]]
};
const intro=["先别急着点开始。我是忧灵，路不熟可以问我。\n……路熟了，也可以来闲聊。",home];
const nextHero=["被动呢？","大招呢？","怎么操作？"];
const loreChips=["西蒙和凯里什么关系？","普利斯是谁？","六子是谁？"];

/* ---------- 私人信息：电话、邮箱、住址、证件号。看到就不用，也不往下处理 ---------- */
const PRIVATE = [
  ["邮箱", /[\w.+-]+@[\w-]+(\.[\w-]+)+/g],
  ["身份证号", /(?<![\d])\d{17}[\dXx](?![\d])|(?<![\d])\d{3}-\d{2}-\d{4}(?![\d])/g],
  ["电话号码", /(?<![\d])1[3-9]\d{9}(?![\d])|(?<![\d])(\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?![\d])|(?<![\d])\d{10,}(?![\d])/g],
  ["住址", /[一-龥A-Za-z]{1,12}(路|街|大道|巷|弄|胡同|村|小区)\s*\d{1,6}\s*(号|弄|栋|幢|单元|室)|\d{1,4}\s*(号楼|栋|单元)\s*\d{0,4}|(?<![\w])\d{1,6}\s+([A-Za-z]+\s+){1,4}(st|street|ave|avenue|rd|road|blvd|lane|ln|dr|drive|way|ct|court|pl|place)\b\.?|(我家住在|我家地址|家庭住址|我住在|住址是|地址是)\S{0,20}\d/gi],
];
export function privateKind(text){ for(const [kind,re] of PRIVATE){ re.lastIndex=0; if(re.test(text)) return kind; } return ""; }
/* 把私人信息换成 ●●●（聊天框里显示用） */
export function scrub(text){ let t=text; for(const [,re] of PRIVATE){ re.lastIndex=0; t=t.replace(re,"●●●"); } return t; }

/* ---------- 把问题洗一遍 ---------- */
const SYN = [
  [/普工|普功|平a|平砍|普通攻击|小技能/g,"普攻"], [/大绝|绝招|必杀技?|终极技能?|奥义|ult/g,"大招"], [/重攻击|蓄力攻击|重劈|强攻/g,"重击"],
  [/登陆/g,"登录"], [/如何|怎样|咋|怎能/g,"怎么"], [/怎么么/g,"怎么"], [/人物|英雄/g,"角色"], [/机器人对战|电脑对战|打电脑|ai对战|对战电脑/g,"人机"],
  [/键位|快捷键|改键|按钮设置/g,"按键"], [/多少钱|多少源晶|贵不贵|要钱吗|免费吗|收费/g,"价格"], [/2\.5d|25d|平面对战/g,"忍斗"],
  [/五夜|5夜/g,"第五夜"], [/第10夜/g,"第十夜"], [/第第/g,"第"], [/闪现/g,"喜游"], [/哪位|哪一个|哪个人/g,"哪个"], [/啥/g,"什么"],
  [/可卡([了死顿住爆])/g,"很卡$1"], [/(网站|网页|页面|游戏|手机|电脑|平板|画面|起来)可卡$/g,"$1很卡"], /* 「游戏可卡了」是说很卡，不是找可卡这个人 */
];
export function norm(input){
  let q=String(input||"").toLowerCase().replace(/[\s，。？！?!、,.~～…：:；;“”"'‘’（）()「」《》／]/g,"");
  for(const [re,to] of SYN) q=q.replace(re,to);
  return q;
}

/* 两个字两个字地比，看问题跟例句有多像（0~1） */
const grams=s=>{ const g=new Set(); for(let i=0;i<s.length-1;i++) g.add(s.slice(i,i+2)); if(s.length===1) g.add(s); return g; };
export function like(a,b){ const A=grams(a),B=grams(b); if(!A.size||!B.size) return 0; let n=0; for(const x of A) if(B.has(x)) n++; return 2*n/(A.size+B.size); }

const heroName = c => c.name.replace("最初的","");
/* 一个角色的所有叫法：名字里用「／」隔开的，单叫哪一个都算（西怜／喜灵是同一位）。问题洗过以后没有「／」，连在一起的也要认 */
const callsOf = c => { const n=heroName(c), L=n.split("／"); return L.length>1?[L.join(""),...L]:[n]; };
const pickedHero = () => { try { const id=localStorage.getItem("msj_char"); return CHARACTERS.find(c=>c.id===id)||null; } catch(_) { return null; } };
const skillKey = () => { const k=keysFor("skill")[0]; return k?keyName(k):"U"; };
const kind = c => c.style==="ranged"||c.tide?"ranged":({ 重装:"tank", 剑士:"swift", 刺客:"swift" })[CLASS_OF[c.id]] || "tricky";
const classList = k => CHARACTERS.filter(c=>CLASS_OF[c.id]===k).map(heroName).join("、");
const KIND_NAME = { ranged:"远远打", tank:"站得住、挨得起打", swift:"灵活、跑得快", tricky:"有花样" };
const heroList = k => CHARACTERS.filter(c=>kind(c)===k).map(c=>heroName(c)+(heroCost(c).n?"":"（不用花源晶）")).join("、");
/* 皮肤多少钱：最便宜到最贵（只收曙光的不算） */
const skinRange = () => { const L=Object.values(SKIN_PRICE).filter(n=>n>0); return wan(Math.min(...L))+"到"+gemSay(Math.max(...L)); };
/* 单独起了名字的皮肤（雪兔、糖霜、源王……）：直接问它多少钱 */
const namedSkin = q => { for(const c of CHARACTERS) for(const k of allSkinsFor(c,true)){ const name=SKIN_INFO[k].name; if(k!=="anim"&&name.length>1&&!["illustrated","optimized","pixel","smooth","classic"].includes(k)&&(q.includes(name)||SKIN_INFO[k].nick&&q.includes(SKIN_INFO[k].nick))) return {who:c,k,name}; } return null; };
const dawnWins = () => "普通给 "+DAWN.win.normal+" 个，困难 "+DAWN.win.hard+" 个，归弃 "+DAWN.win.abyss+" 个";

/* 招式说明：按句号切，免得切在分号上半句话 */
function styleLines(c,key){
  const s=(c.styleDesc||"").split(/(?<=。)/).filter(Boolean);
  if(!s.length) return c.passive.desc;
  let i=key?s.findIndex(x=>x.includes(key)):0; if(i<0) i=0;
  let text=s[i];
  if(s[i+1] && (text+s[i+1]).length<=90) text+=s[i+1];
  return text;
}

/* 招式名 → 是谁的：大招、被动、招式说明里「」括起来的名字从角色表里取，再加几个玩家常叫的。问「追云是什么」「留杖怎么用」，不用先说是哪个角色 */
const MORE_MOVES = { xiling:["拐杖","光球","换位","换位置"], ximeng:["跳射","跳步射击"], xiancai:["遁地","蜡烛"], tengxi:["风势"], pulis:["补丁"], lenie:["新月斩"], gaoerde:["盾墙","硬化"], yangu:["戏刃","真伤","怒气"], meimo:["落笔","书页","重写"], huona:["刻痕","旗子","拔旗"], beike:["枪尖","长枪","清路"], luoyin:["铜钱","收账","欠账","粉笔头","戒尺","钱袋","学堂"], feier:["靠山","影子","那几夜"] };
const MOVES = CHARACTERS.flatMap(c=>[["大招",c.skill.name],["被动",c.passive.name],...[...(c.styleDesc||"").matchAll(/「([^」]+)」/g)].map(m=>["",m[1]]),...(MORE_MOVES[c.id]||[]).map(n=>["",n])].map(([kind,name])=>({kind,name,c})).filter((m,i,L)=>L.findIndex(o=>o.name===m.name)===i)); /* 「」里的名字跟上面那几个撞了，只留一个，免得同一段话说两遍 */
const MOVE_ASK = /^怎么|是什么|什么是|是啥|啥是|怎么(用|放|按|打|玩|弄)|有(什么|啥)用|什么意思|(什么|啥)效果|是?谁的|多久(一次)?|冷却(多久|时间)?|(这个|这一?)?(招|技能|大招|被动)|[呢啊吗的]$/g;
const movesOf = q => { const w=q.replace(MOVE_ASK,"").replace(/的$/,""); return w.length>1?MOVES.filter(m=>m.name===w):[]; };
const upTo = (text,n=90) => { let t=""; for(const x of text.split(/(?<=。)/)){ if(t && (t+x).length>n) break; t+=x; } return t; };

const LORE_Q = /是谁|是什么人|谁啊|什么人|介绍一下|介绍下|讲讲|说说|聊聊|故事|背景|身世|经历|来历|过去|后来|结局|最后怎么|怎么死|死了|死没死|还活着|生平|性格|干什么的|做过什么|是哪的|哪里人|知道.*吗|了解/;
const REL_Q = /关系|认识|朋友|熟吗|敌人|仇|恩怨|之间|什么交情|怎么认识|是一伙|哪边|对头/;
const SKILL_Q = /技能|大招|被动|血量|攻击力|属性|操作|重击|普攻|传送门|怎么玩|伤害|价格|解锁|连招|跳步|位移|冷却|cd|怎么打|强不强|厉害吗|好用/;

function gateLine(n,first){
  const act=ACTS[n];
  if(act&&act.open) return first?`等你看完「${act.name}」那一幕，我再跟你说。`:`后面的事，等你看完「${act.name}」那一幕再说。我嘴快，这回忍住了。`;
  return first?"这段剧情还没讲到，我先不说。":"再往后的事，剧情里还没讲到。我先替你收着，不说。";
}

export function answer(input,state={turn:0}){
  const raw=String(input||"");
  const say=(text,chips=home,link)=>({text,chips,link});
  /* 私人信息：不用、不记，直接劝一句 */
  const pk=privateKind(raw);
  if(pk) return say(`等一下，这里面好像有${pk}。\n这种东西别发给我，我不记，也不该看。想问什么，去掉它再说一遍就好。`,home);
  const q=norm(raw);
  if(!q) return say("……你是想说点什么，又咽回去了？没关系，想好了再说。",home);
  const pick=lines=>{ const i=state.turn||0; state.turn=i+1; return lines[i%lines.length]; };
  const n=state.n=(state.n||0)+1;
  const prog=state.progress!=null?state.progress:storyProgress();
  const people=findPeople(q);  /* 「西蒙的爸爸」认成西工，不是西蒙 */
  const heroes=people.filter(p=>p.hero).map(p=>CHARACTERS.find(c=>c.id===p.id));
  const hero=heroes[0];
  const topic=findTopic(q);
  const last=state.topic;
  const pending=state.pending;
  const style=state.style;
  state.pending=""; state.topic=""; state.style="";
  const ctxHero = state.hero && n-(state.heroAt||0)<=3 ? state.hero : null;
  const ctxPerson = state.person && n-(state.personAt||0)<=3 ? state.person : null;
  const more = state.more; state.more=null;
  const setHero = c => { state.hero=c; state.heroAt=n; };
  const ctx={q,raw,state,heroes,hero,people,topic,last,pending,prog,n,ctxHero,ctxPerson,more,setHero,say,pick,style};

  for(const r of RULES) if(r.when(ctx)){ const out=r.run(ctx); if(out){ out.rule=r.id; return out; } }
  /* 都对不上：找最像的例句 */
  const near=[];
  for(const r of RULES){ let s=0; for(const e of (r.ex||[])) s=Math.max(s,like(q,norm(e))); if(s>=0.5) near.push([s,r]); }
  for(const [,r] of near.sort((x,y)=>y[0]-x[0])){ const out=r.run(ctx); if(out){ out.rule=r.id; return out; } }
  if(people.length) return whoIs(ctx,people[0]);
  if(topic) return aboutTopic(ctx,topic);
  return say("这句我还没听懂。换个说法试试？我熟悉站里的去处、角色招式和一些人物的事，也攒了几个笑话。",["我该玩谁？","西蒙是谁？","讲个笑话"]);
}

/* ---------- 世界观 ---------- */
function whoIs(ctx,p,from=0){
  const {say,prog,q,state}=ctx;
  if(p.hero) ctx.setHero(CHARACTERS.find(c=>c.id===p.id));
  state.person=p; state.personAt=ctx.n;
  const {ok,hidden}=gate(p.know,prog);
  const later=!from&&/后来怎么|后来呢|结局|最后怎么|怎么死|死了|死没死|还活着/.test(q);
  const head=p.name+(p.title?" · "+p.title:"");
  const chips=p.hero?["被动呢？","大招呢？","有哪些角色？"]:loreChips;
  if(from){
    /* 接着往下讲 */
    const next=ok.slice(from,from+3);
    if(!next.length) return say(hidden?gateLine(hidden):`${p.name}的事，我知道的就这些了。`,chips,hidden&&ACTS[hidden]?.open?"story":undefined);
    if(from+3<ok.length){ state.more={p,at:from+3}; return say(next.join("\n"),["后来呢？",...chips.slice(0,2)]); }
    return say(next.join("\n")+(hidden?"\n"+gateLine(hidden):""),chips,hidden&&ACTS[hidden]?.open?"story":undefined);
  }
  if(!ok.length){
    if(hidden) return say(`${p.name}……这个名字现在提还早。\n${gateLine(hidden,true)}`,chips,ACTS[hidden]?.open?"story":undefined);
    return say(dunnoAt(p,prog)||`${p.name}？我没听说过。也可能是我漏记了……回头再担心一下。`,chips);
  }
  const lines=later?ok.slice(-2):ok.slice(0,3);
  let text=head+"\n"+lines.join("\n");
  if(!later && ok.length>3){ state.more={p,at:3}; return say(text,["后来呢？",...chips.slice(0,2)]); }
  if(hidden) text+="\n"+gateLine(hidden);
  else if(dunnoAt(p,prog) && /是谁|来历|哪来|从哪|头盔|名字/.test(q)) text+="\n"+p.dunno;
  return say(text,chips,hidden&&ACTS[hidden]?.open?"story":undefined);
}
function relation(ctx,a,b){
  const {say,prog}=ctx;
  if(a.id==="xiling"&&b.id==="xiling") return null;
  const l=findLink(a,b);
  if(!l) return say(`${a.name}和${b.name}？我没听说这两位有什么来往。\n要是剧情里有，我会是最后一个知道的……这也挺让人担心的。`,loreChips);
  const {ok,hidden}=gate(l.know,prog);
  if(!ok.length) return say(`${a.name}和${b.name}……这两位的事现在说还早。\n${gateLine(hidden,true)}`,loreChips,ACTS[hidden]?.open?"story":undefined);
  return say(ok.join("\n")+(hidden?"\n"+gateLine(hidden):""),[a.name+"是谁？",b.name+"是谁？","讲个笑话"],hidden&&ACTS[hidden]?.open?"story":undefined);
}
function aboutTopic(ctx,t){
  const {say,prog}=ctx;
  const {ok,hidden}=gate(t.know,prog);
  const mv=MOVES.filter(m=>m.name===t.name&&m.kind), chips=mv.length?mv.map(m=>heroName(m.c)+"的"+m.kind).concat("讲个笑话"):loreChips; /* 百衲衣：剧情里的衣服，也是普利斯的大招、喜灵的被动 */
  const also=mv.length?`\n招式里也有它：${mv.map(m=>heroName(m.c)+"的"+m.kind).join("、")}。`:"";
  if(!ok.length) return say(`${t.name}……${mv.length?"它的来历":"这个"}现在说还早。\n${gateLine(hidden,true)}${also}`,chips,ACTS[hidden]?.open?"story":undefined);
  let text=t.name+"\n"+ok.slice(0,3).join("\n");
  if(hidden) text+="\n"+gateLine(hidden); else if(dunnoAt(t,prog)) text+="\n"+t.dunno;
  return say(text+also,chips,hidden&&ACTS[hidden]?.open?"story":undefined);
}

/* ---------- 角色招式 ---------- */
/* 只报了招式名：说是谁的、干什么的。同名的（百衲衣）都说 */
function moveAnswer(ctx,list){
  const {say,setHero}=ctx, line=({kind,name,c})=>kind==="大招"?c.skill.desc:kind==="被动"?c.passive.desc:(c.styleDesc||"").includes(name)?styleLines(c,name):[c.passive.desc,c.skill.desc].find(t=>t.includes(name))||styleLines(c,name); /* 「那几夜」写在被动里 */
  if(list.length===1){ const m=list[0]; setHero(m.c); return say(`${heroName(m.c)} · ${m.kind?m.kind+"「"+m.name+"」\n":""}${line(m)}`,["怎么操作？",m.kind==="被动"?"大招呢？":"被动呢？","换个角色"],"train"); }
  return say(list.map(m=>`${heroName(m.c)}的${m.kind||"招式"}「${m.name}」：${upTo(line(m))}`).join("\n"),list.map(m=>heroName(m.c)+"怎么玩").slice(0,3),"train");
}
function heroAnswer(ctx){
  const {q,say,hero,ctxHero,pending,state,setHero}=ctx;
  const follow=/^(那|他|她|它|这个|这角色)/.test(q)||/呢$/.test(q)||q.length<=4;
  let c=hero, note="";
  if(!c && follow && ctxHero) c=ctxHero;
  if(!c && ctxHero && ctx.n-(state.heroAt||0)===1) { c=ctxHero; note="（说的是"+heroName(c)+"吧？想问别人就打名字。）\n"; }
  if(!c){ const p=pickedHero(); if(p){ c=p; note="你现在选的是"+heroName(p)+"。\n"; } }
  if(!c){
    state.pending=q;
    const lead=q.includes("重击")?"一般按住攻击键就能重击，潮琳则要拖动松手。":/大招/.test(q)?"大招能量攒满就能放：电脑按 "+skillKey()+"，手机点右边的大招键。每个人的大招不一样，":"每个人的招式都不太一样。";
    return say(lead+"你想问谁？打名字就行。",["西蒙","岩心","藤希"]);
  }
  setHero(c); state.person=PEOPLE.find(p=>p.id===c.id)||null; state.personAt=ctx.n;
  const ask=(hero && callsOf(c).includes(q) && pending)||q;
  const info=(text,chips=nextHero)=>say(note+heroName(c)+" · "+text,chips,"train");
  if(/被动/.test(ask))return info(c.passive.name+"\n"+c.passive.desc,["大招呢？","怎么操作？","换个角色"]);
  if(/大招|技能/.test(ask)){
    const how=/怎么放|怎么用|怎么开|怎么按|放不出/.test(ask)?"\n能量攒满就能放：电脑按 "+skillKey()+"，手机点右边的大招键。":"";
    return info(c.skill.name+"\n"+c.skill.desc+how,["被动呢？","怎么操作？","换个角色"]);
  }
  if(/血量|攻击力|属性/.test(ask))return info("生命 "+c.stats.hp+"，攻击 "+c.stats.atk+"，速度 "+c.stats.speed+"。");
  if(/天赋/.test(ask)){ const L=ownOf(c.id); if(L.length) return info("专属天赋有"+L.map(t=>"「"+t.name+"」").join("")+"，只在《不死长夜》里随机出。\n前两个一开始就有，后面的练高熟练度才解锁。每个是干什么的，选角界面点那条「熟练度」就能看。",["被动呢？","大招呢？","打怪怎么攒天赋？"]); }
  if(/解锁|价格|怎么买/.test(ask))return info(heroCost(c).n?"解锁需要 "+heroCost(c).say+"。"+(heroCost(c).key==="dawn"?DAWN.name+"要在《不死长夜》打完十夜才有。":""):"初始角色，无需购买。");
  if(c.id==="ximeng"&&/重击|跳步|位移/.test(ask))return info("按住攻击键跳步射击，方向键控制跳跃方向。位移和击退各有 5 秒冷却，冷却中按住会继续普通射击。");
  const key=ask.match(/重击|普攻|传送门|连招|冷却/)?.[0];
  if(key||/操作|怎么玩|教我|伤害|怎么打|好用|强不强|厉害/.test(ask)) return info(styleLines(c,key),["被动呢？","大招呢？","换个角色"]);
  /* 问到具体的东西（「高尔德的盾」「凯里的手下」）：在招式说明里找字最对得上的那一句 */
  const want=[...new Set(callsOf(c).reduce((t,x)=>t.split(x).join(""),ask))].filter(ch=>!STOP.includes(ch));
  if(want.length){
    const pool=[...(c.styleDesc||"").split(/(?<=。)/),...c.passive.desc.split(/(?<=。)/).map(x=>"被动「"+c.passive.name+"」："+x),...c.skill.desc.split(/(?<=。)/).map(x=>"大招「"+c.skill.name+"」："+x)].filter(Boolean);
    let best="",hit=0;
    for(const x of pool){ const k=want.filter(ch=>x.includes(ch)).length; if(k>hit){hit=k;best=x;} }
    if(hit>=1 && hit>=Math.min(2,want.length)) return info(best,["被动呢？","大招呢？","换个角色"]);
  }
  return info(c.title+"\n被动是「"+c.passive.name+"」，大招是「"+c.skill.name+"」。想先听哪个？");
}
const YEARS=[[93,"凯里称精灵王，王城叫新分城。"],[182,"尘洛冲二阶失败而死，留下一本神阶书给沙漠金国。"],[399,"不死长夜。吃过宴肉的人一夜之间变成了不死者，长夜笼罩大陆。"]];
const STOP="的了吗呢啊吧呀么怎什是用玩会能要我你他她它这那个一有没不很太好点就还和跟与在哪谁为想看教给说讲问";

/* ---------- 规则：从上往下，第一条对得上的回答。ex = 例句，问法对不上关键词时用来比像不像 ---------- */
const R=(id,when,run,ex)=>({id,when,run,ex});
const RULES=[
  R("remember",c=>/记得我|还记得|你记得|认识我|记住我|忘了我|忘掉我|记性|你记了什么|记我什么/.test(c.q)&&!c.people.length&&!c.topic,
    c=>{
      if(/忘了我|忘掉我/.test(c.q)) return c.say("想让我忘掉，就点右上角「⋯」里的「让忧灵忘掉我」。我会把记的那几件事和这台设备上的聊天全清掉。",home);
      const m=c.state.mem, t=m&&memFacts(m);
      if(!t) return c.say("我还没记住你什么。多来几回，我就认得了。\n放心，我只记常玩的角色、聊过的话题、来过几次。聊天的原话不进账号，只存在你这台设备上。",home);
      return c.say("记得一点："+t+"。\n就这些。聊天的原话不进账号，只存在你这台设备上。想让我忘掉，点右上角「⋯」里的「让忧灵忘掉我」。",home);
    },
    ["你还记得我吗","你记得我什么"]),
  R("friends",c=>/好友|朋友.*(玩|对战|打|联机|一起)|房间|联机|匹配|开黑|一起玩/.test(c.q)&&!c.people.length,
    c=>c.say("在好友对战里开房，把六位房间号或链接发给朋友。让对方加入同一个房间，别两个人都开房……那就各等各的了。",play,"friends"),
    ["怎么和朋友一起玩","怎么跟同学对战","能双人吗"]),
  R("dawn-give",c=>c.q.includes(DAWN.name)&&/(送|赠|借).{0,6}曙光|曙光.{0,6}(送|赠|借|交易|转给|给(别人|朋友|好友|他|她|小号|大号))|(转|给)(别人|朋友|好友|小号|大号).{0,6}曙光/.test(c.q)&&!/元旦|新年|活动|登录|1 ?月|源晶/.test(c.q),
    c=>c.say(DAWN.name+"不能互相送，只有站长能发。\n想要的话，自己去《不死长夜》熬完整整十夜：普通给 "+DAWN.win.normal+" 个，困难 "+DAWN.win.hard+" 个，归弃 "+DAWN.win.abyss+" 个。",[DAWN.name+"是什么？","怎么赚源晶？","归弃难不难？"],"game"),
    [DAWN.name+"能送人吗"]),
  R("dawn",c=>new RegExp(DAWN.name+"|(特殊|额外|第二种|另一种|新的?)货币").test(c.q),
    c=>c.say(DAWN.name+"要在《不死长夜》熬完整整十夜才有："+dawnWins()+"，每打完一次都给。源晶买不到它。\n反过来可以，1 个能换"+gemSay(DAWN.rate)+"，点钱包里的 "+DAWN.icon+" 就行，换了就换不回来。\n只收它的有"+dawnShop()+"，别急着全换掉。",["怎么赚源晶？","归弃难不难？","皮肤多少钱？"],"game"),
    [DAWN.name+"是什么",DAWN.name+"怎么拿",DAWN.name+"有什么用"]),
  R("quest",c=>/任务|日常|(五|5)次天亮|天亮(五|5)次/.test(c.q)||/极光/.test(c.q)&&!/穹顶|渐变|名字|首页|氛围|烟花|庆祝/.test(c.q),
    c=>{ const s=questSay(); return c.say("顶上的「任务」里，每天有"+["","一","两","三","四","五"][QUEST_INFO.perDay]+"个，0 点换一批，全做完一共给 "+QUEST_INFO.dayMost+" 源晶。每周还有四个大一点的，周一换。长期的一直攒着，不会清掉。\n"+(s?s+"\n":"登录以后才记进度。\n")+questSkins()+"也在那儿，不卖：打完整整十夜 "+QUEST_INFO.dawns+" 次就给。可以分开打，一次一次攒……别一晚上硬撑。",["怎么赚源晶？","怎么跳过一夜？","归弃难不难？"],"quest"); },
    ["每天有什么任务","任务在哪","极光皮肤怎么拿"]),
  R("skin-one",c=>/皮肤|价格|解锁|怎么(拿|得|弄|买|获得)|哪里(拿|买)/.test(c.q)&&!!namedSkin(c.q),
    c=>{ const {who,k,name}=namedSkin(c.q), cost=skinCost(k), n=heroName(who); if(shelved(k)) return c.say("「"+name+"」是"+n+"的皮肤，先收起来了，现在买不到，也穿不上。以前买过的没有丢，重新开放以后接着能穿。",["怎么换皮肤？",DAWN.name+"是什么？","怎么赚源晶？"],"game"); return c.say("「"+name+"」是"+n+"的皮肤，"+(cost.key==="quest"?"不卖，做任务拿":"要 "+cost.say)+"。\n进选角界面选中"+n+"，再点「皮肤」，能先看会动的样子，喜欢再解锁。",["怎么赚源晶？",DAWN.name+"是什么？","怎么换皮肤？"],"game"); },
    []),
  R("skin",c=>/皮肤|换装|衣服好看|换外观|手绘版|优化版/.test(c.q)&&!c.topic,
    c=>c.say((shelved("illustrated")&&/手绘|优化版|专属/.test(c.q)?"手绘版、优化版，还有「王」「源王」「森林之子」「引潮者」先收起来了，现在买不到。以前买过的没有丢，重新开放以后接着能穿。\n":"")+"进选角界面，选中角色再点「皮肤」。经典那款不要钱，别的"+skinRange()+"，越精致越贵。有的只收"+DAWN.name+"："+dawnShop()+"。"+questSkins()+"不卖，做任务拿。记得先预览，喜欢再解锁。游客只能用经典皮肤。",["怎么赚源晶？",DAWN.name+"是什么？","怎么练招？"],"train"),
    ["怎么换皮肤","皮肤在哪换","皮肤多少钱"]),
  R("coin",c=>/源晶|赚钱|攒钱|怎么赚|没钱了/.test(c.q)&&!/价格|解锁|买/.test(c.q),
    c=>c.say("先登录，免得白忙一场。打《不死长夜》可以攒源晶，困难给三倍，归弃给十倍。打到一半退出，拿到的也照样存进账号。\n每天的「任务」全做完给 "+QUEST_INFO.dayMost+"。赢人机对决也能拿。打完十夜拿到的"+DAWN.name+"，1 个还能换"+gemSay(DAWN.rate)+"。",["归弃难不难？",DAWN.name+"是什么？","换皮肤"],"game"),
    ["怎么获得源晶","源晶怎么来","钱从哪来"]),
  R("more",c=>c.more&&!c.people.length&&/^(那)?(后来|然后|接着|还有|继续|再说|再讲|多说)/.test(c.q),
    c=>whoIs(c,c.more.p,c.more.at)),
  R("person-end",c=>!c.people.length&&c.ctxPerson&&/^(那)?(后来|然后|接着|还有|继续)(呢|呐|嘞)?$/.test(c.q),
    c=>whoIs(c,c.ctxPerson,999)),
  R("person-follow",c=>!c.people.length&&c.ctxPerson&&/^(那|他|她|它)/.test(c.q)&&(LORE_Q.test(c.q)||/后来呢|然后呢/.test(c.q)),
    c=>whoIs(c,c.ctxPerson)),
  R("rebels",c=>/起义/.test(c.q)&&/都有谁|有谁|是谁|哪些|几个|哪几|什么人|多少人|队伍/.test(c.q)&&!/西工|西蒙|工人/.test(c.q), /* 凯里的起义队伍（西工后来带的那次不算） */
    c=>c.say("六个人：\n凯里，领头的，后来当了精灵王；\n洛因，出钱的那个，也是霍纳的老师，后来被赶走了；\n霍纳，那时候只有他站出来替老师说话；\n梅墨，最年轻的那个，替大家记事；\n喜灵，一直在笑的那个；\n还有费尔。\n记不住的话，多来问我几回，我不嫌烦。",["霍纳是谁？","梅墨是谁？","凯里是谁？"]),
    ["跟凯里起义的都有谁","起义队伍有谁"]),
  R("relation",c=>c.people.length>=2 && !SKILL_Q.test(c.q),
    c=>c.people.length>=2?relation(c,c.people[0],c.people[1]):null,
    ["西蒙和凯里什么关系","他们俩认识吗"]),
  R("two-names",c=>/西怜/.test(c.q)&&(/喜灵/.test(c.q)?/关系|是不是|同一|一个人|区别|为什么|还是|就是|是喜灵|是西怜|怎么来/:/名字|为什么叫|怎么叫|怎么来|来历|由来/).test(c.q)||/喜灵|西怜/.test(c.q)&&/听错|叫错/.test(c.q),
    c=>c.say("西怜就是喜灵，同一位。可卡把喜灵的名字听错了，那时候喜灵和西蒙的故事早就传开了，喜灵也就将错就错，这个名字用了一整个纪元。\n换我的话，光是要不要纠正，就能愁上一整个纪元。",["喜灵是谁？","西怜怎么玩","其他情灵呢？"])),
  R("me-xiling",c=>/喜灵|西怜/.test(c.q)&&/你|忧灵/.test(c.q)&&/关系|认识|喜欢|朋友/.test(c.q),
    c=>c.say("喜灵啊。每回喜灵出门我都担心，等喜灵回来，我又想听一路上的事。",["你在担心什么？","喜灵是谁？"])),
  R("who",c=>(c.people.length && (LORE_Q.test(c.q) || (!c.people[0].hero && !SKILL_Q.test(c.q)))) && !/你是谁|你叫/.test(c.q),
    c=>c.people.length?whoIs(c,c.people[0]):null,
    ["西蒙是谁","讲讲普利斯","高尔德的故事"]),
  R("topic",c=>c.topic && !c.people.length && (LORE_Q.test(c.q)||/是什么|什么意思|什么东西|有几|有哪些|几个|为什么|怎么来/.test(c.q)||(c.q.length<=4&&!["changye","weiyuan"].includes(c.topic.id))) && !/怎么打|怎么过|打不过|过不去|难打|怎么去|进不去|入口|在哪/.test(c.q),
    c=>c.topic?aboutTopic(c,c.topic):null,
    ["六子是谁","伪源是什么","百衲衣是什么"]),
  R("year",c=>/(?<!\d)\d{1,3}年/.test(c.q)&&!c.people.length,
    c=>{
      const y=+c.q.match(/(?<!\d)(\d{1,3})年/)[1];
      const fixed=YEARS.find(x=>x[0]===y);
      if(fixed) return c.say(y+" 年\n"+fixed[1],loreChips);
      const acts=Object.entries(ACTS).filter(([id,a])=>{ const m=(a.year||"").match(/\d+/g); if(!m||id==="9") return false; const lo=+m[0],hi=+(m[1]||m[0]); return y>=lo&&y<=hi; }).map(([id])=>+id);
      if(!acts.length) return c.say(y+" 年的事，我这儿没记下来。",loreChips);
      const xm=PEOPLE.find(p=>p.id==="ximeng");
      const {ok,hidden}=gate(xm.know.filter(([n])=>acts.includes(n)),c.prog);
      if(!ok.length) return c.say(y+" 年……那一年的事现在说还早。\n"+gateLine(hidden,true),loreChips,ACTS[hidden]?.open?"story":undefined);
      return c.say(y+" 年，西蒙的事：\n"+ok.join("\n")+(hidden?"\n"+gateLine(hidden):""),loreChips);
    },
    ["135年发生了什么"]),
  R("keys",c=>/键在哪|按哪个键|哪个键|什么键|键是什么|操作说明|按键说明/.test(c.q),
    c=>{ const k=a=>{const x=keysFor(a)[0];return x?keyName(x):"";};
      return c.say(`电脑上：${k("left")} ${k("right")} 走，${k("jump")} 跳，${k("attack")} 攻击（按住或按 ${k("heavy")} 是重击），${k("dodge")} 闪避，${k("skill")} 大招，${k("spell")} 六生相。\n手机上左边摇杆，右边是攻 / 闪 / 大招。键位能在竞技场的「设置」里改。`,play,"arena"); },
    ["大招键在哪","按哪个键攻击"]),
  R("webmaster",c=>/站长/.test(c.q)&&/是谁|是什么人|在哪|怎么找|联系/.test(c.q),
    c=>c.say("站长就是做这个网站的人。百科要站长批准，有事可以去站内邮箱写信。",home)),
  R("progress",c=>/看到哪|看到第几|读到哪|剧情进度|看到哪了|我的进度/.test(c.q),
    c=>{ if(c.state.admin){ const r=storyProgress(),a=ACTS[r]; return c.say((r?`你看完了「${a?a.name:"第"+r+"幕"}」。`:"你还没开始看剧情。")+"\n不过你是站长，后面的事问我，我也照说。",["西蒙是谁？","普利斯是谁？"],"story"); }  /* 站长不挡剧透 */
      const a=ACTS[c.prog]; return c.say(c.prog?`你看完了「${a?a.name:"第"+c.prog+"幕"}」。我只说到这儿，再往后……你自己去看。`:"你还没开始看呢。从西蒙的第一幕开始吧，我陪你。",["剧情从哪看？","西蒙是谁？"],"story"); },
    ["我剧情看到哪了"]),
  R("story",c=>/剧情|看故事|听故事|故事模式|主线/.test(c.q),
    c=>STORY_OPEN||c.state.admin?c.say("从首页进入「剧情」，从西蒙的第一幕开始，一共八幕，还有一段尾声。后面的事……还是你自己看吧。",["怎么登录？","西蒙是谁？"],"story"):c.say("剧情还没开放。我先替你占着座，开了就叫你。",home),
    ["剧情在哪","怎么看故事","故事在哪看"]),
  R("lore",c=>/百科|世界观|设定集/.test(c.q),
    c=>c.say("百科要先获得站长批准，站长可以直接打开。我会从「宇宙之前」读起。那时还挺安静的。\n想先听我讲几句也行：问我「普利斯是谁」「六子是谁」。",more,"lore"),
    ["百科在哪","世界观在哪看"]),
  R("records",c=>/战绩|回放|录像|比赛记录/.test(c.q),
    c=>c.say("竞技场的「战绩」里可以看最近的比赛。回放存在打那一局的设备上，换手机可找不到。",play,"records"),
    ["怎么看回放","我的战绩"]),
  R("login",c=>/注册|登录|账号|密码|忘记密码/.test(c.q),
    c=>c.say("去登录页选登录或注册。密码留给登录框，别发到聊天里。",home,"login"),
    ["怎么注册","怎么登录"]),
  R("chatroom",c=>/聊天室|酒馆|找人聊|聊天频道|和别人聊|其他玩家/.test(c.q),
    c=>c.say("想找其他玩家？登录以后去聊天频道。这里的话只有本页的我会回应。",home,"chat"),
    ["聊天室在哪","怎么跟别的玩家说话"]),
  R("settings",c=>/按键|设置|灵敏度|摇杆|音效|音乐|配乐|bgm|音量|声音|静音|震屏|画风|按钮太小|按钮太大/i.test(c.q)&&!/人机|难度/.test(c.q),
    c=>c.say(/音乐|配乐|bgm/i.test(c.q)?"音乐在「更多 → 设置」里单独有一条，拉到最左边就是关，跟音效互不影响。正在打的时候，点暂停也能开关。\n现在只有不死长夜有。怪越多，进来的乐器越多；首领一到就换一首。我一般是靠它判断该不该躲起来的。":"「更多 → 设置」里都有：摇杆灵敏度、按键大小、震屏、音效、音乐。正在打的时候，点暂停也能开关音效和音乐。\n电脑上点「改电脑键位」就能改键，改完直接生效，登录了换设备也是同一套。",play,"settings"),
    ["怎么设置按键","怎么改键","在哪调声音","按键太小了","怎么关音乐"]),
  R("light",c=>/灯光|光影|太暗|太黑|发烫|掉帧|手机.{0,5}(烫|热|卡)/.test(c.q)&&!/提灯/.test(c.q),
    c=>c.say("「更多 → 设置」里有「灯光」，关掉就是以前的样子，手机也会凉快点。\n真带不动的时候会自己先关上，不用你管。我倒是喜欢开着，影子比人老实。",play,"settings"),
    ["怎么关灯光","手机发烫怎么办","画面太暗"]),
  R("night5",c=>/第五夜|长夜之影/.test(c.q),
    c=>c.say((/打不过|过不去|好难|太难|死/.test(c.q)?"卡在第五夜很正常，它本来就是道坎。\n":"")+"第五夜怪全部出来以后，长夜之影马上就到，不等你打光：会放弹、瞬移、召地刺。弹跳过去，地刺冒头前就闪开；它冒「!」的时候闪，是完美闪避。\n前四夜挑天赋时，多拿保命的，饮夜（吸血）、月之盾都行。",["怎么过第十夜？","怎么练招？","讲个笑话"],"game"),
    ["怎么过第五夜","长夜之影怎么打","第五夜打不过"]),
  R("night10",c=>/第十夜|伪源|宴肉|分裂花/.test(c.q)&&/怎么|打不过|过不去|难|打不死|砍不动|死/.test(c.q),
    c=>c.say("第十夜怪全部出来以后，伪源就到。先把身边的小怪清一清。连着它的宴肉会一直给它回血，先砍断。\n血掉到一半它会变得砍不动，这时去拿场上长出来的分裂花，拿到花再砍它一刀，就能接着打。",["怎么过第五夜？","伪源是什么？"],"game"),
    ["怎么打伪源","伪源砍不动"]),
  R("comfort",c=>/打不过|输了|又输|老输|一直输|输麻|被虐|被打爆|好难|太难|难过|烦(?!恼)|不开心|心情不好|不想玩了|我.{0,2}菜|好菜|太菜|好气|气死/.test(c.q)&&!/^你/.test(c.q),
    c=>{
      if(/人机|电脑/.test(c.q)) return c.say("先别急，打不过人机的不只你一个。\n困难和归弃本来就不好对付，降到简单或普通打几局，找回手感再说。……木桩到现在一局都没赢过，它也没放弃。",["怎么练招？","我该玩谁？","讲个笑话"],"bot");
      return c.say("听起来今天不太顺。先不用急着赢回来。想聊点别的，还是挑个角色拆开练一招？",["随便聊聊","怎么练招？","讲个笑话"]);
    },
    ["我打不过人机","我好菜","又输了"]),
  R("dodge-atk",c=>/闪攻|冲刺斩|冲刺攻击|(闪避|冲刺)(的时候|途中|时|中|里)能?.{0,2}(攻击|出刀|砍|打)/.test(c.q),
    c=>{
      const who=c.hero&&CLASS_OF[c.hero.id]?c.hero:null, have=CHARACTERS.filter(canDodgeAtk).map(heroName).join("、"), only=DODGE_ATK.join("和");
      if(who&&canDodgeAtk(who)) return c.say(`${heroName(who)}是${CLASS_OF[who.id]}，有闪攻：闪避途中按攻击，冲着砍一刀。${who.noDodgeHit?"光闪过去没有伤害。":"闪过去碰到敌人也有伤害。"}`,[heroName(who)+"怎么玩","谁有闪攻？"],"train");
      if(who) return c.say(`${heroName(who)}是${CLASS_OF[who.id]}，没有闪攻，只有${only}才有。\n闪避途中按了攻击也不会白按，闪完马上就出手。`,[heroName(who)+"怎么玩","谁有闪攻？"],"train");
      return c.say(`闪攻就是闪避途中按攻击，冲着砍一刀。只有${only}有：${have}。\n别的职业闪避途中按了攻击，闪完马上就出手。`,["有哪些职业？","怎么闪避？"],"train");
    },
    ["闪攻是什么","谁有闪攻"]),
  R("class",c=>c.last!=="chat"&&/职业|剑士|重装|射手|法师|刺客|辅助/.test(c.q)&&!/天赋/.test(c.q),
    c=>{
      const who=c.hero&&CLASS_OF[c.hero.id]?c.hero:null, k=who?CLASS_OF[who.id]:Object.keys(CLASS_INFO).find(x=>c.q.includes(x));
      const others=who&&CHARACTERS.filter(x=>x!==who&&CLASS_OF[x.id]===k).map(heroName).join("、");
      if(who) return c.say(`${heroName(who)}是${k}。${CLASS_INFO[k]}。`+(others?`\n同职业的还有${others}。`:""),[heroName(who)+"怎么玩","有哪些职业？"]);
      if(k) return c.say(`${k}：${CLASS_INFO[k]}。\n有${classList(k)}。`,CHARACTERS.filter(x=>CLASS_OF[x.id]===k).slice(0,3).map(x=>heroName(x)+"怎么玩"),"train");
      return c.say("一共六个职业。\n"+Object.keys(CLASS_INFO).map(x=>`${x}：${classList(x)}`).join("\n"),["我喜欢近战","我喜欢远程","我该玩谁？"]);
    },
    ["有哪些职业","刺客有谁"]),
  R("style",c=>c.style&&/近战|远程|远远|射|坦克|肉|硬|抗揍|灵活|快|速度|刺客|花样|召唤|反制/.test(c.q) || /我喜欢(近战|远程|坦克|肉)|(远程|近战|坦克|刺客|速度)(角色|型)?(有哪些|有谁|推荐|选谁|玩谁)/.test(c.q),
    c=>{
      const k=/远程|远远|射/.test(c.q)?"ranged":/坦克|肉|硬|抗揍/.test(c.q)?"tank":/花样|召唤|反制/.test(c.q)?"tricky":"swift";
      return c.say(`想${KIND_NAME[k]}的话：${heroList(k)}。\n挑一个，我讲讲怎么玩。`,CHARACTERS.filter(x=>kind(x)===k).slice(0,3).map(x=>heroName(x)+"怎么玩"),"train");
    },
    ["我喜欢远程","有没有肉一点的"]),
  R("recommend",c=>!c.hero&&/该玩谁|玩谁|用谁|选谁|买谁|买哪个|换谁|选什么角色|选哪个|玩哪个|用哪个|哪个角色|什么角色好|角色推荐|推荐.*角色|推荐一个|新手.*(玩|选|用)什么|适合新手|哪个好玩|哪个强|谁最强|最强/.test(c.q),
    c=>{
      c.state.style="1";
      if(/最强|哪个强/.test(c.q)) return c.say("没有最强的，只有最熟的。\n不过你要是想先挑个顺手的：近战还是远程？喜欢硬一点，还是灵活一点？",["我喜欢近战","我喜欢远程","肉一点的"]);
      return c.say("看你喜欢怎么打。\n不花源晶的有乐尼、未结、塞连斯：乐尼灵活，塞连斯三连重砍越砍越重，未结伤害高但血少。\n想远远打就攒源晶换西蒙或潮琳，想站得住就看岩心、高尔德。",["我喜欢近战","我喜欢远程","肉一点的"],"train");
    },
    ["我该玩谁","选什么角色好","新手用哪个"]),
  R("newest",c=>!c.hero&&!c.people.length&&/新(出的?|来的|上的)?(角色|人物|英雄)|最新.{0,4}(角色|人物|英雄)|刚出的.{0,3}(角色|人物)/.test(c.q)&&!/皮肤/.test(c.q),
    c=>{ const x=CHARACTERS[CHARACTERS.length-1]; c.setHero(x); return c.say(`最新来的是${heroName(x)}，${CLASS_OF[x.id]}。${heroCost(x).n?"解锁要 "+heroCost(x).say+"。":""}\n${upTo((x.styleDesc||"").replace(/^[^：。]{1,4}：/,""))}`,[heroName(x)+"的大招",heroName(x)+"的被动",heroName(x)+"是谁？"],"train"); },
    ["有新角色吗","新角色是谁"]),
  R("first",c=>!c.hero&&!c.q.startsWith("你")&&/第一次|萌新|新手|干什么|干嘛|从哪开始|怎么玩$|推荐|刚来|不会玩/.test(c.q)&&!/长夜|十夜|闯关|剧情|人机|忍斗/.test(c.q)&&(!c.ctxHero||!c.q.includes("怎么玩")),
    c=>{ c.state.hero=null; return c.say("先去2D训练场，选个顺眼的角色，对着木桩试试普攻和重击。\n想直接冒险也行。或者……你更想听故事？",["去练招","想冒险","看故事"],"train"); },
    ["我是新手","刚来不知道干什么","这游戏怎么玩"]),
  R("train",c=>/训练|练招|木桩|练习|陪练|练技术|练手/.test(c.q),
    c=>c.say("竞技场 → 2D训练场。先用木桩看伤害，熟悉以后换成会还手的影子陪练。",["怎么重击？","西蒙怎么玩","藤希怎么玩"],"train"),
    ["在哪练习","怎么变强"]),
  R("ninja",c=>/忍斗/.test(c.q),
    c=>c.say("忍斗就是2.5D：没有跳跃，上下是往里、往外走，前后对不齐就打不到。镜头跟着两人拉近拉远，放大招有特写。\n先去2.5D训练场练走位，再打2.5D人机对决。",play,"ninja"),
    ["忍斗是什么","2.5D怎么玩"]),
  R("bot",c=>/人机/.test(c.q),
    c=>c.say(/难度|简单|普通|困难|归弃/.test(c.q)?"2D人机对决分简单、普通、困难、归弃四档。第一次选简单，赢了再往上走，一档一档来。":"竞技场里选「2D人机对决」。第一次可以选简单，给自己一点熟悉招式的时间。",play,"bot"),
    ["和电脑打","人机在哪"]),
  R("night-quit",c=>c.last!=="chat"&&!/人机|竞技|联机|匹配|好友|剧情|回放|录像|登录|账号/.test(c.q)&&/(中途|半路|一半).*(退|走|关|不打)|(退出|退了|关掉|关了).*(进度|保存|存档|天赋|还在|没了|怎样|怎么样)/.test(c.q),
    c=>c.say("《不死长夜》打到一半退出，夜数和天赋就没了，下次从第一夜重新打。\n拿到的源晶不会丢，登录着就会存进账号。",["怎么赚源晶？","怎么跳过一夜？","打怪怎么攒天赋？"],"game"),
    ["打到一半退出会怎样","中途退出进度还在吗"]),
  R("night-skip",c=>c.last!=="chat"&&/跳过|加速|倍速|二十分钟|20 ?分钟|一夜.*(多久|太久|太长|几分钟)/.test(c.q)&&!/剧情|人机/.test(c.q),
    c=>c.say("一夜 20 分钟，右上角看得到还剩多久、还有几只怪。\n嫌慢就开「加速 ×2」，怪出得快一倍。怪全部出来以后「跳过」会亮，点一下就去下一夜，没打完的会追过来，一开场就全部出来。电脑上是 F 和 G。\n第五夜和第十夜是首领，跳不过去。",["打怪怎么攒天赋？","怎么过第五夜？","归弃难不难？"],"game"),
    ["怎么跳过一夜","怎么加速","一夜要多久"]),
  R("lunge",c=>c.last!=="chat"&&!c.hero&&/索敌|突进|自动.{0,4}(冲|接近|靠近|转身)|(自己|自动).{0,3}冲(过去|上去)/.test(c.q),
    c=>c.say("近战角色点攻击，会自己转向最近的敌人冲过去。\n不喜欢就关掉：打的时候点 ❚❚ 暂停，里面有「自动索敌突进」，「设置」里也有。关了以后，你面对哪边就往哪边打。",["怎么改键？","打怪怎么攒天赋？","怎么跳过一夜？"],"game"),
    ["怎么关掉自动索敌","攻击的时候不想自己冲过去"]),
  R("night-diff",c=>c.last!=="chat"&&!/人机|竞技/.test(c.q)&&(/归弃/.test(c.q)||/(长夜|闯关).*(难度|困难|普通)|(难度|困难).*(长夜|闯关|源晶|普通)|普通.*困难/.test(c.q)),
    c=>c.say("《不死长夜》有三档。普通：怪出得慢，适合第一次。困难：怪出得快、血厚，源晶三倍。归弃：给高手打的，怪出得最快，第五夜起血和伤害是普通的五倍，天赋和回血球给得最少，源晶十倍。\n先打完普通，再带着攒下来的天赋接着打困难，比从头开始稳得多。",["怎么跳过一夜？","怎么赚源晶？","打怪怎么攒天赋？"],"game"),
    ["归弃难不难","困难和普通有什么区别"]),
  R("night-talent",c=>c.last!=="chat"&&!c.hero&&/天赋|连杀|连击/.test(c.q),
    c=>c.say("血条下面那条紫色的就是天赋进度。打倒怪就涨，精英给一大截，三秒内连着打倒还有额外的。\n满一格当场挑一个，每过完一夜也能再挑一个。通关以后可以留着这些天赋，继续往更难的打。",["怎么跳过一夜？","归弃难不难？","怎么过第五夜？"],"game"),
    ["打怪怎么攒天赋","天赋怎么来","连杀有什么用"]),
  R("night-foe",c=>c.last!=="chat"&&/怪潮|精英|新怪|偷晶鬼|尸犬|胀尸|骨弩手|盾尸|掷火尸|肉团|钻地尸|骨轮|檐兽|摇铃人|影客|缝补匠|霜灵|提灯鬼|狱卒/.test(c.q),
    c=>c.say("没见过的怪第一次出来，屏幕中间会写一句怎么打它，留意一下。\n隔几分钟来一次怪潮，一大群一起上，最后跟着一只精英。精英头上写着名字，血很厚，打倒了给一大截天赋进度。\n看见背着袋子乱跑的偷晶鬼，先追它。十几秒就溜了。",["街上的大钟有什么用？","打怪怎么攒天赋？","怎么跳过一夜？"],"game"),
    ["精英怎么打","怪潮是什么"]),
  R("night-street",c=>c.last!=="chat"&&!/谁/.test(c.q)&&/大钟|弩炮|月祠|许愿井|月镜|月泉|火盆|火药桶|石像|滑索|蒸汽口/.test(c.q),
    c=>c.say("街上能用的东西不少。\n打一下就有反应的：大钟震晕一片，弩炮射穿一排，火药桶会炸，火盆全点亮有奖励。\n站一会儿的：月祠求个加成，许愿井花点源晶碰运气，石像叫醒了帮你打，月镜传去街的另一头，月泉回血。",["精英怎么打？","打怪怎么攒天赋？","怎么跳过一夜？"],"game"),
    ["街上的大钟有什么用","月祠是干什么的"]),
  R("game",c=>c.last!=="chat"&&/长夜|十夜|冒险|通关|闯关|打怪/.test(c.q),
    c=>c.say("去《不死长夜》选「普通」，撑过第十夜就能通关。一夜 20 分钟，怪慢慢出，全部出来以后可以跳过。第 5 夜是长夜之影，第 10 夜是伪源。",["怎么跳过一夜？","怎么过第五夜？","怎么赚源晶？"],"game"),
    ["怎么闯关","想打怪"]),
  R("mini",c=>/小游戏|玩点别的|别的玩|换个玩法|休闲/.test(c.q),
    c=>c.say("想换换心情？这里可以随手玩一局。",talk,"mini"),
    ["有什么别的游戏"]),
  R("spell",c=>/六生相|召唤师技能|喜游|召唤技能/.test(c.q)||(c.last==="spell"&&/没有你|你的|少了|为什么/.test(c.q)),
    c=>{
      c.state.topic="spell";
      if(/没有你|你的呢|忧|为什么.*六|只有六/.test(c.q)) return c.say("六生相是七情灵各自的技能，可只有六个。\n……数到第六位就停了。我习惯了，真的。",more);
      return c.say("六生相是七情灵各自的技能，进场前带一个，用完有冷却，电脑上按 O。\n"+SPELLS.map(s=>s.name).join("、")+"。\n……数一数，少了谁？",["为什么没有你的？","其他情灵呢？","怎么练招？"],"arena");
    },
    ["六生相是什么","怎么换六生相"]),
  R("list",c=>/换个角色|有哪些角色|有什么角色|几个角色|选谁好看|角色列表|都有谁|全部角色/.test(c.q),
    c=>{ c.state.hero=null; return c.say(CHARACTERS.map(x=>x.name).join("、")+"。想打听谁？",["西蒙","潮琳","岩心"]); },
    ["有哪些角色","一共几个角色"]),
  R("free",c=>!c.hero&&/价格|解锁/.test(c.q)&&/角色/.test(c.q),
    c=>{ const free=CHARACTERS.filter(x=>!heroCost(x).n).map(heroName).join("、"), ps=CHARACTERS.filter(x=>x.price&&!x.dawn).map(x=>x.price), only=CHARACTERS.filter(x=>x.dawn).map(x=>heroName(x)+" "+heroCost(x).say); return c.say(`${free}不用花源晶。其他角色 ${Math.min(...ps)} 到 ${Math.max(...ps)} 源晶。${only.length?"只收"+DAWN.name+"的："+only.join("、")+"。":""}`,["怎么赚源晶？","我该玩谁？"],"train"); },
    ["角色怎么解锁","角色要钱吗"]),
  R("dodge",c=>/闪避|躲避|躲不开|完美闪|怎么躲/.test(c.q),
    c=>c.say("手机上点闪避键，配合方向移动。对手出招的那一瞬间闪，是完美闪避。先对着影子陪练练时机。别把闪避当成万能的，西蒙的大招就能打断它。",play,"train"),
    ["怎么闪避","怎么躲招"]),
  R("tide",c=>/传送|水潭/.test(c.q)&&(!c.hero||c.hero.id==="chaolin"),
    c=>{ c.setHero(CHARACTERS.find(x=>x.id==="chaolin")); return c.say("潮琳要先拖动攻击键，松手放下水潭。放好两处再踩进其中一处，就会从另一处出来。刚传完有冷却，别急着原地踩。",nextHero,"train"); }),
  R("fav",c=>/你喜欢谁|你喜欢哪个|你最喜欢/.test(c.q),
    c=>c.say("喜灵吧。每回喜灵出门我都担心，等喜灵回来，我又想听一路上的事。",["你在担心什么？","其他情灵呢？"])),
  R("win",c=>/赢了|赢啦|我赢|胜利/.test(c.q),
    c=>c.say("赢了？那我就把「万一输了怎么安慰你」那张纸收起来了。要不要趁还记得，看看刚才打得最漂亮的那一招？",["怎么看回放？","讲个笑话"],"records")),
  R("howru",c=>/今天怎么样|过得怎么样|你好吗|干什么呢|你在干嘛|你在做什么/.test(c.q),
    c=>c.say("刚给自己放了半天假。前半段担心没人来问路，后半段担心有人来了找不到我。你呢？",["有点累","还不错","想去练招"]),
    ["你最近怎么样"]),
  R("good",c=>/还不错|挺好|好开心|太棒了|好高兴|开心/.test(c.q)&&!/不开心/.test(c.q),
    c=>c.say("那就好。今天的清单上，终于有一件可以放心了。",talk)),
  R("move",c=>!c.people.length&&movesOf(c.q).length>0,
    c=>{ const L=movesOf(c.q); return L.length?moveAnswer(c,L):null; }),
  R("hero",c=>c.hero || (SKILL_Q.test(c.q)&&!/你/.test(c.q)) || (c.ctxHero&&/^(那|他|她)?(呢|的)?(被动|大招|技能|操作|血量|攻击力|重击|普攻)/.test(c.q)),
    heroAnswer,
    ["怎么放大招","西蒙怎么玩","乐尼的被动"]),
  R("spirits",c=>/其他情灵|七.*灵|六.*灵|还有谁|情灵/.test(c.q),
    c=>c.say("喜、怒、忧、思、哀、恐、惊。世人通常只数出六位。\n……嗯，漏掉的那位正给你报名字呢。",more,"lore"),
    ["情灵有哪些"]),
  R("unseen",c=>/看不见|无形|长什么|你在哪|哪里|在哪儿|你的样子/.test(c.q),
    c=>c.say("造物主最初有了「忧」的时候，连宇宙都还没有。我也就没个形状。\n你看见的那圈光？算是我敲了敲门。",more),
    ["为什么看不见你","你长什么样"]),
  R("help",c=>/你有什么用|你能干|你会什么|帮助|怎么用你|你能做什么|能问什么/.test(c.q),
    c=>c.say("我能帮你找入口、查角色招式，也知道一些人物和他们之间的事，也能闲聊。试着问「西蒙的被动」「普利斯是谁」或「西蒙和凯里什么关系」。\n剧情没看到的地方，我不会先说。",home),
    ["你能帮我干什么"]),
  R("me",c=>/你是谁|你叫|忧灵|介绍自己|介绍一下你|是人吗|是ai|机器人|真人/.test(c.q),
    c=>c.say("我是忧灵，七位情灵之一。\n你刚刚是不是往屏幕背后看了？省省力气，我没有形体。",more),
    ["你是谁","你叫什么名字"]),
  R("chat",c=>/随便聊|闲聊|聊天|无聊|陪我聊|聊会/.test(c.q),
    c=>{ c.state.topic="chat"; return c.say("好，今天先不谈打赢谁。\n如果明天能空出一整天，你想出去冒险，还是睡到自然醒？",["睡到自然醒","出去走走","你呢？"]); },
    ["陪我说说话","好无聊"]),
  R("rest",c=>/睡|休息|累|晚安|困/.test(c.q),
    c=>c.say("那就歇会儿吧。\n我本来列了七件明天要担心的事，刚刚决定把第一件划掉。",["第一件是什么？","剩下六件呢？"]),
    ["我好累","想睡觉"]),
  R("list7",c=>/第一件|剩下六件/.test(c.q),
    c=>c.say(c.q.includes("六")?"我还没想好。先预留六个位置，省得明天临时找纸。":"担心你连休息的时候，都觉得自己应该做点什么。",talk)),
  R("trip",c=>c.last==="chat"&&/冒险|走|出去|你呢/.test(c.q),
    c=>c.say("我想跟喜灵出去走走。喜灵总说「就一小趟」，所以我打算带三个月的行李。",["你怎么带行李？","其他情灵呢？"])),
  R("bag",c=>/行李/.test(c.q),
    c=>c.say("……问得好。我先把这件事写进担心清单。",talk)),
  R("worry",c=>/担心|烦恼|忧虑|你呢|操心/.test(c.q),
    c=>c.say("我担心喜灵出门忘了带地图。又担心喜灵带了地图，发现有个地方没去过，走得更远。",["其他情灵呢？","讲个笑话"]),
    ["你在愁什么"]),
  R("joke",c=>/笑话|再来一个|再讲|逗我|好笑/.test(c.q),
    c=>{ const k=c.state.jokes||0;c.state.jokes=k+1;
      return c.say(["七位情灵合影，我负责拍照。后来我站进去了。\n……大家说两张没区别。","有人问我，隐身以后最怕什么。\n我说，点名的时候已经答了三遍「到」。","我问木桩，怎么每次输了都那么平静。\n它说，胜负看淡，主要是走不开。"][k%3],["再来一个","你在担心什么？"]); },
    ["说个笑话","讲个好玩的"]),
  R("hello",c=>/你好|嗨|哈[啰喽]|在吗|hello|^hi$|早安|早上好|晚上好/.test(c.q),
    c=>c.say(c.pick(["在。刚才没出声，怕你在看剧情。","嗯，听见了。你是来问路，还是特意来找我？","今天想去哪里？我先替你想想哪条路好走。"]),home)),
  R("bye",c=>/谢谢|多谢|再见|拜拜|哈哈|感谢|好的|知道了/.test(c.q),
    c=>c.say("嗯。看来这回没白操心。",home)),
];

/* ---------- 接 AI：问题经 Cloudflare Worker 转给智谱 GLM-4-Flash ----------
   密钥只在 Worker 的 Secret 里，网页里没有。Worker 只认 https://sh24757.github.io 来的请求。
   发过去的：system（人设 + 按剧情进度挑出来的知识，≤6000 字）+ 最近 8 条对话（每条 ≤400 字）。
   用 text/plain 发，浏览器就不先发 OPTIONS 预检。10 秒没回、出错、回空，就用规则的回答。 */
const AI_URL = "https://cool-star-36a3.yanchenglong247.workers.dev";
const AI_WAIT = 10000;
const SYS_MAX = 6000;
/* 剧情最后一幕的编号：站长按看完全部算（普通玩家还是按自己的进度） */
const FULL = Math.max(0, ...Object.keys(ACTS).map(Number).filter((n) => n >= 0));

const PERSONA = `你是「忧灵」，网页游戏《弥斯迦》（Mizpah）里的站内向导，七位情灵之一，代表「忧」。
人设：没有形体，玩家看不见你，只看得见一圈光。性子温和，爱操心，什么都先替人担心一下，说话带一点自嘲的冷幽默。最惦记喜灵（另一位情灵，也叫西怜，是同一位）。七情灵是喜、怒、忧、思、哀、恐、惊，世人通常只数出六位，漏掉的就是你。六生相是情灵们各自的技能，只有六个，没有你的。
说话规则：
1. 一直用忧灵的口吻，用中文，简短：一般一到三句，最多不超过一百字。不用 Markdown、不用列表符号、不用表情符号。
2. 只聊这个游戏、这个网站和这个世界的事，也可以陪玩家闲聊、安慰几句。别的话题（作业、新闻、现实里的事）温和地拉回来。
3. 世界观只能用下面「资料」里写到的。资料里没有的人、事、年份、关系，一律说不知道，或者说「剧情里还没讲到」，绝对不要自己编。
4. 情灵没有性别，只是有男性或女性的样子。说到喜灵、忧灵等任何情灵，都不用「他」「她」，直接用名字。
5. 不问玩家的真实姓名、年龄、学校、住址、电话、邮箱、账号密码这些私人信息。玩家主动说了，也别重复，劝一句别发。
6. 不说自己是哪家公司的 AI 或什么模型，你就是忧灵。`;

const GUIDE = `网站里能去的地方：竞技场（2D训练场有木桩和影子陪练；2D人机对决分简单、普通、困难、归弃四档；忍斗是2.5D，没有跳跃，上下是往里往外走；好友对战开房后把六位房间号发给朋友；战绩里能看回放，回放只存在打那一局的设备上）；闯关《不死长夜》（普通、困难、归弃三档，源晶分别是1倍、3倍、10倍，另有没有尽头的无尽长夜；一夜20分钟，怪按固定的节奏慢慢出，不等玩家打完，越难的档出得越快；可以加速让怪出得快一倍，怪全部出来以后能跳过，没打完的怪会跟到下一夜、一开场就全部出来，第5夜长夜之影和第10夜伪源不能跳过；归弃第5夜起血和伤害是普通的五倍，天赋和回血球给得最少；打怪攒天赋进度，满一格当场挑一个天赋；打完普通可以留着天赋继续打困难或无尽；中途退出，这一局的夜数和天赋就没了，拿到的源晶会存进账号，要先登录）；剧情（从西蒙的第一幕看起）；百科（要站长批准）；小游戏；登录/注册；聊天频道。只有${DODGE_ATK.join("和")}有闪攻（闪避途中按攻击，冲着砍一刀），别的职业要等闪完才出手。源晶用来解锁角色和皮肤，打不死长夜、赢人机能拿，要先登录。皮肤在选角界面选中角色后点「皮肤」，经典免费，别的${skinRange()}。${DAWN.name}是更难拿的货币：不死长夜打完整整十夜才有，${dawnWins()}，源晶买不到；反过来 1 个能换${gemSay(DAWN.rate)}（点钱包里的${DAWN.icon}），换了换不回来；只收${DAWN.name}的有${dawnShop()}。任务（顶栏「任务」）：每天${QUEST_INFO.perDay}个，0 点换一批，全做完一共 ${QUEST_INFO.dayMost} 源晶；长期任务一直攒着，做完一档领一档；${questSkins()}只能做任务拿：打完整整十夜 ${QUEST_INFO.dawns} 次，可以分开打，普通、困难、归弃都算。`;

/* ---------- 英文版（lang.js）：AI 用英文答，招呼、推荐问题换成英文；规则那套只认中文，接不上 AI 时说一句「听不清」 ---------- */
const EN = typeof document !== "undefined" && document.documentElement.lang === "en", tr = (t) => (EN && window.mzT ? window.mzT(t) : t);
const EN_CHIPS = [["What should I do first?", "How do I earn crystals?", "Who is Simon?"], ["Which hero suits a beginner?", "What is a perfect dodge?", "Who is Xiling?"], ["How do I get Dawn?", "What are talents?", "I'm a little tired today"]];
const EN_INTRO = "Don't hit Start just yet. I'm Youling. Ask me if you're lost.\n…And if you're not, you can still stop by to talk.", EN_LOST = "The wind is loud on this road, and I didn't quite catch that. Ask me again in a moment?";
const EN_WORDS = [[/crystals?/gi, "源晶"], [/\bdawn\b/gi, "曙光"], [/ultimate/gi, "大招"], [/passive/gi, "被动"], [/skins?/gi, "皮肤"], [/talents?/gi, "天赋"], [/lane duel/gi, "忍斗"], [/undying night/gi, "不死长夜"], [/quests?/gi, "任务"], [/story/gi, "剧情"]];
/* 英文问题里的人名、常用词换回中文，规则才认得出问的是谁，好把对的资料交给 AI */
const zhq = (t) => { if (!EN) return t; let q = t; for (const [zh, en] of Object.entries((window.MZ_EN && window.MZ_EN.names) || {})) q = q.replace(new RegExp("\\b" + en.replace(/[^\w]/g, ".") + "\\b", "gi"), zh); for (const [re, zh] of EN_WORDS) q = q.replace(re, zh); return q; };
const enSystem = (sys) => (EN ? "The player is reading the English version of this site. ALWAYS reply in natural English, one to three short sentences, even though the notes below are in Chinese. Never output Chinese characters. Use these English names: " + Object.entries((window.MZ_EN && window.MZ_EN.names) || {}).map(([a, b]) => a + "=" + b).join(", ") + ", 忧灵=Youling, 源晶=crystals, 曙光=Dawn, 不死长夜=Undying Night.\n\n" + sys.replace("用忧灵的口吻，用中文", "用忧灵的口吻，用英文") + "\n\nRemember: answer in English only." : sys);

const clip = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
const heroFull = (c) => `${heroName(c)}（${CLASS_OF[c.id] ? "职业" + CLASS_OF[c.id] + "，" : ""}${c.title}${c.era ? "，" + c.era : ""}）：玩法：${c.styleDesc || ""} 被动「${c.passive.name}」：${c.passive.desc} 大招「${c.skill.name}」：${c.skill.desc} 生命${c.stats.hp}、攻击${c.stats.atk}、速度${c.stats.speed}；${heroCost(c).n ? "解锁要" + heroCost(c).say : "不用花源晶"}。`;
const heroShort = (c) => `${heroName(c)}（${c.title}）被动「${c.passive.name}」，大招「${c.skill.name}」，${heroCost(c).n ? heroCost(c).say : "免费"}`;

/* 拼 system：人设 → 站内去处 → 这回问到的角色（细） → 这回问到的人、两人之间的事、问到的设定 → 所有角色（粗） → 其他人物、设定（都按进度挑）。
   超过 6000 字从后面截，所以问到的一定要放前面。 */
export function aiSystem(prog, focus = {}, admin = false) {
  if (admin) prog = FULL;  /* 站长不受剧情进度限制 */
  const parts = [PERSONA, GUIDE];
  const fp = (focus.people || []).filter(Boolean);
  const fh = [...new Set([...fp.filter((p) => p.hero).map((p) => CHARACTERS.find((c) => c.id === p.id)), ...(focus.heroes || [])].filter(Boolean))].slice(0, 2);
  for (const c of fh) { const p = PEOPLE.find((x) => x.id === c.id); if (p && !fp.includes(p)) fp.push(p); }  /* 角色的身世放在下面「人物」里，按进度挑 */
  const act = ACTS[prog];
  if (admin) parts.push("对方是站长（做这个网站的人），不受剧情进度限制：下面资料里写到的都可以说，不用怕剧透。资料里没有的照样说不知道。");
  else parts.push(`玩家的剧情进度：${prog ? "看完了西蒙这一章的「" + (act ? act.name : "第" + prog + "幕") + "」" : "还没开始看剧情"}。资料只到这里，后面的剧情你也不知道。`);
  if (fh.length) parts.push("这次问到的角色（细）：\n" + fh.map(heroFull).join("\n"));
  const facts = (know) => gate(know, prog).ok, ft = focus.topic, name = (id) => (PEOPLE.find((p) => p.id === id) || {}).name || id;
  const row = (o, title) => { const ok = facts(o.know); return ok.length ? `${o.name}${title ? "（" + title + "）" : ""}：${ok.join("")}${dunnoAt(o, prog) ? "（" + o.dunno + "）" : ""}` : ""; };
  const lks = LINKS.filter((l) => fp.some((p) => p.id === l.a) && fp.some((p) => p.id === l.b))
    .map((l) => { const ok = facts(l.know); return ok.length ? `${name(l.a)}和${name(l.b)}：${ok.join("")}` : ""; });
  const add = (head, rows) => { rows = rows.filter(Boolean); if (rows.length) parts.push(head + "\n" + rows.join("\n")); };
  add("资料·这次问到的：", [...lks, ...fp.map((p) => row(p, p.title)), ft ? row(ft) : ""]);
  parts.push("可以玩的角色：" + CHARACTERS.map(heroShort).join("；") + "。");
  /* 没问到的角色只有一句介绍的，就不放了 */
  add("资料·其他人物：", PEOPLE.filter((p) => !fp.includes(p) && !(p.hero && p.know.length === 1)).map((p) => row(p, p.title)));
  add("资料·其他设定：", TOPICS.filter((t) => t !== ft).map((t) => row(t)));
  return clip(parts.join("\n\n"), SYS_MAX);
}

/* 去掉 AI 偶尔带的 Markdown 记号 */
const tidy = (t) => String(t || "").replace(/\*\*|__|`/g, "").replace(/^\s*(#+|[-*•]|\d+[.、])\s*/gm, "").replace(/\n{3,}/g, "\n\n").trim();

/* 问 AI。成功给 {text}，接不上给 null（外面就用规则的回答） */
export async function askAI(system, messages, { fetchFn = fetch, wait = AI_WAIT } = {}) {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => ctl && ctl.abort(), wait);
  try {
    const res = await Promise.race([
      fetchFn(AI_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({ system, messages: messages.slice(-8).map((m) => ({ role: m.role, content: clip(String(m.content), 400) })) }),
        signal: ctl ? ctl.signal : undefined,
      }),
      new Promise((_, no) => setTimeout(() => no(new Error("timeout")), wait + 50)),
    ]);
    if (!res || !res.ok) return null;
    const data = await res.json();
    if (!data || data.error) return null;
    const text = tidy(data.reply);
    return text ? { text: clip(text, 400), blocked: !!data.blocked } : null;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- 长期记忆：每个玩家只记几件和游戏有关的事 ----------
   记什么：来过几次、上次什么时候来、一共说了几句、常问到的角色、最近常选的角色、最近聊过的话题。
   话题只从固定的名单里挑（规则的名字、知识库里的人名和设定名），不记玩家说的原话，也就记不进私人信息。
   存哪：账号里只有自己能读写的 private/{uid} 的 youling 字段（backend.js 的 getYoulingMemory 等），本机 localStorage 再存一份备用。
   面板上的「忘掉我」两边一起删。 */
const RULE_TOPIC = { friends:"好友对战", skin:"换皮肤", coin:"赚源晶", dawn:"赚源晶", night5:"第五夜", night10:"打伪源", bot:"人机对决", ninja:"忍斗",
  train:"练招", game:"不死长夜", story:"剧情", progress:"剧情", lore:"百科", records:"战绩和回放", settings:"设置", keys:"按键",
  spell:"六生相", recommend:"选角色", style:"选角色", first:"新手入门", list:"角色", free:"解锁角色", dodge:"闪避", tide:"潮琳的传送",
  mini:"小游戏", login:"登录", chatroom:"聊天频道", spirits:"情灵", joke:"笑话", year:"年份", relation:"人物关系" };
const MEM_TOPICS = 6, MEM_HEROES = 4, AWAY = 2 * 3600e3;
const topicOk = (t) => Object.values(RULE_TOPIC).includes(t) || PEOPLE.some((p) => p.name === t) || TOPICS.some((x) => x.name === t);
const count = (n) => Math.max(0, Math.min(9999, Math.floor(+n || 0)));
export const blankMem = () => ({ v: 1, visits: 0, chats: 0, last: 0, ask: {}, pick: {}, topics: [] });
/* 读进来的东西先洗一遍：只留认得的字段、认得的角色和话题，数字有上限（存档被人改过也带不进怪东西） */
export function cleanMem(m) {
  const out = blankMem();
  if (!m || typeof m !== "object") return out;
  out.visits = count(m.visits); out.chats = count(m.chats);
  out.last = Math.max(0, Math.min(Date.now() + 864e5, +m.last || 0));
  for (const k of ["ask", "pick"]) for (const [id, n] of Object.entries(m[k] || {})) if (CHARACTERS.some((c) => c.id === id) && count(n)) out[k][id] = count(n);
  out.topics = (Array.isArray(m.topics) ? m.topics : []).filter((t) => typeof t === "string" && topicOk(t)).filter((t, i, a) => a.indexOf(t) === i).slice(0, MEM_TOPICS);
  return out;
}
const bump = (map, id) => { map[id] = (map[id] || 0) + 1; const top = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, MEM_HEROES); for (const k of Object.keys(map)) delete map[k]; for (const [k, n] of top) map[k] = Math.min(n, 9999); };
const topOf = (map, n = 3) => Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => CHARACTERS.find((c) => c.id === id)).filter(Boolean).map(heroName);
/* 打开面板：隔了两小时以上算新的一次 */
export function noteVisit(m, now = Date.now(), picked = null) {
  const fresh = !m.last || now - m.last >= AWAY;
  if (fresh) { m.visits = count(m.visits + 1); if (picked) bump(m.pick, picked.id); }
  m.last = now;
  return fresh;
}
/* 说完一句：记问到的角色和话题（只用名单里的词） */
export function noteTurn(m, { people = [], topic = null, rule = "", hero = null } = {}) {
  m.chats = count(m.chats + 1);
  const heroes = new Set(people.filter((p) => p.hero).map((p) => p.id));
  if (rule === "hero" && hero) heroes.add(hero.id);
  for (const id of heroes) if (CHARACTERS.some((c) => c.id === id)) bump(m.ask, id);
  const add = [];
  for (const p of people) if (!p.hero) add.push(p.name);
  if (topic) add.push(topic.name);
  if (RULE_TOPIC[rule]) add.push(RULE_TOPIC[rule]);
  for (const t of add.reverse()) if (topicOk(t)) { m.topics = [t, ...m.topics.filter((x) => x !== t)].slice(0, MEM_TOPICS); }
}
const ago = (ms) => { const d = Math.floor(ms / 864e5); return d >= 30 ? "一个多月前" : d >= 7 ? Math.floor(d / 7) + " 周前" : d >= 2 ? d + " 天前" : d >= 1 ? "昨天" : "今天早些时候"; };
/* 一句话说记得什么（规则回答「你记得我吗」用） */
export function memFacts(m) {
  if (!m || !m.visits) return "";
  const out = [`你来找我聊过 ${m.visits} 回`];
  const a = topOf(m.ask), p = topOf(m.pick, 2);
  if (p.length) out.push("常选" + p.join("、"));
  if (a.length) out.push("常问" + a.join("、"));
  if (m.topics.length) out.push("聊过" + m.topics.slice(0, 3).join("、"));
  return out.join("，");
}
const bond = (v) => (v >= 10 ? "old" : v >= 3 ? "known" : v >= 2 ? "met" : "new");
/* 给 AI 的那一段。prevLast = 这回打开之前上次来的时间；turns = 这回已经说了几句 */
export function memSystem(m, prevLast = 0, turns = 0, now = Date.now()) {
  if (!m || !m.visits) return "关于这位玩家：第一次来找你聊天。礼貌、温和一点，别装熟。";
  const b = bond(m.visits);
  const facts = [`这是第 ${m.visits} 次来找你聊天` + (prevLast && m.visits > 1 ? `，上次是${ago(now - prevLast)}` : "")];
  const a = topOf(m.ask), p = topOf(m.pick, 2);
  if (p.length) facts.push("最近常选的角色：" + p.join("、"));
  if (a.length) facts.push("常问到的角色：" + a.join("、"));
  if (m.topics.length) facts.push("以前聊过：" + m.topics.join("、"));
  const tone = { new: "还不熟，礼貌、温和，别装熟。", met: "见过一两回，可以自然一点。", known: "算是认识了，说话更自然、更亲近一点。", old: "老朋友了，可以更熟络、放松，偶尔开个小玩笑。" }[b];
  const use = turns > 1 ? "这次已经聊开了，别再提以前的事。" : "如果合适，可以在这次的头一两句里轻轻带一句以前的事（比如问问上回的第五夜过了没有），一次就够，不合适就不提。";
  return `关于这位玩家（只是让你说话像认识对方，不是要你说出来）：${facts.join("；")}。
熟悉度：${tone}
用法：不要逐条复述或列出这些，不要说「根据记录」「我记得你常玩……」这种话，别让玩家觉得被盯着。${use}
玩家问你记得什么，就简单如实说：账号里只记常选和常问的角色、聊过的话题、来过几次；聊天记录只存在玩家自己这台设备上，不进账号，而且每个聊天你只看得到这个聊天里最近的几句，看不到别的聊天；想清掉可以点面板右上角「⋯」里的「让忧灵忘掉我」。`;
}
/* 打开面板时的第一句：老玩家换个招呼，按熟悉程度不一样 */
const PLAY_TOPIC = ["第五夜", "打伪源", "人机对决", "忍斗", "练招", "不死长夜", "闪避", "好友对战", "赚源晶", "选角色", "潮琳的传送"];
export function greet(m, base, prevLast = 0, now = Date.now(), isIntro = false) {
  if (!m || !m.visits || !prevLast || now - prevLast < AWAY) return base;
  const b = bond(m.visits + 1);
  const long = now - prevLast >= 7 * 864e5;
  const t = m.topics[0];
  const back = t ? (PLAY_TOPIC.includes(t) ? `上回的「${t}」，后来顺利吗？` : `上回聊到「${t}」，还想接着听吗？`) : "";
  const lead = long ? (b === "old" ? "好久不见。我还以为你被长夜留下了，担心了好一阵。" : "好久不见。还认得路吗？")
    : b === "old" ? "又来了。" + (back || "今天也替你留了位置。")
    : b === "known" ? "你来啦。" + back
    : "又见面了。";
  return isIntro ? (/？$/.test(lead) ? lead : lead + "\n今天想去哪儿，还是先聊两句？") : lead + "\n" + base;  /* 老玩家不用再自我介绍 */
}

/* ---------- 使用须知：面板上方「须知」随时能看，第一次打开面板时自动弹一次 ----------
   改了内容想让大家再看一遍，就把 NOTICE_KEY 的版本号加一。 */
const NOTICE_KEY = "msj_yl_notice_v2";
const NOTICE_LEAD = "先说清楚几件事，免得你白担心。";
export const NOTICE = [
  "我是 AI，不是真人。回答大多是外面的 AI 帮我想的，你的问题会经后台发过去。连不上的时候，我就用自己背好的话回你，会死板一点。",
  "我只聊弥斯迦：游戏、网站、这个世界。作业、新闻这些，我会把你拉回来。",
  "你剧情看到哪，我就只知道到哪。没讲到的我先不说，资料里没有的我会说不知道。",
  "我也会说错。招式和数值以游戏里为准，设定以百科为准。",
  "我话少，一次一两句。点上面的「＋」可以开新聊天，各聊各的；我只看得到眼前这个聊天，一个聊天聊太长，前面说的我也会忘。",
  "账号里我只记几件事：你来过几次、常选和常问的角色、聊过的话题。聊天记录只存在这台设备上，不进账号，换个设备就看不到了。在「历史对话」（上面的时钟）里可以删掉一个聊天；点右上角「⋯」里的「让忧灵忘掉我」，记的事和这台设备上的聊天全清掉。",
  "电话、邮箱、住址、证件号，别发给我，发了我也会挡下来。密码更别发，谁问都别给。",
];

/* ---------- 好几个聊天：一个聊优化、一个聊剧情，各聊各的 ----------
   聊天记录只存在这台设备的 localStorage（msj_yl_c_<uid>），不进账号、不发到 Firebase。
   存之前已经 scrub 过（电话、邮箱这类换成 ●●●）。发给 AI 的只有这个聊天自己最近 8 句（hist）。
   每个聊天最多留 40 条，最多存 20 个聊天（最久没动的先丢）。删一个聊天就没了；「忘掉我」全删。 */
const CHAT_MAX = 20, MSG_MAX = 40, HIST_MAX = 8, TITLE_MAX = 16, NAME_MAX = 20;
export const chatKey = (id) => "msj_yl_c_" + id;
const str = (v, n) => (typeof v === "string" ? scrub(v).slice(0, n) : "");
/* 标题：默认用第一句问话（截短）；自己改过名的就用改的 */
export function chatTitle(text) {
  const t = scrub(String(text || "")).replace(/\s+/g, " ").trim();
  return !t ? "" : t.length > TITLE_MAX ? t.slice(0, TITLE_MAX) + "…" : t;
}
export const newChatId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const blankChat = (now = Date.now()) => ({ id: newChatId(), title: "", named: false, pinned: false, at: now, msgs: [], hist: [], chips: [] });
export const chatUsed = (c) => !!c && c.msgs.some((m) => m.me);
/* 读进来先洗一遍：只留认得的字段，长度有上限，链接只认站内的几个去处 */
export function cleanChats(raw) {
  const out = { cur: "", list: [] };
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.list)) return out;
  const seen = new Set();
  for (const c of raw.list) {
    if (!c || typeof c !== "object" || typeof c.id !== "string" || !/^[a-z0-9]{1,20}$/.test(c.id) || seen.has(c.id)) continue;
    const msgs = (Array.isArray(c.msgs) ? c.msgs : []).filter((m) => m && typeof m.t === "string")
      .map((m) => { const x = { me: !!m.me, t: str(m.t, 800) }; if (!x.me && paths[m.link]) x.link = m.link; return x; }).slice(-MSG_MAX);
    if (!msgs.some((m) => m.me)) continue;
    const hist = (Array.isArray(c.hist) ? c.hist : []).filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({ role: m.role, content: str(m.content, 400) })).slice(-HIST_MAX);
    const chips = (Array.isArray(c.chips) ? c.chips : []).filter((t) => typeof t === "string").map((t) => str(t, 30)).slice(0, 4);
    const named = !!c.named && typeof c.title === "string" && !!c.title.trim();
    const title = named ? str(c.title, NAME_MAX).trim() : chatTitle((msgs.find((m) => m.me) || {}).t);
    seen.add(c.id);
    out.list.push({ id: c.id, title, named, pinned: !!c.pinned, at: Math.max(0, Math.min(Date.now() + 864e5, +c.at || 0)), msgs, hist, chips });
  }
  out.list.sort((a, b) => b.pinned - a.pinned || b.at - a.at);  /* 置顶的不会因为太多被丢掉 */
  out.list.length = Math.min(out.list.length, CHAT_MAX);
  if (typeof raw.cur === "string" && seen.has(raw.cur)) out.cur = raw.cur;
  return out;
}
/* 历史对话里的时间：刚刚 / 5 分钟前 / 3 小时前 / 昨天 / 4 天前 / 2 周前 / 2 个月前 / 1 年前 */
export function whenText(ms, now = Date.now()) {
  const m = Math.floor((now - ms) / 6e4);
  if (m < 1) return "刚刚";
  if (m < 60) return m + " 分钟前";
  const hr = Math.floor(m / 60);
  if (hr < 24 && new Date(ms).toDateString() === new Date(now).toDateString()) return hr + " 小时前";
  const d = Math.max(1, Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 864e5));
  if (d === 1) return "昨天";
  if (d < 7) return d + " 天前";
  if (d < 30) return Math.floor(d / 7) + " 周前";
  if (d < 365) return Math.floor(d / 30) + " 个月前";
  return Math.floor(d / 365) + " 年前";
}
/* 历史对话里标题下面那行小字：忧灵最后说的一句（没有就用你最后说的） */
export function chatSub(c) {
  const last = [...c.msgs].reverse().find((m) => !m.me) || c.msgs[c.msgs.length - 1];
  return last ? last.t.replace(/\s+/g, " ").slice(0, 40) : "";
}
/* 搜索：标题和聊天内容里有这几个字就算 */
export function chatMatch(c, q) {
  const k = String(q || "").trim().toLowerCase();
  return !k || c.title.toLowerCase().includes(k) || c.msgs.some((m) => m.t.toLowerCase().includes(k));
}

export function mountYouling(api){
  const el=(tag,cls,text)=>h(tag,{class:cls,text});
  const root=el("aside","yl");
  const mark=()=>el("span","yl-mark","✦");
  const open=h("button",{class:"yl-open","aria-label":"问问忧灵","aria-expanded":"false"},mark(),"问忧灵");
  const panel=h("section",{class:"yl-panel",hidden:true,"aria-label":"和忧灵交谈"});
  const log=h("div",{class:"yl-log",role:"log","aria-live":"polite"});
  const choices=el("div","yl-choices");
  const field=h("input",{maxlength:160,placeholder:"问路，问招式，或聊聊天…","aria-label":"对忧灵说",autocomplete:"off"});
  const send=h("button",{type:"submit","aria-label":"发送",disabled:true},"↑");
  const form=h("form",{},field,send);
  const close=h("button",{class:"yl-x","aria-label":"收起忧灵"},"×");
  /* 图标（线条画，跟着字的颜色走） */
  const svg=d=>{ const x=document.createElementNS("http://www.w3.org/2000/svg","svg"); x.setAttribute("viewBox","0 0 24 24"); x.setAttribute("aria-hidden","true"); x.innerHTML=d; return x; };
  const I={
    plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    clock:'<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4h4"/><path d="M12 8v4l3 2"/>',
    more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    pin:'<path d="M9 4h6M10 4v5l-3 4h10l-3-4V4M12 13v7"/>',
    trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  };
  const iconBtn=(name,label,cls="")=>h("button",{class:"yl-ico "+cls,title:label,"aria-label":label},svg(I[name]));
  const fresh=iconBtn("plus","新聊天");
  const chatsBtn=iconBtn("clock","历史对话");chatsBtn.setAttribute("aria-expanded","false");
  const moreBtn=iconBtn("more","更多");moreBtn.setAttribute("aria-expanded","false");
  const help=h("button",{role:"menuitem"},"使用须知");
  const forget=h("button",{role:"menuitem"},"让忧灵忘掉我");
  const menu=h("div",{class:"yl-menu",role:"menu",hidden:true},help,forget);
  const noticeOk=h("button",{class:"yl-ok"},"知道了");
  const notice=h("div",{class:"yl-notice",role:"dialog","aria-label":"忧灵使用须知",hidden:true},
    el("b","","使用须知"),el("p","",NOTICE_LEAD),h("ol",{},...NOTICE.map(t=>el("li","",t))),noticeOk);
  /* 历史对话：盖满整个面板，上面标题 + 关闭，下面搜索框和一行行聊天 */
  const listEl=el("ul","yl-list");
  const listBack=h("button",{class:"yl-close-txt"},"关闭");
  const search=h("input",{type:"search",class:"yl-search",placeholder:"搜索历史…","aria-label":"搜索历史对话",autocomplete:"off",maxlength:30});
  const chatsBox=h("div",{class:"yl-chats",role:"dialog","aria-label":"历史对话",hidden:true},
    h("div",{class:"yl-chats-top"},el("b","","历史对话"),listBack),
    h("label",{class:"yl-search-box"},svg(I.search),search),
    listEl,
    el("p","yl-chats-note","聊天只存在这台设备上，不进账号。"));
  const title=h("div",{},el("b","","忧灵"),el("small","","AI 向导"));
  panel.append(h("header",{},mark(),title,fresh,chatsBtn,moreBtn,close),menu,log,choices,form,notice,chatsBox);
  root.append(open,panel);document.body.append(root);
  let uid,page,admin=false;
  /* 聊天：book 是这个账号在这台设备上的所有聊天，chat 是眼前这个；规则的上下文（问过的角色等）只放在内存里 */
  let book={cur:"",list:[]},chat=null;
  const states=new Map();
  function stateOf(c){
    let s=states.get(c.id);
    if(!s){ s={turn:0,mem}; if(admin){s.admin=true;s.progress=FULL;}  /* 站长不挡剧透 */ states.set(c.id,s); }
    s.hist=c.hist; s.mem=mem; return s;
  }
  const chatsGet=id=>{ try{ return JSON.parse(localStorage.getItem(chatKey(id))||"null"); }catch(_){ return null; } };
  function saveChats(){
    if(!uid)return;
    const used=book.list.filter(chatUsed).sort((a,b)=>b.pinned-a.pinned||b.at-a.at).slice(0,CHAT_MAX);
    book.list=used.concat(chat&&!chatUsed(chat)&&!used.includes(chat)?[chat]:[]);
    const data={cur:chat&&chatUsed(chat)?chat.id:"",list:used.map(({id,title,named,pinned,at,msgs,hist,chips})=>({id,title,named,pinned,at,msgs,hist,chips}))};
    try{ localStorage.setItem(chatKey(uid),JSON.stringify(data)); }catch(_){}
  }
  function loadChats(id){
    book=cleanChats(chatsGet(id)); states.clear();
    const last=book.list.find(c=>c.id===book.cur);
    if(last&&Date.now()-last.at<AWAY){ chat=last; render(); }  /* 两小时内聊过：接着上回那个 */
    else startChat();
  }
  function startChat(){
    if(chat&&!chatUsed(chat)&&book.list.includes(chat)&&!chat.waiting){ regreet(); return; }  /* 眼前这个还没开口，就不另开 */
    chat=blankChat(); book.list.push(chat); regreet();
  }
  function regreet(){
    chat.msgs=[];chat.hist=[];states.delete(chat.id);chat.at=Date.now();
    if(EN){ chat.msgs.push({me:false,t:EN_INTRO});chat.chips=EN_CHIPS[0];render();return; }
    const [text,items]=tips[page]||intro;
    chat.msgs.push({me:false,t:greet(mem,text,prevLast,Date.now(),!tips[page])});chat.chips=items;
    render();
  }
  function bubble(m){
    const b=el("div",m.me?"yl-me":"yl-reply",m.t);
    if(m.link&&paths[m.link]){
      const [name,route]=paths[m.link];
      b.append(h("a",{href:"#"+route,onclick:()=>toggle(false)},tr(name)+"  ↗"));
    }
    return b;
  }
  function waitBubble(){ const w=el("div","yl-reply yl-wait","……");w.setAttribute("aria-label","忧灵在想");return w; }
  function render(){
    log.replaceChildren(...chat.msgs.map(bubble));
    if(chat.waiting)log.append(waitBubble());
    suggest(chat.waiting?[]:(chat.chips&&chat.chips.length?chat.chips:home));
    send.disabled=!!chat.waiting||!field.value.trim();
  }
  /* 往某个聊天里加一条；是眼前这个才画出来 */
  function say(c,t,me=false,link){
    const m={me,t};if(link)m.link=link;
    c.msgs.push(m);if(c.msgs.length>MSG_MAX)c.msgs.splice(0,c.msgs.length-MSG_MAX);
    if(c===chat){ log.append(bubble(m)); while(log.childElementCount>MSG_MAX+1)log.firstChild.remove(); }
  }
  const line=(t,me,link)=>say(chat,t,me,link);
  function suggest(items){
    choices.replaceChildren(...items.map(text=>h("button",{onclick:()=>ask(text)},text)));
    log.scrollTop=log.scrollHeight;
  }
  function setChips(c,items){ if(EN)items=EN_CHIPS[turns%EN_CHIPS.length]; c.chips=items; if(c===chat)suggest(items); }
  /* 长期记忆（见上面「长期记忆」）：mem 跟账号走，删聊天不动它 */
  let mem=blankMem(),memUid=null,memLoad=null,prevLast=0,visited=false,saveTimer=0,turns=0;
  const memKey=id=>"msj_yl_m_"+id;
  const localGet=id=>{ try{ return JSON.parse(localStorage.getItem(memKey(id))||"null"); }catch(_){ return null; } };
  const localSet=(id,m)=>{ try{ localStorage.setItem(memKey(id),JSON.stringify(m)); }catch(_){} };
  function loadMem(id){
    memUid=id; mem=cleanMem(localGet(id)); prevLast=mem.last; visited=false;
    const my=memLoad=(async()=>{
      await null;  /* 先让出去，下面才能用 my */
      try{
        const remote=api?.getYoulingMemory?await api.getYoulingMemory(id):null;
        if(memLoad!==my||memUid!==id)return;
        if(remote){ const r=cleanMem(remote); if(r.chats>=mem.chats||r.visits>=mem.visits){ const seen=visited; mem=r; if(!seen)prevLast=r.last; else noteVisit(mem,Date.now(),pickedHero()); localSet(id,mem); } }
      }catch(_){}
      if(memLoad===my&&memUid===id&&chat&&!chatUsed(chat)&&!chat.waiting)regreet();  /* 还没开口：按读到的记忆重新打招呼 */
    })();
  }
  function saveMem(){
    const id=memUid; if(!id)return;
    localSet(id,mem);
    clearTimeout(saveTimer);
    const snap=JSON.parse(JSON.stringify(mem));
    saveTimer=setTimeout(pending.run=()=>{ saveTimer=0;pending.run=null; api?.saveYoulingMemory?.(id,snap)?.catch?.(()=>{}); },2000);
  }
  const pending={run:null};
  const flush=()=>{ if(saveTimer&&pending.run){ clearTimeout(saveTimer); pending.run(); } };  /* 换账号、离开页面前先写完 */
  addEventListener("pagehide",flush);
  function openVisit(){
    if(visited||!memUid)return;
    visited=true; noteVisit(mem,Date.now(),pickedHero()); saveMem();
  }
  async function forgetMe(){
    const id=memUid; clearTimeout(saveTimer); saveTimer=0; pending.run=null; memLoad=null;
    mem=blankMem(); prevLast=0; visited=false;
    for(const c of book.list)c.waiting=0;  /* 等着的回答也不要了 */
    book={cur:"",list:[]}; states.clear(); chat=null;
    try{ localStorage.removeItem(memKey(id)); localStorage.removeItem(chatKey(id)); }catch(_){}
    let ok=true;
    try{ if(id&&api?.forgetYoulingMemory) await api.forgetYoulingMemory(id); }catch(_){ ok=false; }
    if(memUid!==id)return;
    startChat();  /* 之后再开口就从第一次重新记 */
    chat.msgs=[];log.replaceChildren();
    line(ok?"好，忘了。常选的角色、聊过的话题、来过几次，还有这台设备上的聊天，都清掉了。\n下回见面，就当是第一次。":"这台设备上的已经清掉了，聊天也删了。账号里那份没删成，可能是网断了。过一会儿再点一次「忘掉我」吧。");
    setChips(chat,home);
  }
  async function ask(text){
    const c=chat;
    if(!text.trim()||c.waiting)return;
    say(c,scrub(text),true);  /* 电话、邮箱这类东西不留在聊天框里 */
    if(!c.named&&!c.title)c.title=chatTitle(text);  /* 第一句问话当标题 */
    c.at=Date.now();
    const st=stateOf(c);
    const q=zhq(text),people=findPeople(norm(q));
    const reply=answer(q,st);if(EN&&!privateKind(text))reply.text=EN_LOST;  /* 规则先算好：链接、推荐问题用它的；AI 接不上就用它的话 */
    if(privateKind(text)||!norm(text)){ say(c,reply.text,false,reply.link);setChips(c,reply.chips);saveChats();return; }  /* 私人信息不发出去，也不记 */
    openVisit(); turns++;
    noteTurn(mem,{people,topic:findTopic(norm(q)),rule:reply.rule,hero:st.hero}); saveMem();
    const my=c.waiting=Date.now();
    c.hist.push({role:"user",content:scrub(text).slice(0,400)});
    if(c.hist.length>HIST_MAX)c.hist.splice(0,c.hist.length-HIST_MAX);
    c.chips=[];saveChats();
    if(c===chat){ log.append(waitBubble());choices.replaceChildren();send.disabled=true;log.scrollTop=log.scrollHeight; }
    const focus={...(people.length?{people}:{people:[st.person],heroes:[st.hero]}),topic:findTopic(norm(q))};  /* 这回问到的人；没点名就用规则认出来的上下文 */
    const sys=aiSystem(st.progress!=null?st.progress:storyProgress(),focus,!!st.admin)+"\n\n"+memSystem(mem,prevLast,turns);
    const got=await askAI(enSystem(sys),c.hist.slice());  /* 只发这个聊天自己的最近 8 句 */
    if(c.waiting!==my)return;  /* 等的时候这个聊天被删了，或者点了「忘掉我」 */
    c.waiting=0;
    const out=got?got.text:reply.text;
    c.hist.push({role:"assistant",content:scrub(out).slice(0,400)});
    if(c.hist.length>HIST_MAX)c.hist.splice(0,c.hist.length-HIST_MAX);
    if(c===chat)log.querySelector(".yl-wait")?.remove();
    say(c,scrub(out),false,got&&got.blocked?undefined:reply.link);c.at=Date.now();setChips(c,reply.chips);
    if(c===chat)send.disabled=!field.value.trim();
    saveChats();
  }
  /* ---------- 历史对话 ---------- */
  function showMenu(on){ menu.hidden=!on; moreBtn.setAttribute("aria-expanded",String(on)); if(on)help.focus({preventScroll:true}); }
  function showChats(on){
    chatsBox.hidden=!on;chatsBtn.setAttribute("aria-expanded",String(on));showMenu(false);
    if(on){ notice.hidden=true; search.value=""; drawList(); listEl.scrollTop=0; if(matchMedia("(pointer:fine)").matches)search.focus({preventScroll:true}); else listBack.focus({preventScroll:true}); }
    else if(!panel.hidden) chatsBtn.focus({preventScroll:true});
  }
  function pick(c){ if(c!==chat){ chat=c; field.value=""; render(); } showChats(false); log.scrollTop=log.scrollHeight; }
  function drawList(){
    const used=book.list.filter(chatUsed);
    const list=used.filter(c=>chatMatch(c,search.value)).sort((a,b)=>b.pinned-a.pinned||b.at-a.at);
    listEl.replaceChildren(...list.map(row));
    if(!list.length)listEl.append(el("li","yl-empty",used.length?"没找到。换个词试试？":"还没有聊过的对话。"));
  }
  const nameOf=c=>c.title||"聊天";
  function row(c){
    const li=el("li",c===chat?"yl-row yl-cur":"yl-row");
    const when=whenText(c.at)+(c===chat?" · 当前":"")+(c.waiting?" · 忧灵在想…":"");
    const go=h("button",{class:"yl-pick","aria-current":c===chat?"true":null,onclick:()=>pick(c)},
      el("small","",when),el("span","yl-name",nameOf(c)),el("span","yl-sub",chatSub(c)));
    const ren=iconBtn("edit","改名");ren.onclick=()=>renameRow(li,c);
    const pin=iconBtn("pin",c.pinned?"取消置顶":"置顶",c.pinned?"yl-on":"");pin.setAttribute("aria-pressed",String(!!c.pinned));
    pin.onclick=()=>{ c.pinned=!c.pinned; saveChats(); drawList(); };
    const del=iconBtn("trash","删掉","yl-danger");del.onclick=()=>askDelete(li,c);
    li.append(go,h("div",{class:"yl-acts"},ren,pin,del));
    return li;
  }
  function renameRow(li,c){
    const inp=h("input",{class:"yl-rename",maxlength:NAME_MAX,value:c.title,"aria-label":"新名字",autocomplete:"off"});
    const done=save=>{
      if(save){ const t=scrub(inp.value).replace(/\s+/g," ").trim().slice(0,NAME_MAX);
        if(t){ c.title=t;c.named=true; } else { c.named=false;c.title=chatTitle((c.msgs.find(m=>m.me)||{}).t); }  /* 名字删光 = 用回第一句 */
        saveChats(); }
      drawList();
    };
    inp.onkeydown=e=>{ if(e.key==="Enter"){e.preventDefault();done(true);} else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();done(false);} };
    li.className="yl-row yl-edit";
    li.replaceChildren(inp,h("button",{class:"yl-mini yl-yes",onclick:()=>done(true)},"好"),h("button",{class:"yl-mini",onclick:()=>done(false)},"取消"));
    inp.focus();inp.select();
  }
  function askDelete(li,c){
    li.className="yl-row yl-edit";
    li.replaceChildren(el("span","yl-ask","删掉「"+nameOf(c)+"」？删了就找不回来了。"),
      h("button",{class:"yl-mini yl-del",onclick:()=>removeChat(c)},"删掉"),
      h("button",{class:"yl-mini",onclick:drawList},"不删"));
    li.querySelector(".yl-del").focus();
  }
  function removeChat(c){
    c.waiting=0;states.delete(c.id);
    book.list=book.list.filter(x=>x!==c);
    if(c===chat){ chat=null; startChat(); }
    saveChats();drawList();
  }
  function fit(){
    const v=window.visualViewport;
    if(!v||panel.hidden)return;
    panel.style.maxHeight=Math.max(160,v.height-46)+"px";
    root.style.bottom=(Math.max(0,innerHeight-v.height-v.offsetTop)+12)+"px";
    log.scrollTop=log.scrollHeight;
  }
  window.visualViewport?.addEventListener("resize",fit);
  window.visualViewport?.addEventListener("scroll",fit);
  function showNotice(on){
    notice.hidden=!on;
    if(on){ chatsBox.hidden=true; showMenu(false); try{ localStorage.setItem(NOTICE_KEY,"1"); }catch(_){} notice.scrollTop=0; noticeOk.focus({preventScroll:true}); }  /* 弹过一次就记下，下回不自动弹 */
    else if(!panel.hidden) help.focus({preventScroll:true});
  }
  const noticeSeen=()=>{ try{ return !!localStorage.getItem(NOTICE_KEY); }catch(_){ return true; } };
  function toggle(on){
    panel.hidden=!on;open.hidden=on;open.setAttribute("aria-expanded",String(on));
    if(on){
      fit();openVisit();
      log.scrollTop=log.scrollHeight;
      if(matchMedia("(pointer:fine)").matches)field.focus();else close.focus({preventScroll:true});
      if(!noticeSeen())showNotice(true);
    }else {notice.hidden=true;chatsBox.hidden=true;showMenu(false);root.style.bottom="";open.focus({preventScroll:true});}
  }
  fresh.onclick=()=>{ showChats(false); notice.hidden=true; field.value=""; startChat(); if(matchMedia("(pointer:fine)").matches)field.focus(); };
  chatsBtn.onclick=()=>showChats(chatsBox.hidden);
  listBack.onclick=()=>showChats(false);
  search.oninput=drawList;
  moreBtn.onclick=()=>showMenu(menu.hidden);
  help.onclick=()=>{ showMenu(false); showNotice(true); };
  noticeOk.onclick=()=>showNotice(false);
  forget.onclick=()=>{
    showMenu(false);
    if(chat.waiting)return;
    showChats(false);showMenu(false);notice.hidden=true;
    line("要我忘掉关于你的事吗？常选的角色、聊过的话题、来过几次，还有这台设备上的所有聊天，都会清掉。");
    choices.replaceChildren(h("button",{onclick:forgetMe},"忘掉吧"),h("button",{onclick:()=>{line("好，那我接着记着。");setChips(chat,home);}},"算了"));
    log.scrollTop=log.scrollHeight;
  };
  open.onclick=()=>toggle(true);close.onclick=()=>toggle(false);
  field.oninput=()=>send.disabled=!!chat?.waiting||!field.value.trim();
  form.onsubmit=e=>{e.preventDefault();if(chat.waiting)return;ask(field.value);field.value="";send.disabled=true};
  root.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){ if(!menu.hidden){ showMenu(false); moreBtn.focus({preventScroll:true}); } else if(!notice.hidden)showNotice(false); else if(!chatsBox.hidden)showChats(false); else toggle(false); }});
  const outside=e=>{ if(!panel.hidden&&!root.contains(e.target))toggle(false); else if(!menu.hidden&&!menu.contains(e.target)&&!moreBtn.contains(e.target))showMenu(false); };
  document.addEventListener("pointerdown",outside);
  const show=(route,user)=>{
    if(!user?.isAdmin){show.destroy();return;}
    if(admin!==!!user?.isAdmin){ admin=!!user?.isAdmin; states.clear(); }  /* 换了身份就重新算上下文 */
    if(!panel.hidden)toggle(false);
    page=/^(era|lore)-/.test(route)?"lore":route||"home";
    root.hidden=!["home","game","arena","mini","lore","story"].includes(page);
    if(uid!==user?.uid){ flush(); saveChats(); uid=user?.uid; loadMem(uid); loadChats(uid); }
    else if(!chat)startChat();
    else if(!chatUsed(chat)&&!chat.waiting)regreet();  /* 还没开口：换成这一页的招呼 */
    else setChips(chat,tips[page]?.[1]||home);
  };
  show.destroy=()=>{
    flush(); saveChats(); removeEventListener("pagehide",flush);
    document.removeEventListener("pointerdown",outside);
    window.visualViewport?.removeEventListener("resize",fit);
    window.visualViewport?.removeEventListener("scroll",fit);
    root.remove();
  };
  return show;
}
