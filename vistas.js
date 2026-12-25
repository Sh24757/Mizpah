// 静态远景按画布缓存。近景随镜头平移，火星、花瓣独立运动。
const layers=new WeakMap();
const palettes=[
  ["#101836","#485883","#f0a77e","#383957","#201f3b","#15152a","#ffd395"],
  ["#0a1830","#326776","#e39d90","#26435d","#142e42","#102032","#ffaaa2"],
  ["#080f25","#273965","#719cad","#273555","#17233c","#0d162b","#88ebed"],
  ["#190f28","#483459","#b25860","#3c2343","#26192f","#170f22","#ffaf74"],
  ["#0b1d2b","#285556","#94b998","#24474d","#112d37","#0d1e2b","#cde591"]
];
function poly(g,c,...p){
  g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  g.closePath();g.fill();
}
function disc(g,x,y,r,c){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function light(g,x,y,r,c){
  const a=g.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+"00");disc(g,x,y,r,a);
}
function wall(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function tower(g,x,y,h,c,east,rand){
  const w=h*(east?.31:.18);
  wall(g,x-w/2,y-h,w,h,c);
  if(east){
    for(let i=0;i<4;i++){
      const v=y-h+i*h*.19,r=w*(.8+i*.14);
      poly(g,c,x-r,v-5,x-r*.54,v-7,x,v-h*.19,x+r*.54,v-7,x+r,v-5,x+r*.74,v+3,x-r*.74,v+3);
      for(let j=-2;j<=2;j++)if(rand()<.6)wall(g,x+j*w*.17,v+5,2,5,"#f8be8185");
    }
  }else{
    poly(g,c,x-w*.7,y-h,x,y-h*1.33,x+w*.7,y-h);
    wall(g,x-1,y-h*1.42,2,h*.24,c);
    poly(g,c,x,y-h*1.4,x+w,y-h*1.35,x,y-h*1.3);
    for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)if(rand()<.44)wall(g,x+j*w*.28,y-h+7+i*14,2,6,"#ffce8788");
  }
}
function sky(g,w,h,k){
  const [zen,mid,rim,far,near,dark,accent]=palettes[k];
  let seed=314+k;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,zen);grad.addColorStop(.53,mid);grad.addColorStop(.87,rim);grad.addColorStop(1,far);
  wall(g,0,0,w,h,grad);
  for(let i=0;i<w*.18;i++){
    const x=w*rand(),y=h*rand()*.55;
    disc(g,x,y,rand()*1.15,"#fff3e1a0");
    if(i%12===0){wall(g,x-3,y,6,.65,"#fffdeb84");wall(g,x,y-3,.65,6,"#fffdeb84")}
  }
  const mx=w*(k===1?.29:.69),my=h*.32,r=Math.min(w*.105,h*.146,83);
  light(g,mx,my,r*2.8,accent+"99");
  disc(g,mx,my,r,k===3?"#ff907a":"#fff0cb");
  g.strokeStyle="#fff7d454";
  for(const d of [1.14,1.19]){g.beginPath();g.arc(mx,my,r*d,0,7);g.stroke()}
  for(let i=0;i<42;i++){
    const x=rand()*w,y=h*(.26+.45*rand()),a=25+rand()*140;
    poly(g,"#faddd21e",x-a,y,x-a*.15,y-3,x,y-6,x+a,y-1);
  }
  for(let j=0;j<3;j++){
    const base=h*(.59+j*.11);
    for(let x=-100;x<w+160;x+=55){
      const y=base-rand()*h*.24;
      poly(g,[mid,far,near][j],x-165,h,x-125,base+30,x-42,y+20,x,y,x+40,y+30,x+150,base+32,x+180,h);
    }
    for(let i=0;i<w/22;i++){
      const x=w*rand(),y=base+rand()*h*.15;
      wall(g,x,y,36,h-y,[mid,far,near][j]);
      if(rand()<.31)tower(g,x,y+15,h*(.12+rand()*.21),[mid,far,near][j],k===1,rand);
    }
    const fog=g.createLinearGradient(0,base-h*.14,0,base+h*.23);
    fog.addColorStop(0,rim+"00");fog.addColorStop(1,rim+"70");wall(g,0,base-h*.14,w,h,fog);
  }
  if(k===1){
    tower(g,w*.78,h*.91,h*.51,near,true,rand);
    // 远桥与倒影
    for(let i=0;i<2;i++){g.lineWidth=i?3:9;g.strokeStyle=dark;g.beginPath();g.moveTo(0,h*.9-i*14);g.quadraticCurveTo(w*.36,h*.57-i*14,w*.72,h*.9-i*14);g.stroke()}
    wall(g,0,h*.86,w,h*.14,near);
    for(let i=0;i<120;i++)wall(g,mx+(rand()-.5)*w*.33,h*(.86+rand()*.14),2+rand()*23,1,"#f6be8e66");
    for(const sign of [-1,1]){
      g.save();g.translate(sign===1?0:w,0);g.scale(sign,1);
      poly(g,dark,0,h*.06,w*.1,h*.19,w*.31,h*.1,w*.11,h*.23,0,h*.19);
      for(let j=0;j<78;j++){
        const x=rand()*.28,y=.19-Math.abs(.1-x)*.48+(rand()-.5)*.11;
        disc(g,w*x,h*y,2+rand()*7,["#653b56","#a0526a","#d9828b"][j%3]);
      }
      g.restore();
    }
  }else if(k===0){
    // 拱廊、垂旗与星盘
    const span=Math.min(164,w/3),y=h*.54;
    for(let x=w/2-span*6.5;x<w+span;x+=span){
      g.strokeStyle=near;g.lineWidth=12;g.beginPath();g.arc(x+span/2,y,span/2,Math.PI,2*Math.PI);g.stroke();
      wall(g,x-9,y-4,18,h,near);wall(g,x-15,y-8,30,9,dark);
      wall(g,x-6,y+2,2,h,"#ebbf8855");
      poly(g,"#782e4b",x-12,y,x+12,y,x+12,y+66,x,y+56,x-12,y+66);
      poly(g,accent,x,y+13,x+6,y+26,x,y+39,x-6,y+26);
    }
  }else{
    tower(g,w*.22,h*.94,h*.48,near,false,rand);
    if(k===4){
      // 苔塔背后的杉林
      for(let i=0;i<w/22;i++){
        const x=w*rand(),v=h*(.31+rand()*.49),r=10+rand()*32;
        for(let j=0;j<4;j++){
          const y=v+j*r*.84;
          poly(g,near,x-r*.34*(j+1),y+r*1.9,x,y,x+r*.34*(j+1),y+r*1.9);
        }
        wall(g,x-3,v+r,6,h,near);
      }
    }
    if(k===3){
      for(let j=0;j<3;j++)tower(g,w*(.45+j*.09),h*.86,h*(j===1?.46:.31),near,false,rand);
      wall(g,w*.435,h*.63,w*.21,h*.33,near);
      for(let x=w*.44;x<w*.64;x+=14)wall(g,x,h*.63-8,8,10,near);
    }
    if(k===2){
      const x=w*.22,y=h*.55;
      disc(g,x,y,15,dark);disc(g,x,y,13,"#acd9ce");disc(g,x,y,11,near);
      wall(g,x,y-8,1,9,"#ffdea1");wall(g,x,y,7,1,"#ffdea1");
    }
    for(let x=-16;x<w;x+=42){
      const y=h*(.73+rand()*.16);
      wall(g,x,y,44,h-y,dark);
      poly(g,dark,x-6,y,x+21,y-24,x+48,y);
      for(let j=0;j<4;j++)if(rand()>.4)wall(g,x+5+j*9,y+5,3,8,"#ffc17688");
    }
  }
  const shade=g.createLinearGradient(0,h*.38,0,h);
  shade.addColorStop(0,"#090b1a00");shade.addColorStop(1,"#080a1e96");wall(g,0,0,w,h,shade);
}

