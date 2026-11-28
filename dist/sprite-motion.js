export function groundPosition(motion){return {x:motion.visual.x*16+8,y:motion.visual.y*16+22};}
export function idlePose(id,time,config,reduced=false){
  if(reduced)return {sway:0,scaleX:1,scaleY:1};
  let hash=0;for(const letter of id)hash=(hash*31+letter.charCodeAt(0))>>>0;
  const phase=(hash%1000)/1000*Math.PI*2,cycle=time/config.periodMs*Math.PI*2+phase,breath=Math.sin(cycle);
  return {sway:Math.sin(cycle*.5+phase)*config.swayPx,scaleX:1-breath*config.breatheScale*.3,scaleY:1+breath*config.breatheScale};
}
