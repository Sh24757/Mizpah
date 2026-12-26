import { drawBody, hipOf } from "./illustrated-jump.js?v=1798300878"
import { hasStrike, strikeOf, strikeFx, handOf, handB, spot, SHO, SHOB } from "./strikes.js?v=1798300878"
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const rad=Math.PI/180
// Local pose coordinates: lean, compression, stride, grip x/y, heading, off hand x/y.
export const poses={
 chenluo:[[3,0,0,36,-25,-62,-6,-19],[-8,11,6,24,-58,-96,7,-27],[18,12,17,61,-45,9,-16,-22],[26,23,16,22,-36,-63,9,-24]],
 tengxi:[[6,0,0,39,-18,-64,-17,-6],[15,16,7,27,-49,-80,-38,-24],[23,12,18,66,-42,-8,-57,-35],[37,22,26,45,-23,-9,-45,-36]],
 lenie:[[5,0,0,44,-26,-62,0,0],[-13,14,10,32,-76,-117,0,0],[24,17,23,60,-40,12,0,0],[41,32,29,25,-12,12,0,0]],
 weijie:[[3,0,0,45,-24,-25,-18,-5],[-10,10,12,23,-30,-15,-45,-32],[17,11,30,70,-44,-5,-58,-48],[27,20,31,49,-16,-15,-59,-44]],
 ximeng:[[4,0,0,46,-28,0,27,-21],[-7,9,15,66,-50,0,2,-50],[0,7,15,67,-50,0,-15,-55],[24,23,29,46,-16,19,-35,-25]],
 xiancai:[[8,2,0,35,-7,28,-21,-6],[25,29,20,15,-25,-47,-42,-30],[34,23,31,65,-53,0,-62,-36],[57,41,34,36,-7,-21,-68,-36]],
 yanxin:[[6,0,0,43,-11,19,-22,-4],[-16,18,12,30,-81,-113,-29,-29],[22,19,20,54,-37,10,28,-18],[22,26,23,38,-32,4,38,-14]],
 chaolin:[[2,0,0,40,-23,-71,-23,-6],[-14,10,8,25,-65,-89,29,-29],[13,9,16,66,-40,-9,-44,-29],[-15,12,15,40,-43,-78,49,-47]]
}
export const colors={chenluo:'#ffe091',tengxi:'#adffa5',lenie:'#ffc557',weijie:'#9addff',ximeng:'#daf48d',xiancai:'#df99ff',yanxin:'#ffad48',chaolin:'#65ffed'}
// Attacks share the per-weapon key poses in strikes.js. Those are written for the
// 90-unit rig; the painted puppet is the same body 1.16 times larger, so a
// uniform scale about the feet maps shoulders, reach, ground and effects alike.
const K=1.16
// Grip-to-tip length of each painted weapon, in rig units.
const TIP={chenluo:21.5,tengxi:26,lenie:42,weijie:42,xiancai:17,yanxin:36.5,chaolin:21.5}
const SOFT={xiancai:'#f6d9ff'}
// Puppet pose -> rig pose, used as the start and end of every attack.
function toRig(id,p){
 const a=p[0]*rad,c=Math.cos(a),n=Math.sin(a),H=hipOf(id)
 const at=(x,y)=>[(x*c-y*n)/2/K,(x*n+y*c-H+p[1])/2/K]
 const q={lean:a,x:0,y:p[1]/2/K,drop:0,leg:0,rot:0,tuck:0,ws:1,sh:0,w:p[5]*rad}
 const polar=(h,S)=>[Math.atan2(h[1]-S[1],h[0]-S[0]),Math.hypot(h[0]-S[0],h[1]-S[1])]
 ;[q.arm,q.r]=polar(at(p[3],p[4]),spot(q,SHO));[q.oa,q.or]=polar(at(p[6],p[7]),spot(q,SHOB))
 q.ow=q.oa
 return q
}
function drawStrike(g,s,img,q,motion,base,air,bow,k){
 const id=s.char.id,a=q.lean,c=Math.cos(a),n=Math.sin(a),H=hipOf(id),sink=2*K*(q.drop+Math.max(0,q.y))
 const flat=q.rot?{...q,rot:0}:q,X=K*q.x,Y=K*Math.min(0,q.y)
 // Absolute rig point -> the hip-relative, leaned frame used by drawBody.
 const local=h=>{const x=2*(K*h[0]-X),y=2*(K*h[1]-Y)+H-sink;return [x*c+y*n,y*c-x*n]}
 const grip=local(handOf(flat)),w=q.w-a
 let off=q.or>2?local(handB(flat)):[base[6],base[7]],pull=0
 if(q.two)off=[grip[0]-15*Math.cos(w),grip[1]-15*Math.sin(w)]
 if(bow){
  pull=clamp(q.pull/15);const reach=14+48*pull
  const nock=[grip[0]-reach*Math.cos(w),grip[1]-reach*Math.sin(w)]
  off=[nock[0]+(-46-nock[0])*q.rel,nock[1]+(-34-nock[1])*q.rel]
 }
 let p=[a/rad,sink+(motion?motion.p[1]*.42:0),0,grip[0],grip[1],q.w/rad,off[0],off[1]]
 if(bow)p=p.map((v,i)=>base[i]+(v-base[i])*k)
 const l=Math.abs(q.leg)*(bow?k:1),tuck=q.tuck*(bow?k:1),far=[23+17*l,-23-17*l]
 const foot=i=>[far[i]+((i?-14:24)-far[i])*tuck,Math.max(air?(i?26:14):0,(i?50:38)*tuck),(i?.8:.12)*tuck,i?-10:10]
 const legs=motion?.legs||(q.leg<0?[[...foot(1).slice(0,3),10],[...foot(0).slice(0,3),-10]]:[foot(0),foot(1)])
 const C={glow:colors[id],soft:SOFT[id]},fx=layer=>{g.save();g.scale(K,K);strikeFx(g,layer,q,C);g.restore()}
 // The off-hand dagger slides out during the windup and is put away at the end.
 const knife=clamp(Math.min((s.t||0)/.04,((s.M.t||.34)-(s.t||0))/.08))
 g.save()
 if(s.tideBack||bow&&s.lookBack)g.scale(-1,1)
 fx('back')
 g.save();g.translate(X,Y)
 if(q.rot){g.translate(0,-40*K);g.rotate(q.rot);g.translate(0,40*K)}
 drawBody(g,s,img,false,{p,legs,flow:Math.sin(Math.PI*Math.min(1,(s.t||0)/(s.M.t||.34))),pull,ws:q.ws,ows:(q.ows??1)*knife,off:id==='xiancai'&&knife>0?q.ow:null})
 g.restore()
 fx('front')
 g.restore();return true
}
export function drawAction(g,s,img,motion=null,rig=null){
 const id=s.char.id
 if(!poses[id]||(!img?.naturalWidth&&id!=="tengxi"&&id!=="chenluo"&&id!=="xiancai"))return false
 const dash=s.st==='dodge',heavy=s.move==='heavy'||s.empowered
 if(!dash&&(s.st!=='attack'||!s.M))return false
 const vertical=dash?(s.tideDash||s.dodgeVertical||0):0
 const air=s.ground===false
 const [rest,ready,hit,evade]=poses[id],bow=id==='ximeng',water=id==='chaolin',stone=id==='yanxin',wind=id==='weijie',knife=id==='xiancai'
 const T=dash?.32:s.M.t||.34,t=s.t||0,hits=dash?[.14]:s.M.hits||[s.M.a0??.08],first=hits[0],last=hits.at(-1)
 // A dash can connect on the first simulation tick, without a windup.
 const down=first<=0?1:smooth(t/(first*.56)),strike=first<=0?1:smooth((t-first*.56)/(first*.44))
 const recover=smooth((t-last-(T-last)*.17)/((T-last)*.83))
 const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f)
 let end=hit.slice(),prep=ready.slice()
 if(!dash){
 if(wind&&!heavy){const phase=Math.max(0,Math.min(2,(t-first)/Math.max(.001,(hits[1]??first+.06)-first)))
 end[3]-=20*Math.sin(phase*Math.PI)**2;end[5]+=15*Math.sin((phase-.5)*Math.PI);end[4]+=7*Math.cos(phase*Math.PI)}
 if(heavy&&!bow&&!water){prep[4]=-88;prep[5]=-124;end[1]+=7;end[5]=stone?14:knife?4:19;end[0]+=knife?0:4;if(knife)end[4]=-65}
 else if(s.move==='l2'&&!bow&&!water&&!wind){prep[5]=18;prep[4]=-15;end[5]=-50;end[4]=-53}
 if(heavy&&knife){prep=[32,33,23,32,-24,-16,-51,-15];end=[26,24,34,63,-56,-29,-54,-43]}
 if(heavy&&wind){prep=[-12,25,17,24,-35,7,-35,-42];end=[26,22,39,70,-51,-4,-57,-41]}
 if(bow&&heavy)end[0]=-12
 if(water&&heavy){prep[4]=-91;end[5]=20;end[4]=-25}
 }
 const grab=!dash&&s.M.grab
 if(!dash&&!grab&&hasStrike(s.char)){
  const theta=Math.atan2(Math.sin(s.shotA||0),Math.abs(Math.cos(s.shotA||0))),base=motion?.p||rest
  const q=strikeOf(s.char,s.move,s.M,t,{ground:!air,mem:rig,anim:s.anim||0,shotA:bow?theta:s.shotA,pow:s.empowered||s.pow,chain:s.chain,rest:toRig(id,base),len:TIP[id],aimY:-52/K})
  if(q)return drawStrike(g,s,img,q,motion,base,air,bow,bow?down*(1-recover):1)
 }
 if(grab){
  prep=[-12,12,8,31,-28,-58,-12,-27]
  end=[27,19,21,18,-11,22,65,-61]
  if(T>.6)end=mix(end,[38,30,24,20,-6,30,48,-18],smooth((t-.30)/.19))
  else end=mix(end,[-8,9,10,26,-23,-49,7,-33],smooth((t-.2)/.15))
 }
 if(motion&&!dash){
  prep[1]+=motion.p[1]*.42;end[1]+=motion.p[1]*.42
 }
 const base=motion?.p||rest
 const back=dash&&!vertical&&(s.dodgeBack||s.vx< -20)
 const p=dash?mix(rest,back?[-20,20,24,40,-32,-49,33,-19]:evade,smooth(t/.115)*(1-smooth((t-.19)/.13))):mix(mix(mix(base,prep,down),end,strike),base,grab&&T>.6?smooth((t-.49)/(T-.49)):recover)
 let feet=air?[19,29]:[0,0]
 const step=Math.sin(Math.PI*clamp(t/T))
 if(vertical){
  const up=vertical<0
  const v=mix(rest,up?[-9,4,8,44,-65,-59,-26,-5]:[35,12,16,43,-9,27,-42,-52],step)
  p.splice(0,8,...v);feet=up?[38*step,13*step]:[10*step,29*step]
 }else if(!dash){
  if(s.move==='dash'){p[0]+=16*step;p[1]+=12*step;p[3]+=6*step;feet=[0,16*step]}
  if(air){feet=[13+17*step,27-14*step];p[2]-=7*step}
  if(s.move==='air'){p[0]+=7*step;if(!bow&&!water)p[5]+=21*step}
  if(s.move==='l3'&&!bow){p[1]+=9*step;p[5]+=17*step}
  if(bow){
   const aim=s.shotA||0,theta=Math.atan2(Math.sin(aim),Math.abs(Math.cos(aim)))
   const k=down*(1-recover)
   p[0]*=1-k
   p[3]+=k*(35+29*Math.cos(theta)-p[3]);p[4]+=k*(-44+29*Math.sin(theta)-p[4])
   p[5]=theta/rad*k
   const pull=down*(1-smooth((t-first)/.035))
   const reach=14+48*pull
   const grip=down*(1-smooth((t-first)/.09))
   p[6]+=grip*(p[3]-reach*Math.cos(p[5]*rad)-p[6])
   p[7]+=grip*(p[4]-reach*Math.sin(p[5]*rad)-p[7])
   if(heavy&&air)feet=[32*step,16*step]
  }
 }
 const color=colors[id],draw=(alpha,dx)=>{
 g.save();g.globalAlpha*=alpha;g.translate(vertical?0:dx,vertical?-vertical*Math.abs(dx):0)
 drawBody(g,s,img,false,{p,feet,legs:motion?.legs,flow:Math.sin(Math.PI*Math.min(1,t/T)),pull:bow&&!dash?down*(1-smooth((t-first)/.035)):0})
 g.restore()}
 g.save()
 if(!dash&&(s.tideBack||bow&&s.lookBack))g.scale(-1,1)
 if(dash)for(let i=3;i>0;i--)draw(.24*Math.sin(Math.PI*Math.min(1,t/T))/i,(back?1:-1)*i*12)
 draw(1,0)
 g.scale(.5,.5)
 for(const [i,at] of hits.entries()){
 const u=(t-at)/(dash?.16:wind&&!heavy?.085:heavy?.19:.13)
 if(u<0||u>1)continue
 g.save();g.globalAlpha*=1-u;g.shadowColor=color;g.shadowBlur=7;g.strokeStyle=color;g.fillStyle=color;g.lineCap='round'
 const a=p[0]*rad,x=p[3]*Math.cos(a)-p[4]*Math.sin(a),y=-(stone?76:water?74:knife?72:id==='weijie'?78:77)+p[1]+p[3]*Math.sin(a)+p[4]*Math.cos(a)
 if(grab){
  g.translate(p[6]*Math.cos(a)-p[7]*Math.sin(a),-75+p[1]+p[6]*Math.sin(a)+p[7]*Math.cos(a))
  g.rotate(u*1.6);g.lineWidth=3
  const r=10+18*u;g.strokeRect(-r,-r,2*r,2*r)
  for(let j=0;j<6;j++){g.rotate(Math.PI/3);g.fillRect(r+6,-2,5,5)}
 }else if(water||bow||dash){
 g.translate(dash?-35:x+30,dash?-42:y);if(back)g.scale(-1,1);if(vertical)g.rotate(vertical*Math.PI/2);if(bow&&!dash)g.rotate(p[5]*rad)
 for(let j=-1;j<=1;j++){g.lineWidth=j?2:4;g.beginPath();g.moveTo(-30-62*u,j*12);g.quadraticCurveTo(18,j*8,48+25*u,j*4);g.stroke()}
 }else{
 g.translate(x,y);g.rotate(p[5]*rad)
 const R=id==="chenluo"?54:id==="tengxi"?64:knife?39:stone?86:98,dir=s.move==='l2'&&!wind?-1:1
 g.scale(1,dir)
 if(wind){g.beginPath();g.moveTo(-12,0);g.lineTo(R,-5);g.lineTo(R+(heavy?57:32),0);g.lineTo(R,4);g.fill()}
 else{const sweep=(heavy?2.05:1.32)*(1-u*.55);g.beginPath();g.arc(0,0,R,-sweep,0);g.quadraticCurveTo(R-17,-R*sweep*.39,R*Math.cos(sweep),-R*Math.sin(sweep));g.fill();g.strokeStyle='#fffbe8';g.lineWidth=2;g.beginPath();g.arc(0,0,R,-sweep,0);g.stroke()}
 for(let j=0;j<7;j++){const q=j*2.4+i;g.fillRect(R+Math.cos(q)*(8+u*32),Math.sin(q)*(9+u*34),4,3)}
 }
 g.restore()
 }
 g.restore();return true
}