export const zenith=(k)=>palettes[k][0]; /* 天顶的颜色：大街上镜头往上抬时，天空上面补这个色 */
export function vista(g,w,h,ground,k,time,cam){
  const y=Math.max(84,Math.round(ground));
  let layer=layers.get(g);
  if(!layer||layer.w!==w||layer.h!==y||layer.k!==k){
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil(w+180);canvas.height=y;
    sky(canvas.getContext("2d"),canvas.width,y,k);
    layer={w,h:y,k,canvas};layers.set(g,layer);
  }
  g.save();
  wall(g,-80,-80,w+160,h+160,palettes[k][5]);
  g.drawImage(layer.canvas,-90-Math.tanh(cam/1300)*64,0);
  for(let i=0;i<34;i++){
    const x=((i*137+time*(8+i%5*2)-cam*.18)%(w+20)+w+20)%(w+20)-10;
    const v=((i*73+time*(k===1?18:-12))%y+y)%y;
    g.globalAlpha=.48+.26*Math.sin(i+time*2);
    if(k===1){g.fillStyle="#ffbeba";g.beginPath();g.ellipse(x,v,3,1.3,time+i,0,7);g.fill()}
    else disc(g,x,v,i%4===0?1.6:.8,palettes[k][6]);
  }
  g.restore();
}
export function paving(g,left,right,y,depth,k,time){
  const [, , ,far,near,dark,a]=palettes[k];
  g.save();
  const grad=g.createLinearGradient(0,y,0,y+depth);
  grad.addColorStop(0,far);grad.addColorStop(.36,near);grad.addColorStop(1,dark);
  wall(g,left,y,right-left,depth,grad);
  for(let j=0,d=0;d<depth&&j<18;j++){
    const size=20+j*5;
    wall(g,left,y+d,right-left,1,"#06082377");
    for(let x=left+(j%2)*46;x<right;x+=92)wall(g,x,y+d,1,size,"#070b2255");
    d+=size;
  }
  wall(g,left,y,right-left,3,a);wall(g,left,y+6,right-left,1,a+"66");
  for(let x=Math.ceil(left/310)*310;x<right;x+=310){
    wall(g,x-3,y-37,6,37,dark);wall(g,x-10,y-42,20,5,near);
    light(g,x,y-49,39+Math.sin(time*4+x)*3,a+"90");
    disc(g,x,y-49,5,a);disc(g,x,y-50,2,"#fffbe1");
  }
  g.restore();
}
