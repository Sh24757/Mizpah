import { SELIANS_FRAMES } from './selians-frames.js?v=knight-hands2';
const sheets=[];
const clamp=x=>Math.max(0,Math.min(1,x));
export function loadSeliansMotion(){if(sheets.length||typeof Image==='undefined')return;for(let i=1;i<=4;i++){let img=new Image();sheets[i]=img;img.src=new URL(`./art/illustrated/selians-flow${i}.webp?v=hands2`,import.meta.url).href}}
function motion(s,rig){let {st,move,M,t=0,anim=0,ground,vy=0,ult}=s;
if(st!=='ko'&&st!=='dead'&&rig)delete rig.knightFall;
if(st==='ko'||st==='dead'){if(ground===false)return ['launch',.42+.3*clamp(vy/460)];if(rig)rig.knightFall??=anim;return ['ko',(rig&&s.anim!=null?anim-rig.knightFall:t)/.47]}
if(st==='attack'&&M){if(!['l1','l2','l3','air'].includes(move))return null;return [move,t<M.a0?.3*t/M.a0:.3+.7*(t-M.a0)/(M.t-M.a0)]}
if(st==='hurt')return ground===false?['launch',clamp((vy+450)/1000)]:['hurt',t/.38];
if(st==='stun')return ['stun',anim*1.35%1,true];
if(st==='dodge'){let dy=s.dodgeVertical??(Math.abs(vy)>130?Math.sign(vy):0);return [dy<0?'up':dy>0?'down':s.dodgeBack||s.vx< -20?'retreat':'forward',t/.32]}
if(st==='plunge')return ['plunge',t/.14];if(st==='land')return ['land',t/.4];
if(!['idle','run','jump'].includes(st))return null;
if(ult!=null&&ult>=0&&ult<.83)return ['oath',ult/.83];
if(st==='jump'||ground===false){let j=s.char.stats?.jump||520,extra=s.jumps>=2;return [extra?'extra':'jump',.5+.5*vy/(extra?s.char.stats?.airJump||j*.85:j)]}
if(rig?.landT>0)return ['settle',1-rig.landT/.14];
if(st==='run'){let back=s.vx< -20,hz=Math.min(2.6,Math.max(.75,Math.hypot(s.vx||0,s.vz||0)/(back?63:155))),last=rig?.illustratedRun,dt=last?.id==='selians'?anim-last.time:0,phase=rig?(dt>=0&&dt<.15?((last?.phase||0)+dt*hz)%1:0):anim*hz%1;if(rig)rig.illustratedRun={id:'selians',phase,time:anim};return [back?'back':'run',phase,true]}
return ['idle',anim/1.85%1,true]}
export function drawSeliansMotion(ctx,s,rig){let clip=motion(s,rig);if(!clip)return false;loadSeliansMotion();if(!sheets[1]?.naturalWidth||!sheets[2]?.naturalWidth||!sheets[3]?.naturalWidth||!sheets[4]?.naturalWidth)return false;let [key,phase,loop]=clip,frames=SELIANS_FRAMES[key+(s.face<0?"_left":"")],i=loop?Math.floor(phase*frames.length):Math.round(clamp(phase)*(frames.length-1));let [sheet,sx,sy,sw,sh,x,y,w,h]=frames[i];ctx.save();ctx.imageSmoothingEnabled=true;if(key==='retreat'&&s.dodgeBack&&!s.belt)ctx.scale(-1,1);ctx.drawImage(sheets[sheet],sx,sy,sw,sh,x/2,y/2,w/2,h/2);ctx.restore();return true}
