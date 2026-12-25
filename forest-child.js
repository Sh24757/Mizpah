// 藤希·森林之子。8×9，脚底原点 (128,216)。
let atlas;
const sample=(ids,u)=>ids[Math.min(ids.length-1,Math.max(0,Math.floor(u*ids.length)))];
const attacks={
  l1:[[32,33],[34],[35,36]],
  l2:[[36,37],[38],[39,44]],
  l3:[[40,41],[42,43],[43,31,28]],
  air:[[44],[38,34],[35,12]]
};

export function forestFrame(s,rig) {
  const {st,t=0,anim=0,vy=0,ground=true,M}=s;
  if(st==="ko" || st==="dead"){
    if(!ground){delete rig.forestFall;return vy<0?57:58;}
    rig.forestFall??=anim;
    return sample([56,60,61,61,62,62,63],(anim-rig.forestFall)/1.04);
  }
  delete rig.forestFall;
  if(st==="hurt") return ground?sample([56,57,56,60,8],t/.34):vy<0?57:58;
  if(st==="stun") return sample([59,61,59],anim%.85/.85);
  if(s.chasing){
    const duration=s.chaseT||.3;
    return t<duration?sample([52,53,54,54,54],t/duration):sample([55,12,13],(t-duration)/.2);
  }
  if(st==="dodge"){
    const ids=s.dodgeVertical?(s.dodgeVertical<0?[8,9,11,12]:[12,45,46,15]):
      s.dodgeBack?[31,30,29,28]:[28,29,30,30,31];
    return sample(ids,t/.32);
  }
  if(st==="plunge") return t<.09?44:45;
  if(st==="land") return sample([46,46,47,15,14],t/.35);
  if(st==="attack"){
    const [start,strike,recover]=attacks[s.move]||attacks.l1;
    const hit=M?.a0??.07,end=M?.a1??.15;
    if(t<hit)return sample(start,t/hit);
    if(t<end)return sample(strike,(t-hit)/(end-hit));
    return sample(recover,(t-end)/Math.max(.01,(M?.t??.26)-end));
  }
  // 乘风可随时接追云和普攻，施法帧不遮挡出招。
  const age=s.ult??(5-(s.rideT||0));
  if(s.rideT>0 && age>=0 && age<.48)return sample([48,49,50,51,50,12],age/.48);
  if(!ground||st==="jump"){
    // 起跳先提膝，再伸腿，二段跳也随向上速度重新起势。
    const extra=s.jumps>=2;
    const speed=extra?s.char.stats.airJump||460:s.char.stats.jump;
    if(vy < -.79*speed)return 20;
    if(vy < -.57*speed)return 19;
    return sample(extra?[8,11,12,50,55,13,14]:[9,10,11,12,13,14],.5+.5*vy/speed);
  }
  if(rig.landT>0)return rig.landT>.07?15:8;
  // 地面移动与待机共用同一段悬浮动画，起停和转向时相位连续。
  return sample([0,1,2,1,3,4,5,6,7,0],anim%2.1/2.1);
}

// 两层叶丛分别绘在脚尖前后，叶片随风偏向身后。
function meadow(g,time,front){
  const n=front?16:23;
  const greens=front?["#488748","#79ae43","#b3d85b"]:["#295d40","#387840","#579635"];
  for(let i=0;i<n;i++){
    const u=2*i/(n-1)-1;
    const wave=Math.sin(time*4+i*1.72);
    const h=(front?5:9)+2*Math.cos(i*4)+wave;
    g.save();
    g.translate(u*25,-1-2*u*u);
    g.rotate(u*.82-.25+.13*wave);
    g.fillStyle=greens[i%3];
    g.beginPath();g.moveTo(-1,0);
    g.quadraticCurveTo(-5,-h*.6,1,-h);
    g.quadraticCurveTo(4,-h*.28,-1,0);g.fill();
    g.restore();
  }
  const flowers=front?[-22,-14,-4,8,19]:[-26,-18,-10,12,24];
  for(const x of flowers){
    g.save();
    g.translate(x+Math.sin(time*3+x), (front?-3:-8)+1.5*Math.sin(x+time*3));
    g.rotate(x+.25*Math.sin(time*3+x));
    const r=1.4+.35*Math.cos(x);
    g.fillStyle=front?"#fff9dd":"#ffecae";
    g.beginPath();
    for(let k=0;k<5;k++){
      g.rotate(Math.PI*2/5);g.beginPath();g.ellipse(r,0,r,.72*r,0,0,Math.PI*2);g.fill();
    }
    g.fillStyle="#e99d2e";g.beginPath();g.arc(0,0,r*.7,0,Math.PI*2);g.fill();
    g.restore();
  }
}

