// 小游戏《彩窗工坊》：画铅条、选玻璃上色，看阳光透过彩窗照到地上。没有分数，做好的窗存在这台设备（localStorage msj_glass_*）。
import { h, toast } from "./util.js?v=1798759693";
import { LOOKS, lookOwned, buyLook, glassTypeOf, myRim, refreshLooks, equipLook } from "./looks.js?v=1798759693";
import { touch, newId, onSynced } from "./sync.js?v=1798759693";
import { gemSay } from "./characters.js?v=1798759693";

export const meta = { id: "glass", name: "彩窗工坊", desc: "画出铅条，挑选玻璃，看阳光透过你的彩窗洒在地上。", icon: "❖" };

const HTML = `<div class="sg-stage"><canvas id="sg-gl"></canvas><canvas id="sg-over" aria-label="彩窗。在玻璃上画，或者拖动地板移动太阳。"></canvas><p id="sg-hint" role="status"></p></div>
<div class="sg-panel">
<div class="sg-bar"><div id="sg-tools" role="group" aria-label="工具"></div><button id="sg-undo" aria-label="撤销" title="撤销（Ctrl Z）"><svg viewBox="0 0 24 24"><path d="M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/></svg></button><button id="sg-redo" aria-label="重做" title="重做（Ctrl Shift Z）"><svg viewBox="0 0 24 24"><path d="m16 5 4 4-4 4M20 9H10a6 6 0 0 0 0 12h3"/></svg></button></div>
<section><div id="sg-sw"></div><p id="sg-name"></p><div class="sg-row" id="sg-types" role="group" aria-label="玻璃纹理"></div>
<div class="sg-row" id="sg-rims" role="group" aria-label="金属镶边"></div>
<div class="sg-row"><button id="sg-recolour">换一套颜色</button><button id="sg-fillall">透明的全上色</button></div></section>
<section><h3>光</h3><label class="sg-slide"><span>时间 <output id="sg-timeo"></output></span><input type="range" id="sg-time" min="0" max="1" step="0.005"></label>
<label class="sg-slide"><span>空气里的灰尘 <output id="sg-hazeo"></output></span><input type="range" id="sg-haze" min="0" max="1" step="0.01"></label>
<div class="sg-row"><button id="sg-play" aria-pressed="false">看一天的光</button><button id="sg-save">存成图片</button></div></section>
<section><h3>铅条</h3><div class="sg-two"><label>对称<select id="sg-sym"><option value="1">关</option><option value="2">左右对称</option><option value="4">绕 4 份</option><option value="6">绕 6 份</option><option value="8">绕 8 份</option><option value="12">绕 12 份</option></select></label>
<label>窗形<select id="sg-shape"><option value="arch">尖拱窗</option><option value="rose">圆窗</option><option value="panel">横窗</option></select></label></div>
<label class="sg-slide"><span>新铅条粗细 <output id="sg-leado"></output></span><input type="range" id="sg-lead" min="5" max="22" step="1"></label></section>
<section><h3>图样</h3><div class="sg-shelf" id="sg-pats"></div></section>
<section><h3>我的彩窗</h3><div class="sg-shelf" id="sg-mine"></div><p class="muted" id="sg-none">把做好的窗收在这里，以后还能打开。登录了会跟着账号走，没登录只存在这台设备。</p><div class="sg-row"><button id="sg-keep">收藏这扇窗</button></div></section>
</div>`;

export function create(root, { api } = {}) {
const box=h("div",{class:"sg"});box.innerHTML=HTML;root.append(box);
const $=i=>box.querySelector("#sg-"+i);
const TAU=Math.PI*2;
const SH={arch:[768,1024,384,430],rose:[896,896,448,448],panel:[1024,768,512,384]};
const CLEAR='#e9f1ee';
const GLASS=[['宝石红','#b80f2b'],['石榴红','#6f0f2c'],['玫瑰粉','#e0668f'],['珊瑚','#ee6a48'],['橘色','#f0861c'],['金色','#f6b526'],['麦黄','#f7dd80'],['嫩绿','#9cc63c'],['翠绿','#12834a'],['深林绿','#0e5138'],['水青','#39b9b0'],['天蓝','#7cc4ea'],['钴蓝','#1c49c4'],['夜蓝','#182a78'],['紫罗兰','#6330a6'],['浅紫','#b592dc'],['棕褐','#8d4a22'],['奶白','#f8ecd9'],['透明',CLEAR],['烟灰','#6d7482']];
/* 纹理编号乘 20 存进贴图的一个字节（upload 里写、ROOM 里读），最多到 12 号。以前乘 40，7、8 号超过 255 绕回去，冰裂纹、虹彩棱镜画出来跟气泡、锤纹一样 */
const TYPES=['光面','气泡','锤纹','云絮','水波','珠光琉璃','星砂碎晶','冰裂纹','虹彩棱镜'];
const RIMS=LOOKS.rim;
const TOOLS=[['draw','手绘','M4 19c3-9 6 3 9-5s4-8 7-9','画铅条，线头会自动接到旁边的铅条上。'],['line','直线','M5 19 19 5','拖出一条直的铅条。'],['circle','圆','M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 12h.01','从圆心往外拖。'],['glass','上色','M12 3 20 9l-3 11H7L4 9zM4 9l8 4 8-4M12 13v7','点一块玻璃，或者一路划过去上色。'],['pick','取色','m14 6 4 4M4 20l1-4 9-9 3 3-9 9zM15 5l2-2 4 4-2 2','点一块玻璃，取它的颜色和纹理。'],['cut','拆除','M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13','点一条铅条，把它拆掉。']];

/* ---------- 图样：一层层形状叠起来，上面的挡住下面的铅条 ---------- */
const run=(f,n=60)=>Array.from({length:n+1},(_,i)=>f(i/n));
const ln=(a,b,c,d)=>run(t=>[a+(c-a)*t,b+(d-b)*t],Math.max(2,Math.hypot(c-a,d-b)/3|0));
const ring=(x,y,r)=>run(t=>[x+r*Math.cos(t*TAU),y+r*Math.sin(t*TAU)],r>25?180:72);
const thin=(p,e=.6)=>{const go=(a,b)=>{let m=e,k=0;const x=p[a],y=p[a+1],c=p[b]-x,d=p[b+1]-y,l=Math.hypot(c,d);for(let i=a+2;i<b;i+=2){const v=l<1?Math.hypot(p[i]-x,p[i+1]-y):Math.abs((p[i]-x)*d-(p[i+1]-y)*c)/l;if(v>m)m=v,k=i}return k?[...go(a,k),...go(k,b)]:[p[a],p[a+1]]};return[...go(0,p.length-2),p[p.length-2],p[p.length-1]].map(v=>Math.round(v*10)/10)};
const disc=(x,y,r,col)=>({in:(a,b)=>Math.hypot(a-x,b-y)<r,lines:[ring(x,y,r)],col});
const leaf=(x,y,deg,len,hw,col,vein)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),h=u=>hw*Math.sin(Math.PI*u**.8),at=(u,v)=>[x+c*u*len-s*v,y+s*u*len+c*v];
 return{in:(p,q)=>{const u=((p-x)*c+(q-y)*s)/len;return u>0&&u<1&&Math.abs((q-y)*c-(p-x)*s)<h(u)},lines:[run(t=>at(t,h(t)),110),run(t=>at(t,-h(t)),110),...(vein?[run(t=>at(t,0),110)]:[])],col}};
