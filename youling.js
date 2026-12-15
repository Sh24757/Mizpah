import { CHARACTERS } from "./characters.js?v=1797298540";
import { h } from "./util.js?v=1797298540";

const paths = {
  train:["去2D训练场","arena-train"], bot:["试试2D人机对决","arena-bot"], friends:["好友对战","arena-pvp"],
  game:["不死长夜","game"], lore:["翻开百科","lore"], story:["看西蒙的故事","story"],
  records:["查看战绩","arena-records"], mini:["挑个小游戏","mini"], login:["登录 / 注册","login"], chat:["进入聊天","chat"]
};
const home = ["第一次来","你是谁？","随便聊聊"];
const talk = ["你在担心什么？","讲个笑话","今天有点累"];
const more = ["为什么看不见你？","其他情灵呢？","随便聊聊"];
const play = ["怎么练招？","怎么赚源晶？","怎么和朋友玩？"];
const tips = {
  arena:["想找个肯站着挨打的对手？我替你问过了，木桩没意见。",play],
  game:["第一次过长夜？先试「十夜」。第五夜前，记得留意自己的血量。",["怎么通关？","换皮肤","怎么赚源晶？"]],
  lore:["数到第六位就停了？……再数数。",more],
  story:["你读到哪儿了？算了，我忍住，免得说漏了结局。",["剧情从哪看？","西蒙的被动","你是谁？"]],
  mini:["只想歇一小会儿？那就挑个小游戏吧。",talk]
};
const intro=["先别急着点开始。我是忧灵，路不熟可以问我。\n……路熟了，也可以来闲聊。",home];
const nextHero=["他的被动呢？","大招呢？","怎么操作？"];
export function answer(input,state={turn:0}){
  const q=input.toLowerCase().replace(/[\s，。？！?!、]/g,"").replaceAll("普工","普攻");
  const pick=lines=>{ const i=state.turn||0; state.turn=i+1; return lines[i%lines.length]; };
  const say=(text,chips=home,link)=>({text,chips,link});
  const hero=CHARACTERS.find(c=>q.includes(c.name.replace("最初的","")) || q.includes(c.id));
  const last=state.topic;
  const pending=state.pending;
  state.pending="";
  state.topic="";
  if(/好友|朋友.*(玩|对战|打|联机)|房间|联机|匹配/.test(q))return say("在好友对战里开房，把六位房间号或链接发给朋友。让对方加入同一个房间，别两个人都开房……那就各等各的了。",play,"friends");
  if(/皮肤|换装/.test(q))return say("进选角界面，选中角色再点「皮肤」。记得先预览，喜欢再用源晶解锁。游客只能用经典皮肤。",["怎么赚源晶？","怎么练招？"],"train");
  if(/源晶|赚钱|攒钱/.test(q))return say("先登录，免得白忙一场。打《不死长夜》可以攒源晶，赢人机对决也能拿。",["怎么通关？","2D人机对决","换皮肤"],"game");
  if(/剧情|看故事/.test(q))return say("从首页进入「剧情」，从西蒙的第一幕开始。后面的事……还是你自己看吧。",["怎么登录？","西蒙怎么玩"],"story");
  if(/百科|世界观|年表/.test(q))return say("百科要先获得站长批准，站长可以直接打开。我会从「宇宙之前」读起。那时还挺安静的。",more,"lore");
  if(/战绩|回放/.test(q))return say("竞技场的「战绩」里可以看最近的比赛。回放存在打那一局的设备上，换手机可找不到。",play,"records");
  if(/注册|登录|登陆|账号/.test(q))return say("去登录页选登录或注册。密码留给登录框，别发到聊天里。",home,"login");
  if(/聊天室|酒馆|找人聊/.test(q))return say("想找其他玩家？登录以后去聊天频道。这里的话只有本页的我会回应。",home,"chat");
  if(!hero&&!q.startsWith("你")&&/第一次|萌新|新手|干什么|干嘛|从哪开始|怎么玩$|推荐/.test(q)&&(!state.hero||!q.includes("怎么玩"))){
    state.hero=null;
    return say("先去2D训练场，选个顺眼的角色，对着木桩试试普攻和重击。\n想直接冒险也行。或者……你更想听故事？",["去练招","想冒险","看故事"],"train");
  }
  if(/训练|练招|木桩|练习/.test(q))return say("竞技场 → 2D训练场。先用木桩看伤害，熟悉以后换成会还手的影子陪练。",["怎么重击？","西蒙怎么玩","藤希怎么玩"],"train");
  if(/人机|电脑对战/.test(q))return say("竞技场里选「2D人机对决」。第一次可以选简单，给自己一点熟悉招式的时间。",play,"bot");
  if(last!=="chat"&&/长夜|冒险|通关|闯关/.test(q))return say("去《不死长夜》选「十夜」，撑过第十夜就能通关。第 5 夜有长夜之影，第 10 夜是伪源。",play,"game");
  if(/小游戏/.test(q))return say("想换换心情？这里可以随手玩一局。",talk,"mini");
  if(/换个角色|有哪些角色|选谁|角色列表/.test(q)){
    state.hero=null;
    return say(CHARACTERS.map(c=>c.name).join("、")+"。想打听谁？",["西蒙","潮琳","岩心"]);
  }
  if(/闪避|躲避/.test(q))return say("手机上点闪避键，配合方向移动。先对着影子陪练练时机。别把闪避当成万能的，西蒙的大招就能打断它。",play,"train");
  if(/传送|水潭/.test(q)&&(!hero||hero.id==="chaolin")){
    state.hero=CHARACTERS.find(c=>c.id==="chaolin");
    return say("潮琳要先拖动攻击键，松手放下水潭。放好两处再踩进其中一处，就会从另一处出来。刚传完有冷却，别急着原地踩。",nextHero,"train");
  }
  if(/你喜欢谁|你喜欢哪个|你最喜欢/.test(q))return say("喜灵吧。每回他出门我都担心，每回他回来，我又想听他讲一路上的事。",["你在担心什么？","其他情灵呢？"]);
  if(/赢了|赢啦/.test(q))return say("赢了？那我就把「万一输了怎么安慰你」那张纸收起来了。要不要趁还记得，看看刚才打得最漂亮的那一招？",["怎么看回放？","讲个笑话"],"records");
  if(/今天怎么样|过得怎么样|你好吗|干什么呢|你在干嘛/.test(q))return say("刚给自己放了半天假。前半段担心没人来问路，后半段担心有人来了找不到我。你呢？",["有点累","还不错","想去练招"]);
  if(/还不错|挺好|好开心|太棒了|好高兴/.test(q))return say("那就好。今天的清单上，终于有一件可以放心了。",talk);
  const c=hero || state.hero;
  if(hero || /技能|大招|被动|血量|攻击力|操作|重击|普攻|传送门|怎么玩|伤害|价格|解锁|连招|跳步|位移/.test(q)){
    if(!c) {
      state.pending=q;
      return say((q.includes("重击")?"一般按住攻击键就能重击，潮琳则要拖动松手。":"每个人的招式都不太一样。")+"你想问谁？打名字就行。",["西蒙","岩心","藤希"]);
    }
    state.hero=c;
    const ask=(hero && q===c.name.replace("最初的","") && pending)||q;
    const info=(text,chips=nextHero)=>say(c.name+" · "+text,chips,"train");
    if(/被动/.test(ask))return info(c.passive.name+"\n"+c.passive.desc,["大招呢？","怎么操作？","换个角色"]);
    if(/大招|技能/.test(ask))return info(c.skill.name+"\n"+c.skill.desc,["被动呢？","怎么操作？","换个角色"]);
    if(/血量|攻击力|属性/.test(ask))return info("生命 "+c.stats.hp+"，攻击 "+c.stats.atk+"，速度 "+c.stats.speed+"。");
    if(/解锁|价格/.test(ask))return info(c.price?"解锁需要 "+c.price+" 源晶。":"初始角色，无需购买。");
    if(c.id==="ximeng"&&/重击|跳步|位移/.test(ask))return info("按住攻击键跳步射击，方向键控制跳跃方向。位移和击退各有 5 秒冷却，冷却中按住会继续普通射击。");
    const lines=(c.styleDesc||"").split(/(?<=[。；])/);
    const key=ask.match(/重击|普攻|传送门|连招/)?.[0];
    if(key||/操作|怎么玩|伤害/.test(ask)){
      const idx=Math.max(0,lines.findIndex(x=>key&&x.includes(key)));
      return info(lines.slice(idx,idx+2).join("")||c.passive.desc,["被动呢？","大招呢？","换个角色"]);
    }
    return info(c.title+"\n被动是「"+c.passive.name+"」，大招是「"+c.skill.name+"」。想先听哪个？");
  }
  if(/其他情灵|七.*灵|六.*灵|还有谁/.test(q))return say("喜、怒、忧、思、哀、恐、惊。世人通常只数出六位。\n……嗯，漏掉的那位正给你报名字呢。",more,"lore");
  if(/看不见|无形|长什么|哪里|在哪儿/.test(q))return say("造物主最初有了「忧」的时候，连宇宙都还没有。我也就没个形状。\n你看见的那圈光？算是我敲了敲门。",more);
  if(/你有什么用|你能干|你会什么|帮助|怎么用/.test(q))return say("我能帮你找入口、查角色招式，也能闲聊。试着问「潮琳怎么传送」或「西蒙的被动」，接着问「大招呢」就行。",home);
  if(/你是谁|你叫|忧灵|介绍自己|是人吗|是ai|机器人/.test(q))return say("我是忧灵，七位情灵之一。\n你刚刚是不是往屏幕背后看了？省省力气，我没有形体。",more);
  if(/随便聊|闲聊|聊天|无聊|陪我聊/.test(q)){
    state.topic="chat";return say("好，今天先不谈打赢谁。\n如果明天能空出一整天，你想出去冒险，还是睡到自然醒？",["睡到自然醒","出去走走","你呢？"]);
  }
  if(/睡|休息|累|晚安/.test(q))return say("那就歇会儿吧。\n我本来列了七件明天要担心的事，刚刚决定把第一件划掉。",["第一件是什么？","剩下六件呢？"]);
  if(/第一件|剩下六件/.test(q))return say(q.includes("六")?"我还没想好。先预留六个位置，省得明天临时找纸。":"担心你连休息的时候，都觉得自己应该做点什么。",talk);
  if(last==="chat"&&/冒险|走|出去|你呢/.test(q))return say("我想跟喜灵出去走走。他总说「就一小趟」，所以我打算带三个月的行李。",["你怎么带行李？","其他情灵呢？"]);
  if(/行李/.test(q))return say("……问得好。我先把这件事写进担心清单。",talk);
  if(/担心|烦恼|忧虑|你呢/.test(q))return say("我担心喜灵出门忘了带地图。又担心他带了地图，发现有个地方没去过，走得更远。",["其他情灵呢？","讲个笑话"]);
  if(/笑话|再来一个|再讲/.test(q)){
    const n=state.jokes||0;state.jokes=n+1;
    return say(["七位情灵合影，我负责拍照。后来我站进去了。\n……他们说两张没区别。","有人问我，隐身以后最怕什么。\n我说，点名的时候已经答了三遍「到」。","我问木桩，怎么每次输了都那么平静。\n它说，胜负看淡，主要是走不开。"][n%3],["再来一个","你在担心什么？"]);
  }
  if(/输了|打不过|好难|难过|烦|不开心|心情不好/.test(q))return say("听起来今天不太顺。先不用急着赢回来。想聊点别的，还是挑个角色拆开练一招？",["随便聊聊","怎么练招？","讲个笑话"]);
  if(/你好|嗨|哈[啰喽]|在吗|hello|^hi$|早安/.test(q))return say(pick(["在。刚才没出声，怕你在看剧情。","嗯，听见了。你是来问路，还是特意来找我？","今天想去哪里？我先替你想想哪条路好走。"]),home);
  if(/谢谢|多谢|再见|拜拜|哈哈/.test(q))return say("嗯。看来这回没白操心。",home);
  return say("这句我还没听懂。换个说法试试？我熟悉站里的去处和角色招式，也攒了几个笑话。",["有哪些角色？","怎么练招？","讲个笑话"]);
}