// 普通待机保留疏朗花环。
function garland(g,time){
  for(let j=0;j<15;j++){
    const a=time*1.5+j*Math.PI*2/15;
    g.save();
    g.translate(Math.cos(a)*23,-6+Math.sin(a)*4);
    g.rotate(a+.5);
    if(j%3===0){
      g.fillStyle="#fff5ce";
      for(let k=0;k<5;k++){
        g.rotate(Math.PI*2/5);
        g.beginPath();g.ellipse(1.6,0,1.65,1.1,0,0,Math.PI*2);g.fill();
      }
      g.fillStyle="#f2be50";g.fillRect(-.85,-.85,1.7,1.7);
    }else{
      g.fillStyle=j%2?"#afd261":"#6eab49";
      g.beginPath();g.moveTo(-3,0);g.quadraticCurveTo(0,-3,3,0);g.quadraticCurveTo(0,3,-3,0);g.fill();
    }
    g.restore();
  }
}

export function drawForestChild(g,s,rig={}){
  if(!atlas && typeof Image!=="undefined"){
    atlas=new Image();
    atlas.src=new URL("./art/forest-child.webp?v=step1",import.meta.url).href;
  }
  if(!atlas?.naturalWidth)return false;
  const id=forestFrame(s,rig),time=s.anim||0;
  const strike=s.st==="attack" && !s.chasing;
  const hover=id<8 || (id>=48&&id<=51) || strike;
  const step=(s.st==="jump" || s.ground===false) && (id===19 || id===20);

  const dt=Math.max(0,Math.min(.12,time-(rig.floatTime??time)));
  rig.floatTime=time;
  // 步频与朝向无关，移动、停下与出招之间平滑过渡。
  const moving=s.st==="run" || strike;
  const prevMix=rig.bobMix??Number(moving);
  const blend=rig.bobMix=prevMix+(Number(moving)-prevMix)*Math.min(1,dt*9);
  const sway=Math.sin(time*3)*(1-blend)+Math.sin(time*6)*blend;
  const cloud=!!s.cloud?.on;
  const target=step?10:cloud?7+(1+.9*blend)*sway:hover?(strike?10:12)+2*sway:0;
  const previous=rig.floatHeight??target;
  const lift=rig.floatHeight=previous+Math.max(-dt*120,Math.min(dt*90,target-previous));
  // 风势满时滑起来，人跟着倾斜（cloud.js），脚下的花不动。
  const sprite=()=>{
    g.save();
    if(cloud){g.translate(0,-lift);g.rotate(s.cloud.lean*.8);g.translate(0,lift);}
    g.drawImage(atlas,id%8*256,(id>>3)*256,256,256,-64,-108-lift,128,128);
    g.restore();
  };
  g.save();
  if(s.chasing||s.st==="dodge"){
    for(let k=3;k>0;k--){
      g.save();g.globalAlpha*=.32/k;
      g.translate(s.dodgeVertical?0:(s.dodgeBack?1:-1)*k*10,-(s.dodgeVertical||0)*k*10);
      sprite();g.restore();
    }
  }
  const flowers=cloud && s.ground!==false && s.st!=="jump";
  // 起跳时花草留在原地，短暂压低后淡出。
  if(s.ground!==false && s.st!=="jump"){
    rig.takeoff=flowers && Number.isFinite(s.worldX) ? {x:s.worldX,y:s.worldY,time} : null;
  }else if(rig.takeoff){
    const {x,y,time:at}=rig.takeoff;
    const u=(time-at)/.28;
    if(u>=0 && u<1 && Number.isFinite(s.worldX)){
      g.save();
      g.translate((x-s.worldX)*s.face,y-s.worldY);
      g.globalAlpha*=1-u*u;
      g.scale(1,1-.5*u);
      meadow(g,time,false);meadow(g,time,true);
      g.restore();
    }else rig.takeoff=null;
  }
  if(flowers)meadow(g,time,false);
  sprite();
  if(flowers)meadow(g,time,true);
  else if(hover && s.ground!==false)garland(g,time);
  g.restore();
  return true;
}
