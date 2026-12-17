// Detached flaps survive the board redraw; animation never holds up the next turn.
export function animateTrapDoor(root,previousRing,game,sound,sheets){
 const state=game.trapDoor;if(!state||state.ring<=previousRing)return;
 sound?.play?.('trapdoor');const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,duration=sheets.trapDoorRules[0].animationMs;
 for(const cell of root.querySelectorAll('[data-square]')){
  const i=Number(cell.dataset.square);if(state.layers[i]!==state.ring-1)continue;
  const rect=cell.getBoundingClientRect();if(!rect.width||!rect.height)continue;
  const flap=document.createElement('div');flap.className='trap-door-flap';Object.assign(flap.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',zIndex:10001,pointerEvents:'none',transformOrigin:'50% 0',background:getComputedStyle(cell).backgroundColor,boxShadow:'inset 0 0 0 1px #b6935a,0 4px 12px #0008'});
  if(cell instanceof SVGElement){const box=cell.getBBox(),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',[box.x,box.y,box.width,box.height].join(' '));svg.style.cssText='width:100%;height:100%';svg.append(cell.cloneNode(true));flap.append(svg);}else {const clone=cell.cloneNode(true);clone.removeAttribute('id');clone.style.cssText+=';width:100%;height:100%;margin:0;pointer-events:none';const plane=Number(cell.closest('[data-plane]')?.dataset.plane||0);if(!state.lastCollapse.pieces.some(p=>p.square===i&&p.plane===plane))clone.querySelectorAll('svg').forEach(s=>s.remove());flap.append(clone);}
  document.body.append(flap);const frames=reduced?[{opacity:.7},{opacity:0}]:[{transform:'perspective(400px) rotateX(0deg)',opacity:1},{transform:'perspective(400px) rotateX(70deg) translateY(38px) scale(.85)',opacity:.8,offset:.65},{transform:'perspective(400px) rotateX(100deg) translateY(70px) scale(.65)',opacity:0}];flap.animate(frames,{duration:reduced?140:duration,delay:reduced?0:(i%8)*12,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{}).finally(()=>flap.remove());
 }
}