const compose=(shape,layers,lead=9)=>{const s=[];layers.forEach((L,i)=>L.lines.forEach(l=>{let cur=[],pv=null;const end=()=>{if(cur.length>3)s.push({w:L.w||lead,p:thin(cur)});cur=[]};
 for(const[x,y]of l){if((L.clip&&!L.clip(x,y))||layers.slice(i+1).some(M=>M.in(x,y))){if(cur.length)cur.push(x,y);end()}else{if(!cur.length&&pv)cur.push(...pv);cur.push(x,y)}pv=[x,y]}end()}));
 return{shape,s,col:(x,y)=>{for(let i=layers.length;i--;)if(layers[i].in(x,y))return layers[i].col(x,y)}}};
const PRE={
Sunrise(){const X=384,Y=430,h1=x=>610-42*Math.sin(x/768*TAU+.5),h2=x=>705+38*Math.sin(x/768*TAU+.2),h3=x=>815-34*Math.sin(x/768*TAU*1.1),mid=y=>384+70*Math.sin((y-610)/414*4.4),wide=y=>24+(y-600)/424*150;
 const under=(h,f)=>({in:(x,y)=>y>h(x),lines:[run(t=>[t*768,h(t*768)],260)],col:f});
 const river=(x,y)=>y>h1(x)&&Math.abs(x-mid(y))<wide(y),cy=(x,b,t,w)=>leaf(x,b,-90,b-t,w,(p,q)=>p<x?['#12834a',2]:['#0e5138',2],1);
 const rays=[];for(let i=0;i<16;i++){const a=(i+.5)/16*TAU;rays.push(ln(X+92*Math.cos(a),Y+92*Math.sin(a),X+720*Math.cos(a),Y+720*Math.sin(a)))}
 return compose('arch',[{in:()=>1,lines:[...rays,ring(X,Y,205),ring(X,Y,335)],col:(x,y)=>{const r=Math.hypot(x-X,y-Y),k=Math.floor(((Math.atan2(y-Y,x-X)/TAU+1)*16+.5))%2;return r<205?[k?'#f6b526':'#f7dd80',0]:r<335?[k?'#ee6a48':'#e0668f',3]:[k?'#6330a6':'#1c49c4',4]}},
 disc(X,Y,92,()=>['#f0861c',1]),under(h1,()=>['#39b9b0',4]),under(h2,(x)=>[x<384?'#9cc63c':'#12834a',2]),under(h3,x=>[x<384?'#12834a':'#9cc63c',2]),
 {in:river,lines:[run(t=>{const y=600+t*424;return[mid(y)-wide(y),y]}),run(t=>{const y=600+t*424;return[mid(y)+wide(y),y]}),...[690,770,850,935].map((y,i)=>run(t=>{const x=mid(y)+(t*2-1)*wide(y)*1.05;return[x,y+12*Math.sin(t*6+i)]},90))],clip:(x,y)=>y>h1(x)-2,col:(x,y)=>[['#7cc4ea','#1c49c4','#39b9b0','#1c49c4','#182a78'][[690,770,850,935].filter(v=>v<y).length],4]},
 cy(610,900,455,47),cy(690,960,575,40),cy(118,950,590,44)])},
Rose(){const c=448,at=(r,a)=>[c+r*Math.cos(a),c+r*Math.sin(a)],A=i=>i/12*TAU-Math.PI/2,L=[{in:()=>1,lines:[ring(c,c,185),ring(c,c,312),...run(i=>i*12,12).flatMap(i=>[ln(...at(72,A(i+.5)),...at(185,A(i+.5))),ln(...at(312,A(i+.5)),...at(448,A(i+.5)))])],
 col:(x,y)=>{const r=Math.hypot(x-c,y-c),k=Math.round((Math.atan2(y-c,x-c)-A(0))/TAU*12+24)%2;return r<185?[k?'#b80f2b':'#1c49c4',2]:r<312?['#182a78',4]:[k?'#6330a6':'#1c49c4',3]}}];
 for(let i=0;i<12;i++){const[x,y]=at(186,A(i));L.push(leaf(x,y,i*30-90,125,33,()=>[i%2?'#f6b526':'#b80f2b',1]));L.push(disc(...at(374,A(i)),38,()=>[i%2?'#e0668f':'#39b9b0',0]))}
 L.push(disc(c,c,72,()=>['#f6b526',1]));for(let i=0;i<6;i++)L.push(leaf(c,c,i*60-90,68,17,()=>['#b80f2b',0]));return compose('rose',L,8)},
Tulips(){const g=[];for(let i=-4;i<9;i++){g.push(ln(i*146,0,i*146+768*.62,768),ln(i*146+476,0,i*146,768))}
 const L=[{in:()=>1,lines:g,col:(x,y)=>[y<250?'#7cc4ea':y<500?((x+y|0)%3?CLEAR:'#7cc4ea'):'#b592dc',y<500?0:3]}];
 const F=[[215,330,'#b80f2b','#ee6a48','#e0668f'],[512,270,'#f0861c','#f6b526','#f7dd80'],[810,350,'#6330a6','#b592dc','#e0668f']];
 F.forEach(([x,y],i)=>{L.push({in:()=>0,w:15,lines:[run(t=>[x+18*Math.sin(t*3),y+95+t*(700-y)],50)],col:()=>0});
 L.push(leaf(x+8,775,-116,390,46,()=>['#12834a',4],1),leaf(x+12,775,-66,330,42,()=>['#9cc63c',4],1))});
 F.forEach(([x,y,a,b,c])=>L.push(leaf(x,y+110,-114,245,56,()=>[b,3]),leaf(x,y+110,-66,245,56,()=>[b,3]),leaf(x,y+112,-90,250,62,(p)=>[p<x?a:c,3],1)));
 return compose('panel',L,8)},
Prairie(){const L=[{in:()=>1,lines:[...[110,190,834,914,430,594].map(x=>ln(x,0,x,768)),...[90,150,618,678].map(y=>ln(0,y,1024,y)),...[270,384,498].flatMap(y=>[ln(0,y,190,y),ln(834,y,1024,y)])],col:(x,y)=>{const e=x<110||x>914,m=x>430&&x<594;if(y<90||y>678)return[e?'#b80f2b':m?'#f6b526':CLEAR,e?2:0];if(y<150||y>618)return[m?'#12834a':'#f7dd80',0];return x<190||x>834?[(Math.floor((y-156)/114)+(e?1:0))%2?'#f6b526':'#9cc63c',2]:[CLEAR,1]}}];
 const dia=(x,y,w,h,c,t)=>({in:(p,q)=>Math.abs(p-x)/w+Math.abs(q-y)/h<1,lines:[ln(x,y-h,x+w,y),ln(x+w,y,x,y+h),ln(x,y+h,x-w,y),ln(x-w,y,x,y-h)],col:()=>[c,t]});
 L.push(dia(512,384,300,218,'#f7dd80',3),dia(512,384,205,150,'#12834a',2),dia(512,384,112,82,'#b80f2b',2),disc(300,250,44,()=>['#ee6a48',1]),disc(724,250,44,()=>['#ee6a48',1]),disc(300,518,44,()=>['#1c49c4',1]),disc(724,518,44,()=>['#1c49c4',1]));return compose('panel',L,9)},
Blank(){return{shape:S?S.shape:'arch',s:[],col:()=>[CLEAR,0]}}};