export function mountYouling(){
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
  const close=h("button",{"aria-label":"收起忧灵"},"×");
  const clear=h("button",{class:"yl-clear"},"清空");
  const title=h("div",{},el("b","","忧灵"),el("small","","内置向导 · 对话仅留在本页"));
  const test=h("button",{class:"yl-clear"},"本地 AI");
  const meter=el("small","yl-meter","");
  meter.hidden=true;
  panel.append(h("header",{},mark(),title,test,clear,close),meter,log,choices,form);
  let worker=null,ready=false,bubble=null,started,first,loadTime,timer;
  const sec=ms=>(ms/1000).toFixed(1)+"秒";
  function status(text){meter.hidden=false;meter.textContent=text}
  function stop(message=""){
    worker?.terminate();worker=null;ready=false;bubble=null;
    clear.disabled=false;field.disabled=false;send.disabled=!field.value.trim();
    clearTimeout(timer);test.textContent="本地 AI";
    title.lastChild.textContent="内置向导 · 对话仅留在本页";
    if(message)status(message);else meter.hidden=true;
  }
  function fail(){
    if(bubble&&!bubble.textContent)bubble.textContent="生成中断。";
    stop("本地测试失败，已恢复内置向导。请检查网络、浏览器支持和可用内存。");
  }
  test.onclick=()=>{
    if(worker){if(bubble&&!bubble.textContent)bubble.textContent="已停止";stop("已停止，恢复内置向导。");return}
    if(!confirm("本地 AI 测试 · Qwen2.5 0.5B\n首次需下载约 512 MB 模型及运行组件，建议使用 Wi-Fi。可能发热、卡顿或导致页面重载。仅使用开启后的新消息，收起即停止。继续？"))return;
    try{
      const w=worker=new Worker(new URL("./yl-worker.js?v=local1",import.meta.url),{type:"module"});
      started=performance.now();test.textContent="停止";title.lastChild.textContent="本地测试 · 仅供参考";
      status("加载中… 仍可使用内置向导");
      timer=setTimeout(fail,600000);
      w.onerror=()=>{if(w===worker)fail()};
      w.onmessage=({data:d})=>{
        if(w!==worker)return;
        const now=performance.now();
        if(d.error)return fail();
        if(d.loaded!=null)status(d.loaded>=512?"正在初始化模型…":"读取模型 "+d.loaded+" / 512 MB");
        if(d.ready){
          clearTimeout(timer);ready=true;loadTime=sec(now-started);
          status("加载 "+loadTime+" · 现在发消息测试速度");
          suggest(["用两句话介绍自己","讲个关于月亮的笑话"]);
        }
        if(d.chunk&&bubble){
          if(!first){first=now;status("首字 "+sec(now-started)+" · 生成中…")}
          bubble.textContent+=d.chunk;log.scrollTop=log.scrollHeight;
        }
        if(d.done&&bubble){
          clearTimeout(timer);
          if(!bubble.textContent)bubble.textContent="没有生成内容，请换个问题。";
          const speed=(d.count*1000/Math.max(1,now-started)).toFixed(1);
          status("加载 "+loadTime+" · 首字 "+(first?sec(first-started):"—")+" · 平均 "+speed+" token/s");
          field.disabled=false;clear.disabled=false;bubble=null;
        }
      };
      w.postMessage({load:true});
    }catch{fail()}
  };
  root.append(open,panel);document.body.append(root);
  let state,uid,page;
  function line(text,mine=false,link){
    const bubble=el("div",mine?"yl-me":"yl-reply",text);
    if(link){
      const [name,route]=paths[link];
      bubble.append(h("a",{href:"#"+route,onclick:()=>toggle(false)},name+"  ↗"));
    }
    log.append(bubble);
    while(log.childElementCount>41)log.firstChild.remove();
  }
  function suggest(items){
    choices.replaceChildren(...items.map(text=>h("button",{onclick:()=>ask(text)},text)));
    log.scrollTop=log.scrollHeight;
  }
  function reset(){
    worker?.postMessage({reset:true});log.replaceChildren();state={turn:0};field.value="";send.disabled=true;
    const [text,items]=tips[page]||intro;line(text);suggest(items);
  }
  function ask(text){
    if(!text.trim()||bubble)return;
    line(text,true);
    if(ready){
      line("");bubble=log.lastChild;field.disabled=true;clear.disabled=true;send.disabled=true;
      suggest([]);first=0;started=performance.now();status("思考中…");timer=setTimeout(fail,180000);
      worker.postMessage({text});return;
    }
    const reply=answer(text,state);
    line(reply.text,false,reply.link);suggest(reply.chips);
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
  function toggle(on){
    panel.hidden=!on;open.hidden=on;open.setAttribute("aria-expanded",String(on));
    if(on){
      fit();
      log.scrollTop=log.scrollHeight;
      if(matchMedia("(pointer:fine)").matches)field.focus();else close.focus({preventScroll:true});
    }else {if(worker){if(bubble&&!bubble.textContent)bubble.textContent="已停止";stop()}root.style.bottom="";open.focus({preventScroll:true});}
  }
  clear.onclick=reset;
  open.onclick=()=>toggle(true);close.onclick=()=>toggle(false);
  field.oninput=()=>send.disabled=!field.value.trim();
  form.onsubmit=e=>{e.preventDefault();ask(field.value);field.value="";send.disabled=true};
  root.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape")toggle(false)});
  const outside=e=>{if(!panel.hidden&&!root.contains(e.target))toggle(false)};
  document.addEventListener("pointerdown",outside);
  const show=(route,user)=>{
    if(!user?.isAdmin){show.destroy();return;}
    if(!panel.hidden)toggle(false);
    page=route.startsWith("era-")?"lore":route||"home";
    root.hidden=!["home","game","arena","mini","lore","story"].includes(page);
    if(uid!==user?.uid || !state || log.childElementCount===1)reset();
    else suggest(tips[page]?.[1]||home);
    uid=user?.uid;
  };
  show.destroy=()=>{
    stop();
    document.removeEventListener("pointerdown",outside);
    window.visualViewport?.removeEventListener("resize",fit);
    window.visualViewport?.removeEventListener("scroll",fit);
    root.remove();
  };
  return show;
}
