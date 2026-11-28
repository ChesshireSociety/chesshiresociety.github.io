export class CabinMotion {
  constructor(pos,{blocked,commit,step,duration=.12}) {
    this.pos={...pos};this.visual={...pos};this.blocked=blocked;this.commit=commit;this.step=step;this.duration=duration;this.held=new Map();this.path=[];this.segment=null;this.travel=0;
  }
  hold(key,direction){if(!this.held.has(key))this.held.set(key,direction);this.path=[];}
  release(key){this.held.delete(key);}
  clear(){this.held.clear();this.path=[];}
  reset(pos){this.clear();this.segment=null;this.pos={...pos};this.visual={...pos};}
  get destination(){return this.segment?.to??this.pos;}
  get active(){return this.segment!==null;}
  tick(dt){
    let remaining=Math.min(Math.max(dt,0),.05);
    while(remaining>1e-8){
      if(!this.segment){
        const d=[...this.held.values()].at(-1);const next=d?{x:this.pos.x+d[0],y:this.pos.y+d[1]}:this.path.shift();
        if(!next||this.blocked(next.x,next.y)){if(!d)this.path=[];break;}
        this.segment={from:{...this.pos},to:{...next},elapsed:0};
      }
      const s=this.segment,used=Math.min(remaining,this.duration-s.elapsed);s.elapsed+=used;remaining-=used;
      const t=Math.min(s.elapsed/this.duration,1);this.visual={x:s.from.x+(s.to.x-s.from.x)*t,y:s.from.y+(s.to.y-s.from.y)*t};this.travel+=used;
      if(t>=1-1e-8){this.pos={...s.to};this.visual={...s.to};this.segment=null;this.commit({...this.pos});this.step?.();}
    }
  }
}
