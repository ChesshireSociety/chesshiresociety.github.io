// The browser pointer is hidden only over the active overworld canvas.
// Click hit-testing uses this same visible cursor position.
export function reverseCursor(point,dx,dy){return {x:Math.max(0,Math.min(1,point.x-dx)),y:Math.max(0,Math.min(1,point.y-dy))};}
export function mountHatterCursor(canvas,enabled){
 const host=canvas.parentElement,node=document.createElement('div');node.className='hatter-cursor';node.hidden=true;node.setAttribute('aria-hidden','true');node.innerHTML='<svg viewBox="0 0 24 28" width="24" height="28"><path d="M3 2L3 23L8.5 18L13 26L17 24L12.5 16L21 15Z" fill="#f4dda3" stroke="#151713" stroke-width="2" stroke-linejoin="round"/></svg>';host.append(node);
 let hover=false,active=false,physical=null,point=null;
 const normalized=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};};
 function paint(){if(!point)return;const r=canvas.getBoundingClientRect(),h=host.getBoundingClientRect();node.style.transform=`translate(${r.left-h.left+point.x*r.width}px,${r.top-h.top+point.y*r.height}px)`;node.dataset.x=String(point.x);node.dataset.y=String(point.y);}
 function update(){const next=hover&&enabled();if(next===active)return;active=next;canvas.classList.toggle('hatter-cursor-active',active);node.hidden=!active;if(active){point={...physical};paint();}else point=null;}
 canvas.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;hover=true;physical=normalized(e);update();});
 canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const now=normalized(e),old=physical;physical=now;update();if(active&&old){point=reverseCursor(point,now.x-old.x,now.y-old.y);paint();}});
 canvas.addEventListener('pointerleave',()=>{hover=false;update();physical=null;});
 window.addEventListener('blur',()=>{hover=false;update();physical=null;});
 const resize=new ResizeObserver(()=>{if(active)paint();});resize.observe(canvas);
 return {update,eventPoint(e){update();if(!active||!point||e.sourceCapabilities?.firesTouchEvents)return e;const r=canvas.getBoundingClientRect();return {clientX:r.left+Math.min(.999999,point.x)*r.width,clientY:r.top+Math.min(.999999,point.y)*r.height};}};
}