/* ---------- 铅条围出来的每一块玻璃（连通块） ---------- */
const mc=document.createElement('canvas'),mx=mc.getContext('2d',{willReadFrequently:true});
const outline=(c,sh)=>{const[W,H]=SH[sh];c.beginPath();if(sh=='rose')c.arc(W/2,H/2,W/2,0,TAU);else if(sh=='panel')c.rect(0,0,W,H);else{const y=W*.866;c.moveTo(0,H);c.lineTo(0,y);c.arc(W,y,W,Math.PI,Math.PI*4/3);c.arc(0,y,W,-Math.PI/3,0);c.lineTo(W,H);c.closePath()}};
const trace=(c,p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])};
function build(shape,strokes){
 const[W,H]=SH[shape],N=W*H;mc.width=W;mc.height=H;mx.fillStyle='#000';mx.fillRect(0,0,W,H);mx.fillStyle='#fff';outline(mx,shape);mx.fill();
 mx.strokeStyle='#000';mx.lineCap=mx.lineJoin='round';mx.lineWidth=26;mx.stroke();for(const s of strokes){mx.lineWidth=s.w;trace(mx,s.p);mx.stroke()}
 const im=mx.getImageData(0,0,W,H).data,cov=new Uint8Array(N),lab=new Uint16Array(N),st=new Int32Array(N),P=[null];
 for(let i=0;i<N;i++)cov[i]=im[i*4];
 for(let i=0;i<N;i++)if(cov[i]>127&&!lab[i]){const id=P.length;let n=0,m=1;st[0]=i;lab[i]=id;
  while(n<m){const j=st[n++];for(const k of[j-1,j+1,j-W,j+W])if(k>=0&&k<N&&cov[k]>127&&!lab[k]){lab[k]=id;st[m++]=k}}
  if(m<60||id>60000)for(let q=0;q<m;q++){lab[st[q]]=0;cov[st[q]]=0}else P.push({n:m,x:0,y:0,d:0,c:CLEAR,t:0})}
 const dl=new Float32Array(N),dg=new Float32Array(N),near=lab.slice(),R=1.414;
 for(let i=0;i<N;i++){dl[i]=lab[i]?1e4:0;dg[i]=lab[i]?0:1e4}
 const step=(i,k,w)=>{if(dl[k]+w<dl[i])dl[i]=dl[k]+w;if(dg[k]+w<dg[i]){dg[i]=dg[k]+w;near[i]=near[k]}};
 for(let y=1;y<H;y++)for(let x=1,i=y*W+1;x<W-1;x++,i++){step(i,i-1,1);step(i,i-W,1);step(i,i-W-1,R);step(i,i-W+1,R)}
 for(let y=H-2;y>=0;y--)for(let x=W-2,i=y*W+x;x>0;x--,i--){step(i,i+1,1);step(i,i+W,1);step(i,i+W+1,R);step(i,i+W-1,R)}
 for(let i=0;i<N;i++){const p=P[lab[i]];if(p&&dl[i]>p.d){p.d=dl[i];p.x=i%W;p.y=i/W|0}}
 return{shape,W,H,cov,lab,near,dl,dg,P}}
const seedIn=(B,seeds)=>{for(const[x,y,c,t]of seeds){const p=B.P[B.lab[(y|0)*B.W+(x|0)]];if(p){p.c=c;p.t=t}}};
const seedsOf=B=>B.P.slice(1).map(p=>[p.x,p.y,p.c,p.t]);
const inherit=(B,O)=>{const v=B.P.map(()=>new Map());for(let i=0;i<B.lab.length;i+=3){const a=B.lab[i],b=O.lab[i];if(a&&b)v[a].set(b,(v[a].get(b)||0)+1)}
 B.P.forEach((p,i)=>{if(!p)return;let m=0,k=0;for(const[b,n]of v[i])if(n>m)m=n,k=b;if(k){p.c=O.P[k].c;p.t=O.P[k].t}})};
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const picture=(B,h)=>{const c=document.createElement('canvas');c.width=B.W;c.height=B.H;const x=c.getContext('2d'),d=x.createImageData(B.W,B.H),C=B.P.map(p=>p?rgb(p.c):[0,0,0]);
 for(let i=0;i<B.lab.length;i++){const q=C[B.near[i]],a=B.cov[i]/255,o=B.lab[i]||B.dg[i]<20;d.data[i*4]=q[0]*a+34*(1-a);d.data[i*4+1]=q[1]*a+28*(1-a);d.data[i*4+2]=q[2]*a+30*(1-a);d.data[i*4+3]=o?255:0}
 x.putImageData(d,0,0);if(!h)return c;const s=document.createElement('canvas');s.height=h;s.width=h*B.W/B.H;const y=s.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,0,0,s.width,h);return s};
const fromPreset=n=>{const p=PRE[n](),B=build(p.shape,p.s);for(const q of B.P)if(q){const r=p.col(q.x,q.y);if(r){q.c=r[0];q.t=r[1]}}return{shape:p.shape,s:p.s,seeds:seedsOf(B)}};

const PNAME={Sunrise:'日出',Rose:'玫瑰窗',Tulips:'郁金香',Prairie:'几何',Blank:'空白'};

