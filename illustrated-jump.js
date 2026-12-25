// Head crop, hip height, lean, tucked feet, hand travel and cloth palette.
// Positions are in double-resolution sprite units, relative to the feet.
const styles={
 chenluo:[[0,0,1,1,0],75,10,-33,32,15,21,37,-31,-55,'#ae8549','#543943','#ffe297'],
 tengxi:[[0,0,1,1,0],76,25,-40,28,21,14,43,-22,-65,'#539359','#285438','#bbe982'],
 lenie:[[18,22,65,46,37],78,17,-44,34,23,21,48,-25,-57,'#26456c','#172e50','#e8b869'],
 weijie:[[68,0,83,47,51],78,9,-48,41,17,11,56,-30,-25,'#51577c','#303451','#858db5'],
 ximeng:[[44,0,68,50,36],77,5,-27,17,24,40,62,-36,-4,'#747534','#474925','#b49b55'],
 xiancai:[[42,0,77,58,36],72,36,-47,46,1,44,36,5,27,'#563b65','#302442','#946389'],
 yanxin:[[44,0,66,51,36],76,21,-32,15,32,13,47,1,39,'#554455','#322937','#d59246'],
 chaolin:[[0,0,203,150,120],74,-5,-32,24,9,11,42,-39,-72,'#609684','#336365','#a5dfbd']
}
export const hipOf=id=>styles[id][1]
const limit=x=>Math.max(0,Math.min(1,x))
export function drawJump(g,s,img,landing=false){
 return drawBody(g,s,img,landing,null)
}
export function drawBody(g,s,img,landing,action){
 const id=s.char.id,style=styles[id]
 if(!style||(!img?.naturalWidth&&id!=="tengxi"&&id!=="chenluo"))return false
 const [head,H,lean,bx,by,fx,fy,hx,hy,angle,coat,dark,trim]=style
 const scholar=id==='chenluo'
 const rock=id==='yanxin',water=id==='chaolin',rogue=id==='xiancai',bow=id==='ximeng',wind=id==='weijie',boy=id==='lenie'
 const speed=s.char.stats?.jump||520,two=s.jumps>=2
 const t=action||landing>0?1:limit(.5+.5*(s.vy||0)/(two?s.char.stats?.airJump||speed*.85:speed))
 const l=landing?limit(landing):0, sink=Math.sin(Math.PI*Math.pow(l,.7)), pulse=Math.sin(Math.PI*t)
 // Use the same vertical velocity clock as the fighter. The pose loads
 // and releases while the body is already moving, without delaying input.
 const v=two?(s.char.stats?.airJump||speed*.85):speed
 const age=t*2*v/1500
 const beat=(center,width)=>.5+.5*Math.cos(Math.PI*limit(Math.abs(age-center)/width))
 const load=beat(two?.044:.026,two?.077:.058)
 const drive=beat(rock?.151:rogue?.092:.123,rock?.119:.096)
 const push=two?Math.max(0,1-t*2)**2:0
 const k=two?push+(1-push)*pulse**.72:pulse**(water?1.5:.8)
 const lift=k*(1-(two?.50:.31)*drive)
 const drag=(Math.sin(Math.PI*(t-.19))*(1-push)+.83*push-.36*drive)*(1-l)
 let y=-H+sink*(rock?25:water?10:18)+load*(rock?24:water?11:17)
 let a=(lean*lift+sink*22+4*(1-l)+load*(rogue?21:15)-drive*(water?14:10))*Math.PI/180
 const P=action?.p
 if(P){a=P[0]*Math.PI/180;y=-H+P[1]}
 const skin=rock?'#d59970':'#efb68d',boot=rogue?'#3c2b42':rock?'#614639':'#754939'
 function line(c,w,x,Y,X,z){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,Y);g.lineTo(X,z);g.stroke()}
 function poly(c,...v){g.fillStyle=c;g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();g.fill()}
 function dot(c,x,Y,r){g.fillStyle=c;g.beginPath();g.arc(x,Y,r,0,Math.PI*2);g.fill()}
 function joint(x,Y,X,z,len,side){let d=Math.hypot(X-x,z-Y)||1,h=Math.sqrt(Math.max(0,len*len-d*d/4))*side/d;return [(x+X)/2-(z-Y)*h,(Y+z)/2+(X-x)*h]}
 g.save();g.scale(.5,.5);g.lineCap='round'
 function leg(front){
 const sign=front?1:-1,u=sign*(rock?29:23)
 const raised=two?!front:front
 const legPose=action?.legs?.[front?0:1],hip=legPose?.[3]??sign*10
 const X=legPose?legPose[0]:P?u+sign*P[2]:u+((front?fx:bx)-u)*lift+drive*(raised?(rock?5:15):front?-21:4)
 const z=-9-(legPose?.[1]??action?.feet?.[front?0:1]??0)-(front?fy:by)*lift-drive*(raised?(rock?21:water?25:36): -5)-load*(two?8:0)
 const [m,n]=joint(hip,y,X,z,(H-7)/2,-1),w=rock?26:17
 line(front?'#312b41':'#242037',w,hip,y,m,n);line(front?'#41374b':'#2d263a',w-3,m,n,X,z)
 line(boot,w-4,m*.62+X*.38,n*.62+z*.38,X,z)
 line(rock?trim:'#ac7657',5,m*.63+X*.37,n*.63+z*.37,m*.54+X*.46,n*.54+z*.46)
 g.save();g.translate(X,z);g.rotate(legPose?legPose[2]:lift*(front?.12:.8)+drive*(raised?.18:.86));poly(boot,-8,-4,5,-5,17,3,18,9,-9,9);line('#322331',3,-8,8,16,8);g.restore()
 }
 leg(true);leg(false)
 g.translate(0,y);g.rotate(a)
 const tail=wind?94:rock?47:62, end=P?29-48*action.flow:40-49*drag+7*Math.sin(6*t)*pulse
 poly(dark,-18,-44,-tail,end,-tail+21,end-7,-tail+11,end+11,9,1)
 poly(coat,-16,-47,-tail,end,-tail+26,end-13,-tail+19,end-2,-5,-12)
 if(wind){poly('#7983a8',0,-54,-39,-51,-99,-28-28*(action?.flow??drag),-125,-36-41*(action?.flow??drag),-96,-41-30*(action?.flow??drag),-48,-64,-5,-65)}
 if(bow){line('#623f2e',16,-15,-17,-37,-54);for(let j=0;j<3;j++)line('#d8ae74',4,-40+j*6,-55,-53+j*6,-74)}
 const X=P?P[3]:hx+10*lift-9*load,Y=P?P[4]:hy+9*sink+11*load-drive*(water?36:rock?15:boy?28:20)+(water?-14:rock?-8:boy?9:-6)*lift
 function arm(x,z,near){
 const sx=near?-11:11,[m,n]=joint(sx,-42,x,z,32,1)
 line(rock?dark:coat,rock?25:17,sx,-42,m,n)
 line(rock?boot:water||boy||bow?'#eed8b4':dark,rock?20:14,m,n,x,z)
 line(rogue||bow?boot:trim,rock?21:13,m*.32+x*.68,n*.32+z*.68,m*.21+x*.79,n*.21+z*.79)
 dot(rogue?dark:skin,x,z,rock?10:7)
 }
 arm(X,Y,false)
 poly(coat,-21,-51,11,-53,21,-5,28,12,-25,10,-17,-9)
 poly(dark,-20,-45,-7,-23,20,-9,26,13,-27,11,-17,-7)
 if(boy||bow||rogue){line('#724735',7,13,-47,-19,-6);poly(boot,-20,-9,-39,-5,-42,14,-22,17);line('#bb8152',4,-38,2,-23,3)}
 line(boot,8,-18,-7,19,-7);dot('#dfb56d',12,-7,4)
 if(rock)poly(trim,-21,-7,10,-8,5,31,-7,24,-18,31)
 line(skin,15,0,-48,1,-61)
 g.save();g.translate(0,-54);g.rotate(-a*.74)
 const [ix,iy,w,h,ax]=head,r=water?.42:1
 if(scholar){
  dot('#edc8a6',3,-23,22)
  poly('#2b2330',-20,-5,-31,-16,-24,-20,-33,-29,-23,-30,-27,-40,-11,-46,-15,-52,11,-47,26,-39,30,-27,18,-32,6,-17,5,-30,-7,-8,-10,-20)
  poly('#574042',-25,-33,-11,-44,10,-42,-4,-39,-14,-32)
  line('#2e1c29',4,17,-23,17,-17)
  line(trim,2,-21,-21,6,-23);dot(trim,16,-20,8);dot('#634843',16,-20,6);line('#fff5cc',2,17,-24,19,-22)
  poly(trim,-20,-25,-14,-20,-20,-15,-26,-20)
 }else if(id==='tengxi'){
 dot('#402b27',-20,-40,15);dot('#efc49e',3,-22,23);line('#291e20',4,18,-24,18,-17)
 poly('#412b21',-21,-7,-32,-21,-24,-39,-9,-51,14,-47,29,-31,11,-37,2,-20,1,-31,-9,-10,-10,-21)
 poly('#89553a',-20,-35,-7,-46,10,-44,-4,-41)
 poly('#96dc75',-19,-38,-37,-62,-21,-54,-17,-42,-12,-63,-6,-55)
 }else g.drawImage(img,ix,iy,w,h,-ax*r,2-h*r,w*r,h*r)
 g.restore()
 poly(rock?'#d5aa77':coat,-19,-56,9,-52,22,-37,0,-42,-33,-29)
 g.save();g.translate(X,Y);g.rotate(P?P[5]*Math.PI/180-a:((rock?angle-27*(1-lift)-32*load-36*sink:angle+load*16)-drive*(bow?6:water?12:23)+drag*(water?-22:rock?7:boy?-18:13)+sink*9)*Math.PI/180-a*.62)
 if(action?.ws!=null&&action.ws!==1)g.scale(action.ws,1) // 横着扫的时候，武器朝着看的人，看着短一截
 if(scholar){
  line('#352436',7,-16,0,35,0);line(trim,4,23,0,30,0)
  poly(trim,30,0,43,-10,56,0,43,10);poly(dark,36,0,43,-6,50,0,43,6);dot('#fff9ce',43,0,3)
 }else if(bow){g.strokeStyle='#b97d43';g.lineWidth=6;g.beginPath();g.moveTo(-14,-57);g.quadraticCurveTo(22,0,-14,57);g.stroke();const n=-14-48*(action?.pull||0);line('#d9be91',1.2,-14,-57,n,0);line('#d9be91',1.2,n,0,-14,57);if(action?.pull>.1)line('#fff0c6',3,n,0,n+93,0)}
 else if(id==='tengxi'){line(boot,7,-28,0,39,0);line(trim,4,18,-3,33,3);poly(trim,32,0,48,-13,67,-8,52,3);line(dark,2,34,0,59,-7)}
 else if(water){line(boot,7,-48,0,30,0);g.beginPath();g.arc(41,0,11,.7,5.58);g.strokeStyle=trim;g.lineWidth=7;g.stroke()}
 else {const W=rock?12:wind?2:6,L=rogue?40:rock?85:98
 line(boot,6,-18,0,15,0);poly(rock?'#9e8275':'#bec1d5',13,-W,L-11,-W,L,0,L-14,W,13,W);poly('#f2e6cc',13,-W,L-11,-W,L,0,13,0);line(rock?'#c69f79':'#dcaa51',5,13,-W-6,13,W+6);if(boy)dot('#4994ba',13,0,4)}
 g.restore()
 if(rogue&&action?.off!=null){ // 闲材出招时左手也抽出一把匕首
  g.save();g.translate(P[6],P[7]);g.rotate(action.off-a);if(action.ows!=null)g.scale(action.ows,1)
  line(boot,6,-14,0,8,0);poly('#bec1d5',8,-6,29,-6,38,0,26,6,8,6);poly('#f2e6cc',8,-6,29,-6,38,0,8,0);line('#dcaa51',4,8,-11,8,11);g.restore()
 }
 if(P&&boy)arm(X-15*Math.cos(P[5]*Math.PI/180-a),Y-15*Math.sin(P[5]*Math.PI/180-a),true)
 else if(scholar){
  const grab=s.st==='attack'&&s.M?.grab
  const bx=grab?-17:P?P[6]:-4,by=grab?-20:P?P[7]:-24
  g.save();g.translate(bx,by);g.rotate(-.27)
  poly(trim,-14,-24,14,-24,14,10,-14,10);poly('#553039',-12,-22,12,-22,12,8,-12,8)
  line('#fff1c9',3,-10,-22,10,-22);poly(trim,0,-18,7,-9,0,0,-7,-9)
  if(s.copyT>0||s.stealT>0)dot('#fffbd1',0,-9,4+Math.sin(s.anim*9))
  g.restore()
  arm(P?P[6]:bx,P?P[7]:by,true)
 }else if(P)arm(P[6],P[7],true)
 else if(boy)arm(X-10,Y+9,true)
 else if(bow)arm(14+9*lift,-31-11*lift,true)
 else arm(-20+drive*(rock?25:rogue?-10:38)-(rogue?45:wind?38:rock?10:24)*lift,-2-drive*(rogue?18:rock?33:42)-((rogue?31:wind?23:water?18:12)*lift)+sink*5,true)
 if(rock){poly('#907056',-7,-51,-27,-55,-44,-33,-15,-28,1,-40);poly('#db9b4c',-8,-48,-28,-51,-39,-36,-17,-34);line('#906144',4,-25,-44,-17,-39)}
 if(water||bow||rogue)dot('#c89750',5,-45,4)
 g.restore();return true
}
