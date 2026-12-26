import {drawBody,drawJump} from "./illustrated-jump.js?v=1798306433"
import {drawAction,poses,colors} from "./illustrated-action.js?v=1798306433"
import {stride} from "./tengxi-stride.js?v=1798306433"

const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,x)=>a.map((v,i)=>v+(b[i]-v)*smooth(x))
const rad=Math.PI/180
// Each ultimate has its own windup, release and recovery, sampled on the
// simulation clock. Mobile casts can be interrupted by a new action.
const casts={
 lenie:[.52,.24,[-6,9,12,39,-79,-98,0,0],[32,33,21,41,-38,90,0,0]],
 weijie:[.58,.27,[12,18,8,33,-47,-73,21,-40],[-9,0,6,46,-66,-74,-51,-52]],
 ximeng:[.58,.23,[-8,8,16,66,-48,0,4,-48],[-17,15,19,62,-38,-4,-34,-52]],
 xiancai:[.54,.22,[28,26,14,32,-33,6,11,-40],[-7,6,12,41,-61,-59,-50,-74]],
 yanxin:[2,.24,[-8,5,12,46,-49,-69,-16,-34],[20,24,22,53,-28,14,32,-32]],
 chaolin:[.39,.09,[-9,12,7,36,-72,-68,20,-22],[24,16,14,66,-49,-4,-56,-41]],
 chenluo:[.48,.14,[-12,9,7,24,-60,-83,19,-38],[19,13,18,60,-48,-8,-12,-24]],
 tengxi:[.56,.21,[22,25,8,31,-15,6,-30,-29],[-5,6,13,43,-85,-66,-52,-40]]
}
function ring(g,color,r,y,alpha){
 g.save();g.globalAlpha*=clamp(alpha);g.lineWidth=1.6;g.strokeStyle=color
 g.beginPath();g.ellipse(0,y,r,r*.22,0,0,Math.PI*2);g.stroke();g.restore()
}
function locomotion(s,rig,rest){
 const id=s.char.id,back=s.vx< -20,clock=s.anim||0
 const speed=Math.hypot(s.vx||0,s.vz||0)||s.char.stats?.speed||210
 const hz=Math.max(.8,Math.min(3.4,speed/(back?84:125)))
 const prev=rig?.stride,dt=prev?.id===id?clock-prev.clock:1
 const phase=dt>=0&&dt<.16?(prev.phase+dt*hz)%1:clock*hz%1
 if(rig)rig.stride={id,clock,phase}
 const wave=Math.cos(phase*2*Math.PI),bounce=Math.cos(phase*4*Math.PI)
 if(back){
  const legs=[phase,(phase+.5)%1].map((v,i)=>{
   const u=clamp((v-.6)/.4),side=i?-1:1
   return [side*19+(v<.6?v*42-12.6:12.6*Math.cos(Math.PI*u)),11*Math.sin(Math.PI*u),.13*Math.sin(Math.PI*u),side*9]
  })
  const p=rest.slice();p[0]-=7;p[1]+=8+bounce*3;p[4]-=11+wave*3
  return {p,legs,flow:.16}
 }
 const {pose:p,legs}=stride(.25+.5*((phase+.5)%1),rest)
 if(id==='chenluo')p.splice(0,8,(s.fear?26:12)+bounce*2,p[1],0,35+wave*14,-25+wave*8,-49+wave*14,-6-wave*5,-24-bounce*3)
 if(id==='lenie')p.splice(0,6,20+bounce*2,p[1],0,34+wave*5,-15+bounce*4,-48+wave*7)
 // Keep the free hand near the hip. At slower speeds shorten the swing
 // without changing the foot cycle or the angle used for aiming.
 const w=wave*Math.max(.28,Math.min(1,speed/(s.char.stats?.speed||210)))
 if(id==='weijie')p.splice(0,8,16+bounce*2,p[1],0,37+w*8,-18+w*4,-19+w*5,-13-23*w,-14+5*w)
 if(id==='ximeng')p.splice(0,8,12+bounce*2,p[1],0,43+w*4,-21+w*2,6+w*3,-9-17*w,-14+4*w)
 if(id==='xiancai')p.splice(0,8,32+bounce*2,p[1]+5,0,26+w*12,-15+w*5,9+w*6,-18-25*w,-16+6*w)
 if(id==='yanxin')p.splice(0,8,17+bounce*3,p[1]+4,0,37+w*4,-17+w*2,8+w*3,-15-15*w,-12+3*w)
 if(id==='chaolin')p.splice(0,8,12+bounce*2,p[1],0,33+w*6,-16+w*3,-58+w*5,-10-19*w,-12+4*w)
 if(id==='tengxi')p.splice(0,8,22+bounce*2,p[1],0,34+w*9,-15+w*4,-20+w*5,-14-22*w,-13+5*w)
 return {p,legs,flow:.78+.15*wave}
}
export function drawEnsemble(g,s,img,rig){
 const {st,char:{id},anim=0,t=0,vy=0,ult,ground}=s
 if(!poses[id]||(!img?.naturalWidth&&id!=='tengxi'&&id!=='chenluo'&&id!=='xiancai'))return false
 const [rest,ready,hit]=poses[id],color=colors[id],bow=id==='ximeng',water=id==='chaolin'
 const [duration,contact,prep,release]=casts[id]
 const mobile=['run','idle','jump'].includes(st)
 const airborne=ground===false||st==='jump'
 const draw=(p,other={})=>drawBody(g,s,img,false,{p,flow:.25,feet:airborne?[15,22]:[0,0],...other})
 const cloud=s.cloud&&id==='tengxi'
 g.save()
 try{
 if(rig&&(airborne||!['ko','dead'].includes(st)))delete rig.fallenAt
 if(st==='dead'||st==='ko'){
  if(rig&&!airborne)rig.fallenAt??=anim
  const v=airborne?0:smooth((rig&&s.anim!=null?anim-rig.fallenAt:t)/.42)
  g.translate(0,-13*v);g.rotate(airborne?vy*.00045-.52:-1.57*v)
  return draw(mix(rest,[10,16,4,39,-21,-50,-14,-18],v))
 }
 if(st==='hurt'||st==='stun'){
  const stun=st==='stun',k=stun?.55+.28*Math.sin(anim*11):airborne?1:1-smooth(t/.39)
  if(stun)for(let j=0;j<3;j++){const a=anim*7+j*2.094;g.fillStyle='#ffdf81';g.fillRect(16*Math.cos(a)-2,-98+4*Math.sin(a),4,4)}
  if(airborne)g.rotate(-.28+.13*Math.sin(vy*.005))
  return draw(mix(rest,[stun?20:-24,11,7,26,-20,9,-36,-25],k),{flow:k})
 }
 if(st==='burrow'||st==='emerge'){
  const p=[49,37,23,43,-25,11,-49,-27]
  if(st==='burrow')return draw(mix(rest,p,t/.13))
  return draw(mix(mix(p,[-9,1,9,49,-68,-45,-32,-13],t/.145),rest,(t-.155)/.165),{flow:1})
 }
 if(s.chasing||st==='chase'){
  const q=clamp(t/(s.chaseT||.49)),step=stride(q,[31,12,9,41,-21,-12,-39,-26])
  return draw(step.pose,{legs:step.legs,flow:1})
 }
 if(st==='plunge'||st==='land'){
  const plunge=st==='plunge',h=plunge?smooth(t/.13):1-smooth((t-.1)/.3)
  const angle=bow?24:water||id==='tengxi'?68:id==='xiancai'?59:87
  return draw(mix(rest,[plunge?13:32,plunge?6:32,19,42,plunge?-23:-30,angle,-39,-48],h),{flow:plunge?1:h*.5,feet:plunge?[28,36]:[0,0]})
 }
 if(id==='chenluo'&&mobile){
  const m=st==='run'?locomotion(s,rig,rest):null
  if(s.sightAge>=0&&s.sightAge<.3){
   const k=Math.sin(Math.PI*Math.sqrt(s.sightAge/.3))
   ring(g,color,12+18*k,-68,k)
   return draw(mix(m?.p||rest,[-29,16,19,23,-27,-72,6,-32],k),{legs:m?.legs,flow:k})
  }
  const age=s.copyAge,kind=s.copyPose
  const contact=kind==='oath'?s.oathContact:.105,D=kind==='stone'?1.4:contact+.35
  if(age>=0&&age<D){
   const shapes={
    read:[-7,3,3,36,-50,-33,31,-40],seal:[32,31,21,36,-22,80,-24,-30],
    life:[-14,2,6,35,-79,-85,6,-35],burn:[12,19,16,57,-36,7,-41,-36],
    stone:[8,28,12,29,-37,-78,13,-30],oath:[27,22,23,58,-26,33,-31,-28],
    bow:[-17,14,21,65,-33,-3,-7,-33],tide:[24,12,16,60,-56,4,-34,-29],
    wind:[-6,4,10,42,-72,-54,-48,-45]
   }
   const k=smooth(age/contact),out=smooth((age-contact)/(D-contact))
   const windup=kind==='oath'?[-11,7,10,24,-92,-109,10,-29]:prep
   ring(g,color,12+out*42,-8-(kind==='read'?45*k:0),1-out)
   return draw(mix(mix(windup,shapes[kind]||release,k),m?.p||rest,out),{legs:m?.legs,flow:1-out})
  }
 }
 if(st==='aim'||st==='hover'||s.pend&&mobile){
  const v=smooth(t/.18),p=mix(rest,prep,v)
  if(bow){p[5]=(s.aimA||0)/rad;p[6]=p[3]-62*Math.cos(p[5]*rad);p[7]=p[4]-62*Math.sin(p[5]*rad)}
  p[1]+=2*Math.sin(anim*7)
  ring(g,color,32-11*(anim*2%1),-2,.85)
  return draw(p,{pull:bow?v:0,flow:.6})
 }
 if(st==='skill'||mobile&&ult!=null&&ult>=0&&ult<duration){
  const age=st==='skill'?t:ult,C=s.quick?.1:contact,D=s.quick?.3:duration
  const releaseK=smooth((age-C*.55)/(C*.45)),out=smooth((age-C)/(D-C))
  const p=mix(mix(mix(rest,prep,age/(C*.55)),release,releaseK),rest,out)
  if(s.quick)return draw(mix(rest,hit,Math.sin(Math.PI*clamp(age/D))))
  if(bow&&s.lookBack)g.scale(-1,1)
  ring(g,color,18+out*34,-4,1-out)
  return draw(p,{flow:1-out,pull:bow?1-releaseK:0})
 }
 if(water&&mobile&&s.tideShift>0){
  const q=clamp(1-s.tideShift/.36)
  ring(g,color,13+q*29,-6-40*q,1-q)
  return draw(mix([28,28,11,43,-16,-25,-44,-36],rest,q),{flow:1-q})
 }
 if(water&&mobile&&s.poolAge>=0&&s.poolAge<.34){
  if(s.poolBack)g.scale(-1,1)
  return draw(mix([20,15,18,62,-45,12,-43,-27],rest,s.poolAge/.34),{flow:1-s.poolAge/.34})
 }
 if(s.waveAge>=0&&s.waveAge<.2&&st==='jump'){
  if(s.waveBack)g.scale(-1,1)
  return draw(mix([22,8,11,62,-44,s.waveAngle||0,0,0],rest,s.waveAge/.2),{flow:1})
 }
 if(st==='attack'||st==='dodge'){
  const moving=st==='attack'&&!airborne&&!cloud&&Math.abs(s.vx)>42&&!s.M?.grab&&s.move!=='heavy'
  return drawAction(g,s,img,moving?locomotion(s,rig,rest):null,rig)
 }
 if(cloud){ /* 踩在云上（cloud.js 的 ride）：停着左右晃，滑起来压低身子杖指前头，往上冲缩着，往下掉两手扬起来 */
  const {v,air,up,sq}=s.cloud,k=smooth(Math.max(v*1.25,air)),w=Math.sin(anim*2.2)*(1-k),u=Math.max(0,up),f=Math.max(0,-up),l=(a,b)=>a+(b-a)*k
  return draw([l(4,20)+w*4+4*u-14*f,l(3,12)+10*u-6*f+22*sq,l(6,13),l(41,47)-6*u,l(-33,-19)+14*u-30*f,l(-78,-14)+w*7+14*u-42*f,l(-42,-52),l(-24,-36)+w*4+22*u-22*f],{feet:[0,0],flow:l(.3,.9)})
 }
 if(airborne)return drawJump(g,s,img)
 if(st!=='run'&&rig?.landT>0){
  const settle=Math.sin(Math.PI*clamp(1-rig.landT/.14)**.72)
  const p=rest.slice()
  p[0]+=id==='xiancai'?27:14;p[1]+=id==='yanxin'?26:water?10:17
  p[2]+=8;p[4]+=9;p[5]+=16;p[6]-=13
  return draw(mix(rest,p,settle),{flow:.15+.5*settle})
 }
 if(st==='run'){
  const m=locomotion(s,rig,rest)
  if(rig?.landT>0)m.p[1]+=10*clamp(rig.landT/.14)
  return draw(m.p,m)
 }
 const p=rest.slice(),b=Math.sin(anim*(id==='yanxin'?3:4))
 p[1]+=1.8*b;p[4]+=1.5*b;p[5]+=2*b
 if(s.empowering){ring(g,color,25+3*b,0,.85);return draw(mix(p,ready,.6))}
 return draw(p,{flow:.1+.08*b})
 }finally{g.restore()}
}
