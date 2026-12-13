// Foot tracks in sprite units. The stance interval is linear to keep the
// supporting boot planted as the character travels forward.
const clamp=v=>Math.min(1,Math.max(0,v))
const smooth=v=>clamp(v)**2*(3-2*clamp(v))
const lerp=(a,b,t)=>a+(b-a)*t
const track=[[.4,-27,0,0],[.5,-44,21,.86],[.62,-41,41,1.12],[.74,-9,39,.72],[.87,23,21,.25],[1,28,0,0]]
function foot(t){
 if(t<.4)return [28-55*t/.4,0,0]
 for(let i=1;i<track.length;i++){
  const a=track[i-1],b=track[i]
  if(t<=b[0]){
   const u=(t-a[0])/(b[0]-a[0])
   return a.slice(1).map((v,j)=>lerp(v,b[j+1],j===0&&i===1?u:smooth(u)))
  }
 }
}
export function stride(q,p){
 const phase=(2*q)%1, blend=smooth(q/.085)*smooth((1-q)/.085)
 const swing=Math.cos(phase*Math.PI*2-.18),bounce=Math.cos((phase-.16)*Math.PI*4)
 const run=[28+2*bounce,7+4*bounce,0,37+18*swing,-21+8*swing,-16+5*swing,-7-43*swing,-33+13*swing]
 const pose=p.map((v,i)=>lerp(v,run[i],blend))
 const legs=[phase,(phase+.5)%1].map((t,i)=>{
  const [x,z,angle]=foot(t),side=i?-1:1
  return [lerp(side*(23+p[2]),x,blend),z*blend,angle*blend,side*(10-7*blend)]
 })
 return {pose,legs}
}