/* ---------- 当前这扇窗、撤销、存档 ---------- */
let S=null,B=null,past=[],next=[],V={};
const U={tool:'glass',c:'#b80f2b',t:0,sym:1,lead:9,time:.36,haze:.45,rim:'lead'};
const get=k=>{try{return JSON.parse(localStorage.getItem('msj_glass_'+k))}catch{return null}},put=(k,v)=>{try{localStorage.setItem('msj_glass_'+k,JSON.stringify(v));return 1}catch{return 0}};
const ok=d=>d&&SH[d.shape]&&Array.isArray(d.s)&&Array.isArray(d.seeds)&&d.s.every(s=>Array.isArray(s.p)&&s.p.length>3)&&d.seeds.every(s=>/^#[0-9a-f]{6}$/i.test(s[2]));
let saveT;const flush=()=>{clearTimeout(saveT);if(S){put('now',S);put('ui',U)}},later=()=>{clearTimeout(saveT);saveT=setTimeout(flush,400)};
const show=d=>{S=d;if(!S.rim)S.rim=U.rim||'lead';U.rim=S.rim;B=build(d.shape,d.s);seedIn(B,d.seeds);upload(1);layout();sync();later()};
const mark=()=>{past.push(S);if(past.length>80)past.shift();next=[]};
const setLines=s=>{const O=B,shape=S.shape,rim=S.rim||U.rim;mark();B=build(shape,s);inherit(B,O);S={shape,s,seeds:seedsOf(B),rim};upload(1);sync();later()};
const painted=()=>{S={...S,seeds:seedsOf(B)};upload(0);sync();later()};
const undo=()=>{if(past.length){next.push(S);show(past.pop())}},redo=()=>{if(next.length){past.push(S);show(next.pop())}};
const load=d=>{if(S)mark();show(d)};

/* ---------- 房间和光（WebGL2） ---------- */
const VS=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const COM=`#version 300 es
precision highp float;precision highp int;
uniform sampler2D T,G,R;uniform vec2 res,L,win;uniform vec4 view;uniform vec3 eye,sun;uniform float B,day,haze;uniform int shape;uniform int rim;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08;}
vec2 uvOf(vec2 w){return vec2(w.x/win.x+.5,1.-(w.y-B)/win.y);}
vec3 thru(vec2 w,float lod){vec2 u=uvOf(w),e=max(abs(u-.5)-.5,0.);float s=exp2(lod)/900.+.0005;vec4 t=textureLod(T,clamp(u,0.,1.),lod);return t.rgb*t.a*smoothstep(s,0.,length(e));}
vec2 wallAt(vec2 f){return vec2(f.x-view.x,view.y-f.y)/view.z;}
`;
const SHAFT=COM+`void main(){vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 w=wallAt(f);float z0=0.;if(w.y<0.)z0=eye.z*(1.-eye.y/(eye.y-w.y));
vec3 a=vec3(0);float z1=1.15,dz=max(z1-z0,0.)/40.,j=h1(gl_FragCoord.xy);for(int i=0;i<40;i++){float z=z0+(float(i)+j)*dz,s=1.-z/eye.z;vec2 p=eye.xy+s*(w-eye.xy);if(w.y<0.)p=eye.xy+(1.-z/eye.z)*(w-eye.xy);
a+=thru(vec2(p.x-L.x*z,p.y+L.y*z),2.6+z*1.2)*dz*(1.-.45*z);}o=vec4(sqrt(a*.8),1);}`;
const ROOM=COM+`
float sd(vec2 w){float y=w.y-B,x=abs(w.x),h=win.x*.5;if(shape==1)return length(vec2(x,y-win.y*.5))-h;if(shape==2){vec2 q=vec2(x-h,abs(y-win.y*.5)-win.y*.5);return length(max(q,0.))+min(max(q.x,q.y),0.);}
 float s=win.y-win.x*.866;if(y>s)return length(vec2(x+h,y-s))-win.x;vec2 q=vec2(x-h,-y);return length(max(q,0.))+min(max(q.x,q.y),0.);}
float ht(vec2 p,int t,float r){float a=r*6.28;p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
 if(t==1){float s=0.;for(int k=0;k<2;k++){vec2 q=p*(26.+19.*float(k)),i=floor(q);float n=h1(i+float(k)*9.);vec2 c=.3+.4*vec2(n,h1(i+5.));s+=n>.45?smoothstep(.2,.05,length((fract(q)-c)*vec2(1.,.75))):0.;}return s*.9+ns(p*5.)*.6;}
 if(t==2){vec2 q=p*30.,i=floor(q);float m=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 c=g+vec2(h1(i+g),h1(i+g+31.));m=min(m,length(c-fract(q)));}return m*1.9;}
 if(t==3)return fb(p*vec2(5.,2.)+fb(p*4.)*2.5)*1.3;
 if(t==4)return .5+.55*sin(p.y*62.+ns(p*7.)*7.);
 if(t==5)return .42+.38*fb(p*3.2)+.22*ns(p*11.);
 if(t==6){float s=0.;for(int k=0;k<3;k++){vec2 q=p*(18.+11.*float(k)),i=floor(q);s+=h1(i+float(k)*7.)>.82?smoothstep(.18,.02,length(fract(q)-.5)):0.;}return s*.85+ns(p*8.)*.25;}
 if(t==7){vec2 q=p*13.+vec2(ns(p*7.),ns(p*7.+9.))*.7,i=floor(q),f=fract(q),b=vec2(0);float m=9.,s=9.,n=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),k=i+g,c=g+vec2(h1(k+11.),h1(k+53.));float d=length(c-f);if(d<m){s=m;m=d;b=c-f;n=h1(k+7.);}else s=min(s,d);}return smoothstep(.0,.1,s-m)+dot(b,vec2(cos(n*40.),sin(n*40.)))*.28;}
 if(t==8)return .5+.5*sin((p.x+p.y)*28.+fb(p*4.)*6.);
 return fb(p*vec2(9.,2.5));}
void main(){vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),w=wallAt(f);float px=1./view.z,H=sin(day*3.1416);vec3 amb=mix(vec3(.075,.052,.082),vec3(.17,.155,.158),H),c;
 vec3 mean=textureLod(T,vec2(.5),9.).rgb*sun;
 if(w.y>=0.){float d=sd(w);
  if(d<0.){vec2 u=uvOf(w);float ld=max(0.,log2(1024./view.z)-.2);vec4 t=textureLod(T,u,ld);ivec2 sz=textureSize(G,0);vec4 g=texelFetch(G,clamp(ivec2(u*vec2(sz)),ivec2(0),sz-1),0);
   int ty=int(g.r*255./20.+.5);float r=g.g,e=.0035,a=ht(w,ty,r),dx=ht(w+vec2(e,0),ty,r)-a,dy=ht(w+vec2(0,e),ty,r)-a;vec2 n=vec2(dx,dy);
   vec2 q=w+n*.13;vec2 spot=vec2(-L.x*.24,B+win.y*(.3+.42*H));float glow=exp(-dot(q-spot,q-spot)*5.5);
   vec3 sky=mix(vec3(.5,.55,.66),vec3(.92,.95,1.),H)*(.62+.3*(q.y-B)/win.y+.22*fb(q*3.+4.))+sun*glow*1.15;
   vec3 gl=pow(t.rgb,vec3(1.+.35*(a-.5)))*(.86+.28*r);if(ty==3)gl=mix(gl,vec3(.85,.82,.76),smoothstep(.62,1.05,a)*.55);
   if(ty==5){gl=mix(gl,gl*1.22+vec3(.16,.14,.20),smoothstep(.2,.85,a)*.7);gl+=vec3(.08,.07,.1)*a;}
   if(ty==6)gl+=vec3(.18,.16,.12)*smoothstep(.55,1.,a);
   if(ty==7)gl=gl*(.88+.2*a)+vec3(.30,.34,.38)*(1.-smoothstep(.1,.7,a));
   if(ty==8){float hue=fract(a*.7+w.x*.15+w.y*.1);gl+=.16*vec3(abs(hue*6.-3.)-1.,2.-abs(hue*6.-2.),2.-abs(hue*6.-4.));}
   float bd=textureLod(G,u,0.).b*255.-128.;gl*=mix(.5,1.,smoothstep(0.,60.,bd));
   vec3 lit=gl*sky*(1.2+dot(n,vec2(-.6,.8))*.9);
   vec2 k=1.6/vec2(sz);vec2 gr=vec2(textureLod(G,u+vec2(k.x,0),0.).b-textureLod(G,u-vec2(k.x,0),0.).b,textureLod(G,u-vec2(0,k.y),0.).b-textureLod(G,u+vec2(0,k.y),0.).b);
   vec3 rimc=rim==1?vec3(.62,.46,.16):rim==2?vec3(.62,.66,.74):rim==3?vec3(.48,.28,.18):vec3(.034,.033,.038);
   vec3 lead=rimc*(.7+.6*ns(w*60.))+vec3(.2,.2,.23)*max(0.,dot(gr,vec2(-.55,.8)))*3.*amb.g*4.+textureLod(T,u,4.).rgb*.035;
   if(rim>0)lead+=rimc*.18;
   c=mix(lead,lit,t.a);
  }else{vec2 e=vec2(.002,0);vec2 n=normalize(vec2(sd(w+e)-d,sd(w+e.yx)-d)+1e-5);
   float row=floor(w.y/.17),off=mod(row,2.)*.19+h1(vec2(row,3.))*.08;vec2 b=vec2((w.x+off)/.38,w.y/.17),id=floor(b),q=fract(b);vec2 m=min(q,1.-q)*vec2(.38,.17);
   float jt=smoothstep(.0015,.006,min(m.x,m.y)+(ns(w*70.)-.5)*.003);
   vec3 st=vec3(.60,.53,.47)*(.8+.28*h1(id))*(.76+.42*fb(w*vec2(16,21)))*(.93+.14*ns(w*150.));st*=mix(.5,1.,jt);
   vec3 near=textureLod(T,clamp(uvOf(w-n*(d+.07)),0.,1.),6.).rgb*sun;
   c=st*amb*(1.-.28*smoothstep(.3,1.6,length(w-vec2(0,.6))));
   c+=st*near*exp(-d*7.)*.34+st*mean*exp(-w.y*2.6)*.55*exp(-w.x*w.x*.7);
   float s1=.045,s2=.085;vec3 pl=vec3(.66,.59,.52)*(.8+.3*fb(w*19.));float side=dot(n,vec2(-.3,-.8));
   if(d<s1){float k=d/s1;c=pl*(amb*(.45+.35*k+.3*side)+near*(1.05-.7*k));if(rim>0)c=mix(c,(rim==1?vec3(.72,.54,.2):rim==2?vec3(.7,.74,.82):vec3(.55,.32,.2))*(amb*.8+near*.7), .72);}
   else if(d<s2){float k=(d-s1)/(s2-s1),nn=cos(k*3.1416);c=pl*(amb*(1.05-nn*side*.55)+near*max(nn,0.)*.33);c*=smoothstep(0.,.12,k)*.5+.5;}
   else c*=1.-.45*exp(-(d-s2)*50.);
   c*=smoothstep(-.01,.05,w.y)*.35+.65;}
 }else{float s=eye.y/(eye.y-w.y);vec2 p=vec2(eye.x+s*(w.x-eye.x),eye.z*(1.-s));
  vec2 t=mat2(.7071,.7071,-.7071,.7071)*p/.17;vec2 id=floor(t),q=fract(t),fw=fwidth(t)+.004;vec2 m=min(q,1.-q);float gr=smoothstep(.008,.016+max(fw.x,fw.y),min(m.x,m.y));
  float ck=mod(id.x+id.y,2.);vec3 tl=mix(vec3(.70,.63,.56),vec3(.40,.31,.30),ck)*(.84+.24*h1(id+3.))*(.8+.36*fb(p*vec2(17.)+id*3.));tl*=mix(.42,1.,gr);
  float lod=1.1+p.y*2.1,bl=exp2(lod)/1024.;vec2 a=vec2(p.x-L.x*p.y,p.y*L.y);vec3 li=thru(a,lod)*.36;li+=(thru(a+vec2(bl,0),lod)+thru(a-vec2(bl,0),lod)+thru(a+vec2(0,bl),lod)+thru(a-vec2(0,bl),lod))*.16;
  c=tl*(amb*(.5+.5*smoothstep(0.,.3,p.y))*.8+li*sun*2.5+mean*.1);
  vec2 rw=vec2(w.x+(ns(p*38.)-.5)*.012,-w.y*1.04);vec3 rf=thru(rw,3.2+p.y)*(sun*.4+.35);c+=rf*(.10+.1*h1(id+9.))*gr;
  c*=1.-.25*smoothstep(.6,1.5,abs(w.x));}
 vec3 sh=texture(R,gl_FragCoord.xy/res).rgb;sh*=sh;bool inw=w.y>=0.&&sd(w)<0.;c+=sh*sun*haze*(inw?.30:1.05);
 c=1.-exp(-c*1.55);c=pow(c,vec3(1./2.2));o=vec4(c+(h1(gl_FragCoord.xy)-.5)/200.,1);}`;
const cv=$('gl'),ov=$('over'),ox=ov.getContext('2d');let gl,pr,ps,tex={},fbo,u={},dirty=0;
function initGL(){gl=cv.getContext('webgl2',{antialias:false,alpha:false});if(!gl)return;
 const prog=fs=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){gl=null;return}
  const m={};for(const n of['T','G','R','res','L','win','view','eye','sun','B','day','haze','shape','rim'])m[n]=gl.getUniformLocation(p,n);u[fs]=m;return p};
 pr=prog(ROOM);if(!gl)return;ps=prog(SHAFT);if(!gl)return;for(const k of['T','G','R']){tex[k]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex[k]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,k=='T'?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)}
 fbo=gl.createFramebuffer();gl.bindVertexArray(gl.createVertexArray())}
