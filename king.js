// 西蒙·王。每页 6×5，原点统一在格内 (90,165)。
const pages = [];
const clamp = x => Math.min(1, Math.max(0, x));
const at = (ids, u) => ids[Math.min(ids.length-1, Math.floor(clamp(u)*ids.length))];
const idle = time => at([84,85,88,86,87,86,88,89], time%2.4/2.4);

export function kingFrame(s, rig) {
  const {st, anim=0, t=0, vy=0, ground=true, move, M} = s;
  if (st !== "ko" && st !== "dead" || !ground) delete rig.kingFall;
  if (st === "ko" || st === "dead") {
    if (!ground) return vy < 0 ? 50 : 51;
    rig.kingFall ??= anim;
    const age = anim-rig.kingFall;
    return 60 + [.12,.24,.33,.55,.75,.86,.96,1.1,1.21,1.29,1.41].filter(v=>age>=v).length;
  }
  if (st === "stun") return at([56,57,56,58,59],anim%.85/.85);
  if (st === "hurt") {
    if (!ground) return vy < -150 ? 49 : vy < 120 ? 50 : 51;
    if (rig.landT>0) return at([52,53,54,55],1-rig.landT/.14);
    return at([48,49,49,55,0],t/.38);
  }
  if (st === "plunge") return t<.09 ? 76 : 77;
  if (st === "land") return at([78,78,78,79,79,0],t/.4);
  if (st === "dodge") {
    if (s.dodgeVertical) return at(s.dodgeVertical<0?[24,25,41,42]:[40,76,77,77],t/.32);
    return at(s.dodgeBack?[24,41,40,39]:[32,33,33,34,34,31],t/.32);
  }
  const a = st==="aim" ? s.aimA || 0 : s.shotA || 0;
  const angle = Math.atan2(Math.sin(a), Math.abs(Math.cos(a)));
  const aim = angle<-.38 ? 80 : angle>.38&&!ground ? 82 : null;
  if (st === "aim") return aim ?? (t<.15?44:t<.48?45:46);
  if (st === "skill") {
    if (t<.1) return aim ?? 46;
    if (t<.32) return aim==null ? 47 : aim+1;
    return at([8,9,10,11],(t-.32)/.23);
  }
  if (st==="attack") {
    const hit=M?.a0??.1, duration=M?.t||.36;
    const aerial=move==="heavy"||move==="air"||M?.backstep;
    if (t<hit) return aim ?? at(aerial?[36,37]:move==="l3"?[4,5,45,46]:[4,5,6,7],t/hit);
    const u=(t-hit)/Math.max(.01,duration-hit);
    if (aim!=null && u<.42) return aim+1;
    if (aerial) return u<.6?38:ground?39:43;
    return at([8,8,9,10,11],u);
  }
  if (st==="jump"||!ground) {
    const extra=s.jumps>=2, v=extra?s.char.stats.airJump||460:s.char.stats.jump;
    const u=.5+.5*vy/v;
    return at(extra?[40,41,41,42,42,43,43]:[25,26,27,28,28,29,30],u);
  }
  if (rig.landT>0) return rig.landT>.065?31:30;
  if (st==="run") {
    const speed=Math.hypot(s.vx||0,s.vz||0)||205;
    const dt=anim-(rig.kingTime??anim);
    rig.kingTime=anim;
    rig.kingStep=((rig.kingStep||0)+(dt>=0&&dt<.16?dt:0)*speed/117)%1;
    return s.vx< -20 ? 72+Math.floor(4*rig.kingStep) : 12+Math.floor(12*rig.kingStep);
  }
  return idle(anim);
}

export function drawKing(g,s,rig={}) {
  if (!pages.length && typeof Image!=="undefined") {
    for(let j=0;j<3;j++){
      const page=new Image();
      page.src=new URL("./art/king-"+j+".webp?v=crown1",import.meta.url).href;
      pages.push(page);
    }
  }
  const frame=kingFrame(s,rig), page=pages[Math.floor(frame/30)];
  if (!page?.complete || !page.naturalWidth) return false;
  const {st,t=0,anim=0}=s;
  const sprite=()=>g.drawImage(page,frame%6*180,Math.floor(frame%30/6)*180,180,180,-54,-99,108,108);
  g.save();
  if (s.lookBack) g.scale(-1,1);
  g.fillStyle=g.strokeStyle="#ffdc7e";
  if (st==="aim"||st==="skill"&&t<.36) {
    const k=st==="aim"?clamp(t):1-clamp((t-.1)/.26);
    g.save();g.translate(0,-43);g.rotate(anim*.8);g.globalAlpha*=.88*k;
    g.beginPath();g.arc(0,0,37,0,7);g.stroke();
    for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.fillRect(39,-.8,i%2?5:12,1.6)}
    g.restore();
  }
  if (st==="dodge") for(let j=3;j>0;j--){
    g.save();g.globalAlpha*=.32*(1-clamp(t/.32))/j;
    g.translate(s.dodgeVertical?0:(s.dodgeBack?1:-1)*j*10,-(s.dodgeVertical||0)*j*10);
    sprite();g.restore();
  }
  sprite();
  if(frame>=67&&frame<=71){
    const u=clamp((anim-rig.kingFall-.96)/.85);
    g.globalAlpha*=(1-u)**2;
    for(let j=0;j<12;j++)g.fillRect(18+Math.sin(j*32)*25,-3-u*(18+j%6*6),2,2);
  }
  g.restore();
  return true;
}
