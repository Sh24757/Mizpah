// 西蒙：普通三连共用叶痕，跳步射击看 backstep 标记，大招看 big。
const tau=Math.PI*2;
const palette=["#74fca5","#62caff","#ffbb30"];
const kind=a=>a.big?2:a.bsKb?1:0;

function shape(g,color,...xy){
  g.fillStyle=color; g.beginPath();g.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
  g.closePath();g.fill();
}
function ring(g,x,y,w,h,color,line=1){
  g.strokeStyle=color;g.lineWidth=line;g.beginPath();
  g.ellipse(x,y,w,h,0,0,tau);g.stroke();
}
function leaf(g,x,y,angle,size){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
  shape(g,"#bcff85",-6,0,0,-2.8,6,0,0,2);
  shape(g,"#32c78d",-6,0,6,0,0,2);g.restore();
}
function sun(g,r,angle){
  g.save();g.rotate(angle);
  ring(g,0,0,r,r,"#ffd363",1.6);
  ring(g,0,0,r*.86,r*.86,"#fff1ac");
  for(let i=0;i<16;i++){
    g.rotate(tau/16);
    shape(g,i%2?"#ffac30":"#fff6be",r,-2,r*(i%2?1.15:1.42),0,r,2);
  }
  g.restore();
}

export function drawArrow(g,a,time,cam=0){
  const k=kind(a),color=palette[k];
  const len=[112,110,214][k],width=[4,9,15][k];
  g.save();g.translate(a.x-cam,a.y);g.rotate(Math.atan2(a.dy||0,a.dx??a.dir));
  if(a.grudge){
    g.save();g.globalAlpha*=.76;g.shadowColor="#ff123b";g.shadowBlur=6;
    const l=len*1.17,h=width+6;
    for(const side of [-1,1]){
      const bend=side*h*(1.4+.45*Math.sin(time*18));
      g.fillStyle="#ff3655";g.beginPath();g.moveTo(1,0);
      g.bezierCurveTo(-l*.31,-bend,-l*.58,bend*2,-l,side*h*.45);
      g.bezierCurveTo(-l*.58,bend*2.28,-l*.31,-bend*.72,1,0);g.fill();
    }
    g.restore();
  }
  const trail=g.createLinearGradient(-len,0,0,0);
  trail.addColorStop(0,color+"00");trail.addColorStop(.74,color+"ac");trail.addColorStop(1,"#fffde4");
  shape(g,trail,4,0,-20,-width,-len,0,-20,width);
  if(k===0){
    for(let i=0;i<5;i++){
      const u=(time*2.8+i/5)%1;
      leaf(g,-20-90*u,Math.sin(u*6+i)*10*u,time*6+i,1-u*.8);
    }
  }else if(k===1){
    for(const side of [-1,1]){
      g.save();g.scale(1,side);
      for(let i=0;i<3;i++){
        const x=-9-i*12;
        shape(g,i===0?"#e3fbff":"#6bbcff",x,2,x-38,27-i*5,x-26,7,x-15,3);
      }
      g.restore();
    }
    ring(g,-52,0,6,23+3*Math.sin(time*30),"#97edff",1.6);
  }else{
    for(const side of [-1,1]){
      shape(g,"#ff9b39b0",0,0,-42,side*17,-165,side*23,-55,side*10);
      for(let i=0;i<7;i++){
        const u=(i/7+time*3)%1;
        const x=-180*u,y=side*(9+u*18+Math.sin(i*27)*6);
        shape(g,"#ffe58d",x,y,x-21,y-1,x-5,y+1.5);
      }
    }
    ring(g,-39,0,8,28,"#ffdd6c",2);
    ring(g,-48,0,6,21,"#fff4bf");
  }
  g.shadowColor=color;g.shadowBlur=width;
  shape(g,"#ffffec",6,0,-len*.42,-width*.2,-len*.86,0,-len*.42,width*.2);
  const h=width*.55+3;
  shape(g,"#fffde4",7,0,-h,-h,-3,0,-h,h);
  g.restore();
}

