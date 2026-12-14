// 岩心·源王。8 列，单格 256，脚底 (128,216)。
let sheet;
const at = (frames, u) => frames[Math.max(0, Math.min(frames.length-1, Math.floor(u*frames.length)))];

export function sourceKingFrame(s, rig) {
  const {st, t=0, anim=0, ground=true, vy=0, M} = s;
  if (st !== "run") delete rig.sourceStepTime;
  if (st === "ko" || st === "dead") {
    if (!ground) {
      delete rig.sourceFall;
      return vy < -100 ? 53 : vy < 90 ? 54 : 55;
    }
    rig.sourceFall ??= anim;
    return at([52,13,56,57,14,58,58,59,15], (anim-rig.sourceFall)/1.04);
  }
  delete rig.sourceFall;
  if (st === "hurt") {
    if (!ground) return vy < -100 ? 53 : vy < 90 ? 54 : 55;
    return at([52,13,52,45,0],t/.35);
  }
  if (st === "stun") return at([56,57,56,44],anim%.85/.85);
  if (st === "plunge") return t<.08 ? 26 : 27;
  if (st === "land") return at([22,22,23,44,45],t/.38);
  if (st === "dodge") {
    if (s.dodgeVertical) return at(s.dodgeVertical<0?[44,46,47,48]:[48,10,11,44],t/.32);
    return at(s.dodgeBack?[45,11,10,48,44]:[8,4,12,12,5,44],t/.32);
  }
  // 恒定期间仍可挥剑，出招动作优先。
  if (st === "attack") {
    const hit=M?.a0??.18, end=M?.a1??hit+.12;
    if (t<hit) return at(ground?[16,17,18,19]:[47,26,26,19],t/hit);
    if (t<end) return at([20,21,21,22],(t-hit)/(end-hit));
    const u=(t-end)/Math.min(.65,Math.max(.01,(M?.t??end+.6)-end));
    if (u<.45) return at([22,23,23,24],u/.45);
    if (u<1 && !(s.constT>0)) return at([24,28,17,16],(u-.45)/.55);
  }
  if (s.constT>0) {
    const age=s.ult??(s.char.stone.ult-s.constT);
    return at([28,29,30,31],Math.min(age,s.constT)/.4);
  }
  if (!ground || st==="jump") {
    const v=s.char.stats;
    const extra=s.jumps>=2;
    return at(extra?[48,49,50,7,10,51,11,44]:[45,9,46,47,10,48,11,44],
      .5+.5*vy/(extra?v.airJump||460:v.jump));
  }
  if (rig.landT>0) return rig.landT>.07 ? 8 : 44;
  if (st==="run") {
    const speed=Math.hypot(s.vx||0,s.vz||0)||165;
    const dt=Math.min(.15,Math.max(0,anim-(rig.sourceStepTime??anim)));
    rig.sourceStepTime=anim;
    rig.sourceStep=((rig.sourceStep||0)+dt*speed/112)%1;
    const i=Math.floor(rig.sourceStep*12);
    return 32+(s.vx< -20 ? 11-i : i);
  }
  if (s.empowering) return 25;
  return at([60,61,62,63,0,1,2,3,3,60],anim%2.1/2.1);
}

export function drawSourceKing(g,s,rig={}) {
  if (!sheet && typeof Image!=="undefined") {
    sheet=new Image();
    sheet.src=new URL("./art/source-king.webp",import.meta.url).href;
  }
  if (!sheet?.naturalWidth) return false;
  const id=sourceKingFrame(s,rig);
  const sprite=()=>g.drawImage(sheet,id%8*256,Math.floor(id/8)*256,256,256,-64,-108,128,128);
  g.save();
  if (s.st==="dodge") {
    for(let j=3;j>0;j--){
      g.save();
      g.globalAlpha*=.24/j;
      g.translate(s.dodgeVertical?0:(s.dodgeBack?1:-1)*j*9,-(s.dodgeVertical||0)*j*9);
      sprite();
      g.restore();
    }
  }
  if (s.empowering || (s.st==="attack" && s.empowered && id>=18 && id<=23) || id===31) {
    g.shadowColor="#ffad31";
    g.shadowBlur=7+3*Math.sin((s.anim||0)*9);
  }
  sprite();
  g.restore();
  return true;
}
