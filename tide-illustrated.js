import {drawEnsemble} from "./ensemble.js?v=cast-refresh2";
import { drawIllustratedRun } from "./illustrated-run.js?v=1797194593";
import { tideFrames } from "./tide-frames.js?v=1797194593";

const images = new Map();
const clamp = (n) => Math.max(0, Math.min(1, n));

function texture(mode, index) {
  const key = mode + "-" + index;
  if (!images.has(key)) {
    const img = new Image();
    const data = tideFrames[mode][index];
    img.src = data.src || new URL("./art/chaolin/" + key + ".webp", import.meta.url).href;
    images.set(key, img);
  }
  const img = images.get(key);
  return img.complete && img.naturalWidth ? img : null;
}

function show(ctx, mode, index, dx = 0, dy = 0, stretch = 1) {
  const img = texture(mode, index);
  if (!img) return false;
  const {anchor,scale} = tideFrames[mode][index];
  const unit = scale * .42;
  ctx.drawImage(img, dx - anchor * unit, dy - img.naturalHeight * unit * stretch,
    img.naturalWidth * unit, img.naturalHeight * unit * stretch);
  return true;
}

function frame(s) {
  const {st,t,ground,vy,jumps,ult,tideLand} = s;
  if (st === "ko") return ["hurt",t < .18 ? 0 : t < .38 ? 1 : t < .6 ? 2 : 3];
  if (st === "hurt" || st === "stun") return ["hurt",0];
  if (st === "plunge") return ["air",2];
  if (st === "land") return ["air",3];
  if (st === "dodge") {
    if (s.tideDash) return ["air",s.tideDash < 0 ? 1 : 2];
    return ["dodge",t < .06 ? 1 : t < .23 ? 2 : 3];
  }
  if (st === "attack") {
    const active = t >= (s.M?.a0 ?? .13);
    return ["attack", s.move === "l2" ? (active ? 3 : 2) : (active ? 1 : 0)];
  }
  if (s.tideShift > 0) return ["pull",s.tideShift > .30 ? 1 : s.tideShift > .075 ? 2 : 3];
  if (s.skillPending && ground) return ["ultimate",0];
  if (ult != null && ult >= 0 && ult < .39) return ["ultimate",ult < .19 ? 2 : 3];
  if (st === "jump" || !ground) {
    if (jumps >= 2 && t < .15 && vy < 0) return ["air",0];
    return ["jump", Math.abs(vy) > 185 ? 1 : 2];
  }
  if (tideLand && ground && s.anim - tideLand.at < .15) return tideLand.strike ? ["air",3] : ["jump",3];
  if (st === "run") return ["run",Math.floor(s.anim * 8) % 4];
  return ["dodge",0];
}

function waterSlash(ctx, progress, rising) {
  ctx.save();
  ctx.globalAlpha *= Math.sin(progress * Math.PI);
  ctx.translate(rising ? 32 : 41, rising ? -40 : -52);
  const length = rising ? 68 : 84, height = rising ? 41 : 20;
  ctx.fillStyle = "#78e8d7";
  ctx.shadowColor = "#45cbbc";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(length*.3,height*.3,length*.7,0,length,-height);
  ctx.bezierCurveTo(length*.73,5,length*.4,18,0,0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#e4fff9";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(length*.35,5);
  ctx.quadraticCurveTo(length*.8,-1,length,-height);
  ctx.stroke();
  ctx.restore();
}

export function drawTideIllustrated(ctx,s,rig) {
  if (drawEnsemble(ctx,s,texture("dodge",0),rig)) return true;
  const [mode,index] = frame(s);
  if (mode === "run" && drawIllustratedRun(ctx, s, rig)) return true;
  const stretch = mode === "dodge" && index === 0 ? 1 + Math.sin(s.anim*4)*.012 : 1;
  if (s.st === "dodge" && texture(mode,index)) {
    const vertical = !s.belt && s.tideDash;
    const back = s.belt && s.vx < 0 ? 1 : -1;
    ctx.save();
    for (let i=3; i>=1; i--) {
      ctx.globalAlpha = .27/i;
      show(ctx,mode,index,vertical ? 0 : back*i*12,vertical ? -vertical*i*14 : 0);
    }
    ctx.restore();
  }
  ctx.save();
  if (s.st==="attack" && s.tideBack) ctx.scale(-1,1);
  if (!show(ctx,mode,index,0,0,stretch) && !show(ctx,"dodge",0)) {
    ctx.restore();
    return false;
  }
  if (s.st === "attack" && s.M) {
    const progress = clamp((s.t-s.M.a0)/(Math.max(.13,s.M.a1-s.M.a0)));
    if (progress > 0 && progress < 1) waterSlash(ctx,progress,s.move === "l2");
  }
  ctx.restore();
  return true;
}
