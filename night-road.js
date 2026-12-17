// 每局一个种子，转屏重建同一夜的路线，不重新抽取奖励。
export const districts=["雾钟街","烬红堡","青苔塔"];
export function road(width,ground,seed,boss){
  let v=seed>>>0;
  const roll=()=> (v=Math.imul(v,1664525)+1013904223>>>0)/4294967296;
  const out=[],count=Math.max(2,Math.floor(width/650)),span=width/count;
  const rise=Math.min(55,Math.floor((ground-106)/3));
  for(let i=0;i<count;i++){
    const center=span*(i+.5),dir=roll()<.5?-1:1;
    if(boss){
      if(i===0||i===count-1)out.push({x:center-92,w:184,h:rise*2,kind:"step"});
      continue;
    }
    const x=center+dir*(roll()-.5)*60;
    const roof=roll()<.5;
    const order=roll()<.48?[0,1,2]:[0,2,1];
    for(let j=0;j<3;j++){
      const w=j===2?142:90+Math.floor(roll()*30);
      out.push({x:x+dir*(order[j]-1)*140-w/2,w,h:rise*(j+1),kind:(roof?j===1:j===2)?"house":"step",
        prize:j===2?(i%2?"energy":"heal"):null});
    }
    out.push({x:center-dir*252-26,w:52,h:Math.min(58,rise+10),kind:"wall"});
  }
  return out.sort((a,b)=>b.h-a.h);
}
export function obstacle(e,oldX,plats,ground,enemy){
  for(const pl of plats){
    if(pl.kind!=="wall" || e.y<=ground-pl.h+1 || (pl.base && e.y>ground-pl.base+1))continue; /* 地宫里的矮墙只挡它那一层 */
    const left=pl.x-6,right=pl.x+pl.w+6;
    if(e.x<=left||e.x>=right)continue;
    const dir=oldX<=left?1:oldX>=right?-1:e.x<pl.x+pl.w/2?1:-1;
    e.x=dir>0?left:right;
    if(enemy && e.ground && e.st==="walk"){e.vy=-500;e.ground=false}
  }
}
export function drawRoad(g,pl,x,y,time){
  const w=pl.w,h=pl.h;
  const rect=(c,a,b,l,d)=>{g.fillStyle=c;g.fillRect(a,b,l,d)};
  g.save();g.translate(x,y);
  if(pl.kind==="house"){
    rect("#101426e3",9,4,w-18,h);
    for(let a=17;a<w-21;a+=24){
      rect("#343451",a-5,5,3,h);
      for(let b=19;b<h-25;b+=43){
        rect("#854f42",a,b,11,21);rect("#ffc178",a+2,b+2,7,16);
        rect("#422f3e",a+5,b,1,20);rect("#422f3e",a,b+8,11,2);
      }
    }
    const a=w/2;
    if(h>72){
      g.fillStyle="#080d1bf2";g.beginPath();g.arc(a,h-30,14,Math.PI,2*Math.PI);g.fill();
      rect("#080d1b",a-14,h-30,28,32);
      rect("#967353",a-18,h-32,4,32);rect("#967353",a+14,h-32,4,32);
    }
    rect("#494365",2,6,w-4,8);
    for(let i=7;i<w-5;i+=9)rect("#272841",i,7,2,7);
  }else if(pl.kind==="wall"){
    rect("#39354b",0,0,w,h);
    for(let b=7;b<h;b+=12){
      rect("#1c2036",0,b,w,2);rect("#252538",b%24<12?13:34,b,2,11);
    }
    rect("#b47855",3,0,4,h);rect("#b47855",w-7,0,4,h);
  }else{
    /* 台阶不再悬空：下面是木头脚手架，柱子一直落到地面（站长说悬空的台阶看着像跟着地面在移动） */
    rect("#1a1830",10,6,5,h-6);rect("#1a1830",w-15,6,5,h-6);           // 两根柱子
    if(w>70)rect("#1a1830",w/2-2,6,4,h-6);
    g.strokeStyle="#262342";g.lineWidth=3;g.beginPath();                // 斜撑
    for(let b=14;b<h-10;b+=38){g.moveTo(13,b);g.lineTo(w-13,Math.min(h-2,b+32));g.moveTo(w-13,b);g.lineTo(13,Math.min(h-2,b+32));}
    g.stroke();
    rect("#3a3458",4,0,w-8,8);rect("#87dbde",w*.5-2,9,4,3);
  }
  rect("#59566f",-2,0,w+4,7);
  rect(pl.kind==="wall"?"#ffca7b":"#a0e4e5",-2,0,w+4,2);
  if(pl.prize){
    const col=pl.prize==="heal"?"#90ffc1":"#ffe38f";
    g.translate(w/2,-22+Math.sin(time*3)*2);
    g.shadowColor=col;g.shadowBlur=10;
    g.save();g.rotate(Math.PI/4);rect(col,-9,-9,18,18);g.restore();g.shadowBlur=0;
    g.fillStyle="#152337";g.font="bold 14px sans-serif";g.textAlign="center";
    g.fillText(pl.prize==="heal"?"+":"ϟ",0,5);
  }
  g.restore();
}