let flat=null;
function upload(all){if(!gl){flat=picture(B);return draw()}
 const N=B.lab.length,a=new Uint8Array(N*4),g=new Uint8Array(N*4),C=B.P.map(p=>p?rgb(p.c):[0,0,0]),R=B.P.map((p,i)=>p?(p.x*13+p.y*29)%256:0);
 for(let i=0;i<N;i++){const k=B.near[i],q=C[k],j=i*4;a[j]=q[0];a[j+1]=q[1];a[j+2]=q[2];a[j+3]=B.cov[i];g[j]=k?B.P[k].t*20:0;g[j+1]=R[k];g[j+2]=Math.max(0,Math.min(255,128+(B.lab[i]?B.dl[i]:-B.dg[i])*8));g[j+3]=255}
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.bindTexture(gl.TEXTURE_2D,tex.T);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,B.W,B.H,0,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.generateMipmap(gl.TEXTURE_2D);
 gl.bindTexture(gl.TEXTURE_2D,tex.G);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,B.W,B.H,0,gl.RGBA,gl.UNSIGNED_BYTE,g);draw()}
function layout(){const r=cv.parentElement.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),cw=Math.max(1,r.width),ch=Math.max(1,r.height),[W,H]=SH[S.shape],b=.15,ww=W/1024,wh=H/1024;
 const q=Math.min(1,Math.sqrt(2.6e6/(cw*ch*dpr*dpr)));V={cw,ch,dpr,gd:dpr*q,ww,wh,b};V.s=Math.min(ch*.67/(wh+b),cw*.86/ww);const used=(wh+b)*V.s;V.y=used+ch*.045+Math.max(0,ch*.95-used-ch*.25)*.5;V.x=cw/2;V.top=V.y-used;V.k=V.s/1024;V.left=V.x-ww*V.s/2;
 const gw=Math.round(cw*V.gd),gh=Math.round(ch*V.gd);if(cv.width!=gw||cv.height!=gh){cv.width=gw;cv.height=gh}ov.width=Math.round(cw*dpr);ov.height=Math.round(ch*dpr);
 if(gl){V.rw=Math.ceil(gw/3);V.rh=Math.ceil(gh/3);gl.bindTexture(gl.TEXTURE_2D,tex.R);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,V.rw,V.rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)}draw();over()}