// 特效独立计时，命中后箭体消失仍可播放余波。
export function arrowBurst(owner,a,x,y,launch=false){
  if(launch) a.grudge=owner.grudgeT>0;
  const list=owner.arrowFx??=[];
  if(list.length>=16)list.shift();
  list.push({at:owner.anim,x,y,k:kind(a),launch,angle:Math.atan2(a.dy||0,a.dx??a.dir)});
}

export function drawBowFx(g,s,cam=0,char=s.char){
  if(s.st==="aim" && char?.bowSkill){
    const t=Math.min(1,s.t);
    g.save();g.translate(s.x-cam,s.y-50);g.globalAlpha*=.35+.55*t;
    sun(g,56-15*t,s.anim*1.7);
    for(let i=0;i<12;i++){
      g.rotate(tau/12);
      const d=40+36*(1-(s.anim*1.9+i*.37)%1);
      shape(g,"#ffd16a",d,0,d+8,-1.6,d+13,0,d+8,1.6);
    }
    g.restore();
  }
  const fx=s.arrowFx;
  if(!fx)return;
  for(let i=fx.length-1;i>=0;i--){
    const {at,x,y,k,launch,angle}=fx[i],u=(s.anim-at)/[launch ? .38 : .56,.35,.48][k];
    if(u>=1||u<0){fx.splice(i,1);continue;}
    const p=1-(1-u)**3,r=(launch?8:4)+p*[23,42,68][k];
    g.save();g.translate(x-cam,y);if(k===0)g.translate(6*Math.sin(u*5)*u,14*u*u);
    g.rotate(angle);g.globalAlpha*=k===0 ? 1-u*u : 1-u;
    if(k===0){
      for(let j=0;j<6;j++){
        g.rotate(tau/6);
        leaf(g,r*(j%2?.7:1),0,u*4+j,1-u*.38);
      }
    }else if(k===1){
      ring(g,0,0,r*(launch?.35:1),r,"#8be8ff",3-2*u);
      for(let j=0;j<8;j++){
        g.rotate(tau/8);
        shape(g,"#c6faff",r*.5,0,r,-2,r*1.35,0,r,2);
      }
    }else{
      sun(g,r,u*.7);
      shape(g,"#fff3a6",-r*1.6,0,0,-5,r*1.6,0,0,5);
      shape(g,"#ffffef",0,-r,-3,0,0,r,3,0);
    }
    g.restore();
  }
}

// 记仇由战斗计时器驱动，连续受击会重播红光。grudgeMax：这一次一共多久（天赋「记仇到底」会翻倍）；
// 以前只按 4 秒算，翻倍以后光圈半径成了负数，浏览器报错，不死长夜整个屏幕花掉。
export function drawGrudge(g,s,cam=0,char=s.char){
  if(!(s.grudgeT>0) || s.hp<=0) return;
  const age=Math.max(0,(s.grudgeMax||char.grudge.t)-s.grudgeT),t=s.anim,fade=Math.min(1,s.grudgeT/.55);
  g.save();g.translate(s.x-cam,s.y);g.scale(s.face||1,1);
  const alpha=g.globalAlpha*fade;
  if(age<.38){
    const u=age/.38,r=26+u*42;
    g.globalAlpha=alpha*(1-u)**2;
    const aura=g.createRadialGradient(0,-46,0,0,-46,r);
    aura.addColorStop(0,"#a30623");aura.addColorStop(.65,"#ea123a88");aura.addColorStop(1,"#a8062400");
    g.fillStyle=aura;g.fillRect(-r,-46-r,2*r,2*r);
    ring(g,0,-46,r*.78,r,"#ff4960",2);
  }
  g.shadowColor="#ff1035";g.shadowBlur=5;
  for(let i=0;i<15;i++){
    const u=(t*(.75+i%3*.21)+i*.618)%1;
    const a=t*5+i*2.4,x=12+12*Math.sin(Math.PI*u)+8*Math.cos(a)+(1-fade)*11;
    const y=-16-u*69+4*Math.sin(a);
    g.globalAlpha=alpha*Math.sin(Math.PI*u);
    shape(g,i%3?"#ff2b45":"#ff997a",x,y-3,x+1.3,y,x-1,y+4,x-1.3,y);
  }
  g.restore();
}