// 小怪：萤火灵、跳蛛。大型怪：岩卫、唤潮者。
export const additions={
  wisp:{w:30,h:34,hp:19,sp:91,dmg:6,range:330,wind:.7,atk:.16,rec:1.45,col:"#56b7bf",armor:0,fly:true},
  spider:{w:42,h:31,hp:26,sp:107,dmg:8,range:155,wind:.58,atk:.46,rec:.85,col:"#ae5471",armor:0},
  sentinel:{w:66,h:108,hp:132,sp:45,dmg:17,range:104,wind:1.12,atk:.26,rec:1.34,col:"#655e76",armor:32},
  tidecaller:{w:52,h:97,hp:89,sp:65,dmg:9,range:360,wind:1.05,atk:.25,rec:1.55,col:"#50578b",armor:12}
};
export function wave(n,solo){
  if(solo)return [];
  if(n%10===0)return ["runner","walker","spider","wisp","brute","sentinel"];
  if(n%5===0)return ["walker","runner","wisp","spider","brute"];
  const deck=["walker","walker","runner","spider"];
  if(n>=2)deck.push("crow","wisp");
  const wave=["walker","runner","spider"];
  if(n>=2)wave.push("wisp");
  const count=5+n*2+Math.floor(n/3);
  while(wave.length<count)wave.push(deck[Math.floor(Math.random()*deck.length)]);
  const big=["brute","sentinel","tidecaller"];
  for(let i=0;i<Math.min(6,Math.floor(n/2));i++){
    wave[4+i*4]=big[(i+Math.max(0,n-2))%3];
  }
  return wave;
}
export function cast(f,p,shots){
  const y=f.y-(f.fly?0:58),a=Math.atan2(p.y-38-y,p.x-f.x);
  for(const off of f.fly?[0]:[-.28,0,.28]){
    shots.push({x:f.x,y,vx:Math.cos(a+off)*245,vy:Math.sin(a+off)*245,life:2.25,dmg:f.dmg,magic:true});
  }
}
export function drawNewFoe(g,f,c){
  const pulse=Math.sin(f.wob*5),eye=f.st==="wind"?"#ff825b":"#c0fff7";
  const disk=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  const stroke=(color,w,...pts)=>{
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.stroke();
  };
  g.lineCap="round";
  if(f.type==="wisp"){
    for(let i=-1;i<=1;i++)stroke(c,3,-6,i*6,-18,6*i+pulse*5,-30,10*i+4);
    disk(0,0,15,c);disk(2,0,11,"#173449");disk(5,0,6,eye);
    g.strokeStyle=eye;g.lineWidth=1;g.beginPath();g.ellipse(0,0,21,8,pulse*.6,0,7);g.stroke();
  }else if(f.type==="spider"){
    for(const dir of [-1,1])for(let i=0;i<3;i++)stroke("#b4748f",3,0,-12,dir*(12+i*5),-23+i*3,dir*(14+i*8),-3+pulse*2);
    disk(-7,-17,14,c);disk(8,-13,11,"#372037");disk(12,-16,3,eye);disk(5,-16,2,eye);
  }else if(f.type==="sentinel"){
    for(const d of [-1,1]){
      stroke("#383349",16,d*13,-5,d*11,-43);
      stroke(c,22,d*21,-65,d*31,f.st==="wind"?-94:f.st==="atk"?-12:-37);
      disk(d*22,-71,16,"#908499");disk(d*22,-71,10,c);
    }
    stroke(c,37,0,-40,0,-72);disk(0,-92,15,c);
    stroke(eye,4,-6,-94,12,-94);stroke("#ffbb72",4,-13,-65,0,-47,13,-65);
    if(f.st==="atk")stroke("#ffae65",4,-112,-4,112,-4);
  }else{
    g.fillStyle=c;g.beginPath();g.moveTo(-24,0);g.lineTo(-12,-77);g.lineTo(12,-77);g.lineTo(23,0);g.fill();
    disk(0,-80,18,c);disk(4,-80,12,"#13172f");stroke(eye,3,3,-80,13,-80);
    stroke("#b2b5fe",3,-13,-68,4,-44,14,-68);stroke("#ac925f",4,24,-3,24,-74);
    disk(24,-76,10,"#8484e5");disk(24,-76,5+pulse,eye);
    for(let i=0;i<3;i++)disk(-23-i*4,-50+i*13+pulse*4,4,"#a09cfb");
  }
}