const draw=()=>{if(!dirty)dirty=requestAnimationFrame(render)};
function render(){cancelAnimationFrame(dirty);dirty=0;if(!gl)return over();if(!V.s||gl.isContextLost())return;const t=U.time,h=Math.sin(t*Math.PI),l=[(.5-t)*1.9,.95+1.15*h],w=Math.pow(h,.7),f=.42+.58*w,sun=[1.12*f,(.56+.44*w)*f,(.3+.6*w)*f];
 const pass=(p,fs,W,H,k)=>{const m=u[fs];gl.useProgram(p);gl.viewport(0,0,W,H);['T','G','R'].forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,p==ps&&n=='R'?null:tex[n]);gl.uniform1i(m[n],i)});gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(m.res,W,H);gl.uniform2f(m.L,...l);gl.uniform2f(m.win,V.ww,V.wh);gl.uniform4f(m.view,V.x*k,V.y*k,V.s*k,0);gl.uniform3f(m.eye,0,.95,2.6);gl.uniform3f(m.sun,...sun);gl.uniform1f(m.B,V.b);gl.uniform1f(m.day,t);gl.uniform1f(m.haze,U.haze*2.4);gl.uniform1i(m.shape,{arch:0,rose:1,panel:2}[S.shape]);gl.uniform1i(m.rim,{lead:0,gold:1,silver:2,copper:3}[U.rim]||0);gl.drawArrays(gl.TRIANGLES,0,3)};
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex.R,0);pass(ps,SHAFT,V.rw,V.rh,V.rw/V.cw);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);pass(pr,ROOM,cv.width,cv.height,cv.width/V.cw)}

/* ---------- 在窗上画 ---------- */
let live=null,hot=null,at=null;
const copies=(p)=>{const n=U.sym,[W,,cx,cy]=SH[S.shape];if(n==1)return[p];if(n==2)return[p,p.map((v,i)=>i%2?v:W-v)];return Array.from({length:n},(_,k)=>{const a=k/n*TAU,c=Math.cos(a),s=Math.sin(a),o=[];for(let i=0;i<p.length;i+=2){const x=p[i]-cx,y=p[i+1]-cy;o.push(cx+x*c-y*s,cy+x*s+y*c)}return o})};
const pieceAt=(x,y)=>{x|=0;y|=0;return x>=0&&y>=0&&x<B.W&&y<B.H?B.lab[y*B.W+x]||(B.dg[y*B.W+x]<9?B.near[y*B.W+x]:0):0};
const snap=(x,y,r=Math.max(34,Math.min(60,22/V.k)))=>{let m=r*r,q=null;for(let j=Math.max(0,y-r|0);j<Math.min(B.H,y+r);j++)for(let i=Math.max(0,x-r|0);i<Math.min(B.W,x+r);i++)if(B.cov[j*B.W+i]<40){const d=(i-x)**2+(j-y)**2;if(d<m)m=d,q=[i,j]}return q};
const hitLine=(x,y)=>{let m=Math.max(16,14/V.k),q=-1;S.s.forEach((s,k)=>{for(let i=0;i+3<s.p.length;i+=2){const[a,b,c,d]=s.p.slice(i,i+4),l=(c-a)**2+(d-b)**2||1,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/l)),e=Math.hypot(a+t*(c-a)-x,b+t*(d-b)-y)-s.w/2;if(e<m)m=e,q=k}});return q};
const smooth=p=>{let o=[p[0],p[1]];for(let i=2;i<p.length-2;i+=2)if(Math.hypot(p[i]-o[o.length-2],p[i+1]-o[o.length-1])>13)o.push(p[i],p[i+1]);o.push(p[p.length-2],p[p.length-1]);
 for(let k=0;k<2;k++){const q=[o[0],o[1]];for(let i=0;i+3<o.length;i+=2)q.push(o[i]*.75+o[i+2]*.25,o[i+1]*.75+o[i+3]*.25,o[i]*.25+o[i+2]*.75,o[i+1]*.25+o[i+3]*.75);q.push(o[o.length-2],o[o.length-1]);o=q}return o};
function over(){ox.setTransform(1,0,0,1,0,0);ox.clearRect(0,0,ov.width,ov.height);if(!S||!V.k)return;const k=V.k*V.dpr;ox.setTransform(k,0,0,k,V.left*V.dpr,V.top*V.dpr);ox.lineCap=ox.lineJoin='round';
 if(!gl&&flat)ox.drawImage(flat,0,0);const[W,H,cx,cy]=SH[S.shape],px=1/V.k;
 if(U.sym>1&&/draw|line|circle/.test(U.tool)){ox.save();outline(ox,S.shape);ox.clip();ox.setLineDash([6*px,7*px]);const g=(c,w)=>{ox.strokeStyle=c;ox.lineWidth=w*px;ox.stroke()};ox.beginPath();if(U.sym==2){ox.moveTo(W/2,0);ox.lineTo(W/2,H)}else for(let i=0;i<U.sym;i++){const a=i/U.sym*TAU-Math.PI/2;ox.moveTo(cx,cy);ox.lineTo(cx+1100*Math.cos(a),cy+1100*Math.sin(a))}g('#0009',3);g('#fff',1.3);ox.restore()}
 if(live&&live.p&&live.p.length>3){ox.save();outline(ox,S.shape);ox.clip();for(const p of copies(live.p)){trace(ox,p);ox.lineWidth=U.lead+3*px;ox.strokeStyle='#fff';ox.stroke();ox.lineWidth=U.lead;ox.strokeStyle='#1d191d';ox.stroke()}ox.restore()}
 if(U.tool=='cut'&&hot>=0&&S.s[hot]){for(const s of S.s)if(s===S.s[hot]||(s.g&&s.g==S.s[hot].g)){trace(ox,s.p);ox.lineWidth=s.w+5*px;ox.strokeStyle='#fff';ox.stroke();ox.lineWidth=s.w;ox.strokeStyle='#d0103f';ox.stroke()}}
 if(U.tool=='glass'&&at&&!live){ox.beginPath();ox.arc(at[0]+15*px,at[1]+15*px,8*px,0,TAU);ox.fillStyle=U.c;ox.fill();ox.lineWidth=2*px;ox.strokeStyle='#fff';ox.stroke()}}
const pos=e=>{const r=ov.getBoundingClientRect();return[(e.clientX-r.left-V.left)/V.k,(e.clientY-r.top-V.top)/V.k,e.clientX-r.left,e.clientY-r.top]};
const inside=(x,y)=>x>=0&&y>=0&&x<B.W&&y<B.H&&(B.lab[(y|0)*B.W+(x|0)]||B.dg[(y|0)*B.W+(x|0)]<22);
const tint=(x,y)=>{let ch=0;for(const[a,b]of copies([x,y])){const p=B.P[pieceAt(a,b)];if(p&&(p.c!=U.c||p.t!=U.t)){p.c=U.c;p.t=U.t;ch=1}}if(ch){live.ch=1;upload(0)}};
ov.onpointerdown=e=>{if(live||e.button)return;const[x,y,sx]=pos(e);ov.setPointerCapture(e.pointerId);
 if(!inside(x,y)){stop();live={id:e.pointerId,sun:1,x:sx,t:U.time};ov.style.cursor='grabbing';return}
 if(U.tool=='pick'||(U.tool=='glass'&&e.altKey)){const p=B.P[pieceAt(x,y)];if(p){U.c=p.c;U.t=p.t;setTool('glass')}return}
 if(U.tool=='cut'){const k=hitLine(x,y);hot=-1;if(k>=0){const g=S.s[k].g;setLines(S.s.filter((s,i)=>i!=k&&!(g&&s.g==g)))}over();return}
 live={id:e.pointerId,x,y};if(U.tool=='glass'){if(!glassOpen(U.t)){say('这种玻璃还没解锁');return}live.old=S;live.p=null;live.l=[x,y];tint(x,y)}else live.p=[x,y];over()};
ov.onpointermove=e=>{const[x,y,sx]=pos(e),inn=inside(x,y);at=inn&&e.pointerType!='touch'?[x,y]:null;
 if(!live){ov.style.cursor=inn?(U.tool=='cut'?'pointer':'crosshair'):'grab';if(U.tool=='cut')hot=inn?hitLine(x,y):-1;return over()}
 if(e.pointerId!=live.id)return;
 if(live.sun){U.time=Math.max(0,Math.min(1,live.t-(sx-live.x)/V.cw*1.1));light();return draw()}
 if(U.tool=='glass'){const[a,b]=live.l,n=Math.max(1,Math.hypot(x-a,y-b)/12|0);for(let i=1;i<=n;i++)tint(a+(x-a)*i/n,b+(y-b)*i/n);live.l=[x,y];return over()}
 if(U.tool=='draw')for(const v of(e.getCoalescedEvents?.()||[]).concat(e)){const[a,b]=pos(v),p=live.p;if(Math.hypot(a-p[p.length-2],b-p[p.length-1])>3)p.push(a,b)}
 if(U.tool=='line')live.p=[live.x,live.y,x,y];
 if(U.tool=='circle')live.p=ring(live.x,live.y,Math.hypot(x-live.x,y-live.y)).flat();over()};
const up=e=>{if(!live||e.pointerId!=live.id)return;const l=live;live=null;
 if(l.sun){ov.style.cursor='grab';U.sunned=1;return later()}
 if(l.old){if(l.ch){past.push(l.old);next=[];painted()}return over()}
 let p=l.p;if(e.type=='pointercancel'||p.length<4)return over();let len=0;for(let i=2;i<p.length;i+=2)len+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);if(len<16)return over();
 if(U.tool!='circle'){const n=p.length,near=Math.hypot(p[0]-p[n-2],p[1]-p[n-1])<34&&len>130;if(U.tool=='draw'&&near)p.push(p[0],p[1]);if(U.tool=='draw')p=smooth(p);if(!near){const a=snap(p[0],p[1]),b=snap(p[p.length-2],p[p.length-1]);if(a)p=[...a,...p];if(b)p=[...p,...b]}}
 const g=Date.now()+Math.random();setLines([...S.s,...copies(p).map(q=>({w:U.lead,g,p:thin(q)}))]);over()};
ov.onpointerup=ov.onpointercancel=up;ov.onpointerleave=()=>{at=null;hot=-1;over()};

/* ---------- 按钮 ---------- */
$('tools').innerHTML=TOOLS.map(([k,n,d])=>`<button data-k="${k}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${n}</button>`).join('');
$('sw').innerHTML=GLASS.map(([n,c])=>`<button data-c="${c}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('')+'<label for="sg-own">调色<input type="color" id="sg-own" value="#d94f9b"></label>';
$('types').innerHTML=TYPES.map((n,i)=>`<button data-t="${i}">${n}</button>`).join('');
$('rims').innerHTML=RIMS.map(r=>`<button data-r="${r.id}">${r.name}</button>`).join('');
const press=(id,f)=>{for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',f(b))};
const light=()=>{$('time').value=U.time;$('haze').value=U.haze;const m=Math.round((6+U.time*14)*12)*5;$('timeo').textContent=`${m/60|0}:${String(m%60).padStart(2,'0')}`;$('hazeo').textContent=U.haze<.04?'没有':U.haze<.35?'一点':U.haze<.7?'朦胧':'很浓'};
let hintT,said;const say=t=>{if(t==said)return;said=t;$('hint').textContent=t;$('hint').className='';clearTimeout(hintT);hintT=setTimeout(()=>{$('hint').className='off';said=''},6000)};
function glassOpen(t){const g=glassTypeOf(t);return !g||lookOwned('glass',g.id)}
function rimOpen(id){return lookOwned('rim',id)}
function markLocks(){for(const b of $('types').querySelectorAll('button')){const t=+b.dataset.t,g=glassTypeOf(t);b.classList.toggle('lock',!!g&&!lookOwned('glass',g.id));b.textContent=g&&!lookOwned('glass',g.id)?TYPES[t]+' · '+g.price:TYPES[t]}
 for(const b of $('rims').querySelectorAll('button')){const r=RIMS.find(x=>x.id===b.dataset.r);b.classList.toggle('lock',r&&!rimOpen(r.id));b.textContent=r&&!rimOpen(r.id)?r.name+' · '+r.price:r.name}
 press('rims',b=>b.dataset.r==U.rim)}
function sync(){press('tools',b=>b.dataset.k==U.tool);press('sw',b=>b.dataset.c==U.c);press('types',b=>b.dataset.t==U.t);markLocks();const g=GLASS.find(v=>v[1]==U.c),n=B?B.P.length-1:0;
 $('name').textContent=`${g?g[0]:'自调色 '+U.c} · ${TYPES[U.t]||'光面'} · ${(RIMS.find(r=>r.id==U.rim)||RIMS[0]).name} · 这扇窗共 ${n} 块玻璃`;$('undo').disabled=!past.length;$('redo').disabled=!next.length;$('sym').value=U.sym;$('lead').value=U.lead;$('leado').textContent=U.lead<8?'细':U.lead<14?'中':'粗';if(S)$('shape').value=S.shape;light();
 say(B&&n==1&&/glass|pick|cut/.test(U.tool)?'现在是一整块玻璃，先选「手绘」画几条铅条。':TOOLS.find(t=>t[0]==U.tool)[3]+(U.sunned?'':'拖动地板可以移动太阳。'))}
const setTool=t=>{U.tool=t;hot=-1;sync();over();later()};
$('tools').onclick=e=>{const b=e.target.closest('button');if(b)setTool(b.dataset.k)};
$('sw').onclick=e=>{const c=e.target.dataset.c;if(c){U.c=c;setTool('glass')}};
$('own').oninput=e=>{U.c=e.target.value;setTool('glass')};
/* 买玻璃和镶边的话都用屏幕底下的提示条：写在窗上的那行字（say）会被 sync 马上换掉，而且手机上往下滑就看不见了，以前等于没提示就扣钱 */
let glassSure='',sureAt=0;
async function unlockGlass(kind,id,price,name){
 if(!api||!api.user){toast('登录后才能用源晶解锁');return false}
 const mark=kind+':'+id;if(glassSure!==mark||Date.now()-sureAt>6000){glassSure=mark;sureAt=Date.now();toast(`再点一次，花 ${gemSay(price)}解锁「${name}」`,6000);return false}
 glassSure='';const err=await buyLook(kind,id);if(err){toast(err);return false}toast('已解锁「'+name+'」');return true}
$('types').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const t=+b.dataset.t,g=glassTypeOf(t);
 if(g&&!lookOwned('glass',g.id)){if(await unlockGlass('glass',g.id,g.price,g.name)){U.t=t;setTool('glass')}else sync();return}
 U.t=t;setTool('glass')};
$('rims').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const r=RIMS.find(x=>x.id===b.dataset.r);if(!r)return;
 if(!rimOpen(r.id)){if(!(await unlockGlass('rim',r.id,r.price,r.name))){sync();return}}
 U.rim=r.id;if(S)S.rim=r.id;if(r.price)equipLook('rim',r.id);sync();draw();later()};
$('undo').onclick=undo;$('redo').onclick=redo;
$('sym').onchange=e=>{U.sym=+e.target.value;if(!/draw|line|circle/.test(U.tool))U.tool='draw';sync();over();later()};
$('lead').oninput=e=>{U.lead=+e.target.value;sync();later()};
$('time').oninput=e=>{stop();U.time=+e.target.value;light();draw();later()};
$('haze').oninput=e=>{U.haze=+e.target.value;light();draw();later()};
$('shape').onchange=e=>{const a=SH[S.shape],b=SH[e.target.value],x=(b[0]-a[0])/2,y=(b[1]-a[1])/2;load({shape:e.target.value,rim:S.rim||U.rim,s:S.s.map(s=>({...s,p:s.p.map((v,i)=>Math.round(v+(i%2?y:x)))})),seeds:S.seeds.map(([p,q,c,t])=>[p+x,q+y,c,t]).filter(([p,q])=>p>=0&&q>=0&&p<b[0]&&q<b[1])})};
const SETS=[['#b80f2b','#f0861c','#f6b526','#f7dd80','#6f0f2c','#e0668f','#8d4a22'],['#182a78','#1c49c4','#7cc4ea','#39b9b0','#f8ecd9','#6330a6','#f6b526'],['#0e5138','#12834a','#9cc63c','#f7dd80','#39b9b0','#8d4a22','#ee6a48'],['#e0668f','#b592dc','#f8ecd9','#7cc4ea','#ee6a48','#6330a6','#f7dd80'],['#1c49c4','#b80f2b','#f6b526','#12834a','#6330a6','#7cc4ea','#f8ecd9'],['#39b9b0','#ee6a48','#f7dd80','#182a78','#e9f1ee','#f0861c','#6f0f2c']];
const shuf=a=>{a=[...a];for(let i=a.length;--i>0;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};let set=0;
$('recolour').onclick=()=>{mark();set=(set+1+(Math.random()*(SETS.length-1)|0))%SETS.length;const c=shuf(SETS[set]),m={},ks=[...new Set(B.P.slice(1).map(p=>p.c))];ks.forEach((k,i)=>m[k]=c[i%c.length]);const flatOne=ks.length<3;for(const p of B.P)if(p)p.c=flatOne?c[Math.random()*c.length|0]:m[p.c];painted()};
$('fillall').onclick=()=>{if(!glassOpen(U.t))return say('这种玻璃还没解锁');const q=B.P.filter(p=>p&&p.c==CLEAR);if(!q.length)return say('每一块都已经上过色了。');mark();for(const p of q){p.c=U.c;p.t=U.t}painted()};
let playing=0;const stop=()=>{if(playing){cancelAnimationFrame(playing);playing=0;$('play').textContent='看一天的光';$('play').setAttribute('aria-pressed',false);later()}};
$('play').onclick=()=>{if(playing)return stop();$('play').textContent='停';$('play').setAttribute('aria-pressed',true);if(U.time>.97)U.time=0;let l=performance.now();const f=n=>{U.time+=Math.min(60,n-l)/16000;l=n;if(U.time>=1){U.time=1;light();draw();return stop()}light();draw();playing=requestAnimationFrame(f)};playing=requestAnimationFrame(f)};
const card=(n,d,thumb,go,del)=>{const w=document.createElement('div'),b=document.createElement('button');b.className='pick';b.append(thumb,n);b.setAttribute('aria-label','打开 '+n);b.onclick=go;w.append(b);if(del){const x=document.createElement('button');x.className='x';x.textContent='×';x.setAttribute('aria-label','删掉 '+n);x.onclick=del;w.append(x)}return w};
const thumb=d=>{const b=build(d.shape,d.s);seedIn(b,d.seeds);return picture(b,148)};
const readMine=()=>(get('mine')||[]).filter(m=>m&&ok(m.d));let mine=readMine();const shelf=()=>{$('mine').replaceChildren(...mine.map(m=>card(m.n,m.d,thumb(m.d),()=>load(m.d),()=>{mine=mine.filter(v=>v!==m);put('mine',mine);if(m.i)touch('g:'+m.i);shelf()})));$('none').hidden=mine.length>0};
$('keep').onclick=()=>{const n=1+Math.max(0,...mine.map(m=>+m.n.split(' ')[1]||0));const w={n:'彩窗 '+n,d:S,i:newId(),...(api.user?{u:api.user.uid}:{})};mine.push(w);shelf();const kept=put('mine',mine);if(kept)touch('g:'+w.i);say(kept?(api.user?'收好了，跟着账号走，换台设备也在。':'收好了。'):'这个浏览器不让存东西，离开以后就没有了。')};
const onKey=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!='range')return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&(k=='z'||k=='y')){e.preventDefault();k=='y'||e.shiftKey?redo():undo()}else if(e.key=='Escape'&&live?.p){live=null;over()}};

/* ---------- 开始 / 收尾 ---------- */
Object.assign(U,get('ui')||{});if(!TOOLS.some(t=>t[0]==U.tool))U.tool='glass';
if(!TYPES[U.t])U.t=0;if(!glassOpen(U.t))U.t=0;if(!RIMS.some(r=>r.id==U.rim)||!rimOpen(U.rim))U.rim=myRim();
initGL();const last=get('now');show(ok(last)?last:fromPreset('Sunrise'));
refreshLooks(api).then(()=>{if(!glassOpen(U.t))U.t=0;if(!rimOpen(U.rim))U.rim='lead';sync()}).catch(()=>{});
const ro=new ResizeObserver(()=>{layout();if(gl)render()});ro.observe(cv.parentElement);
let cardT;const names=Object.keys(PRE);const one=()=>{const k=names.shift();if(!k)return shelf();const p=fromPreset(k);$('pats').append(card(PNAME[k],p,thumb(p),()=>{load(k=='Blank'?fromPreset(k):p);if(k=='Blank')setTool('draw')}));cardT=setTimeout(one,20)};cardT=setTimeout(one,60);
const lost=e=>e.preventDefault(),back=()=>{initGL();upload(1);layout()};cv.addEventListener('webglcontextlost',lost);cv.addEventListener('webglcontextrestored',back);
addEventListener('keydown',onKey);addEventListener('pagehide',flush);
$('save').onclick=()=>{let c=cv;if(gl)render();else c=picture(B);c.toBlob(b=>{if(!b)return say('图片没存成，再试一次。');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='mizpah-glass.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)})};
const offSync=onSynced(ks=>{if(ks.some(k=>k[0]=="g")){mine=readMine();shelf()}});
return{destroy(){offSync();flush();clearTimeout(hintT);clearTimeout(cardT);cancelAnimationFrame(playing);cancelAnimationFrame(dirty);ro.disconnect();removeEventListener('keydown',onKey);removeEventListener('pagehide',flush);cv.removeEventListener('webglcontextlost',lost);cv.removeEventListener('webglcontextrestored',back);gl?.getExtension('WEBGL_lose_context')?.loseContext()}};
}
