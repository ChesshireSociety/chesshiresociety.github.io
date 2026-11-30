import {isHatterBoss,hatterIllusionActive} from './hatter-reveals.js?v=hatter-check-recovery-2';
import {invertedRoom} from './door-trial-rules.js';
import {reverseCursor} from './hatter-cursor.js';
export const reverseHatterBattle=(game,tableSession,dialogOpen,saveSuspended)=>!!(tableSession&&dialogOpen&&!saveSuspended&&hatterIllusionActive(game,'mouse'));
export const reverseHatterScreen=(state,game,tableSession,dialogOpen,saveSuspended,transforming,roomRules)=>!(tableSession&&isHatterBoss(game)&&!hatterIllusionActive(game,'mouse'))&&!saveSuspended&&!transforming&&(!!invertedRoom(state,roomRules)?.invertCursor||reverseHatterBattle(game,tableSession,dialogOpen,saveSuspended));
export function hatterBattleButtons(button,buttons,swap){return swap?{button:button===0?2:button===2?0:button,buttons:(buttons&~3)|((buttons&1)?2:0)|((buttons&2)?1:0)}:{button,buttons};}
export function mountHatterBattleCursor(enabled,cfg){
 const root=document.documentElement,node=document.createElement('div');node.className='hatter-battle-cursor';node.hidden=true;node.setAttribute('aria-hidden','true');node.innerHTML='<svg viewBox="0 0 24 28"><path d="M3 2L3 23L8.5 18L13 26L17 24L12.5 16L21 15Z" fill="#f4dda3" stroke="#151713" stroke-width="2" stroke-linejoin="round"/></svg>';node.style.width=cfg.cursorSize+'px';document.body.append(node);
 let active=false,point=null,physical=null,forwarding=false,hover=null,picker=null,range=null,inside=false,boardGesture=false;
 const normalize=e=>({x:e.clientX/innerWidth,y:e.clientY/innerHeight});
 function dismissPicker(){picker?.remove();picker=null;}
 function paint(){node.hidden=!active||!inside;if(!point)return;node.style.transform=`translate(${point.x*innerWidth}px,${point.y*innerHeight}px)`;node.dataset.x=String(point.x);node.dataset.y=String(point.y);}
 function update(){const next=enabled();if(next!==active){active=next;root.classList.toggle('hatter-battle-pointer-active',active);if(active)point=physical?{...physical}:{x:.5,y:.5};else{point=null;range=null;dismissPicker();hover?.classList.remove('hatter-pointer-hover');hover=null;}}paint();}
 function targetAt(){return point?document.elementFromPoint(Math.min(innerWidth-1,point.x*innerWidth),Math.min(innerHeight-1,point.y*innerHeight)):null;}
 function hoverAt(target){const next=target?.closest('button,input,select,a,[role="tab"]');if(next===hover)return;hover?.classList.remove('hatter-pointer-hover');hover=next;hover?.classList.add('hatter-pointer-hover');}
 function dispatch(target,event){if(!target)return false;forwarding=true;try{return target.dispatchEvent(event);}finally{forwarding=false;}}
 const options=(e,boardInput=false)=>({...hatterBattleButtons(e.button,e.buttons,cfg.swapBoardButtons&&boardInput),bubbles:true,cancelable:true,composed:true,view:window,clientX:Math.min(innerWidth-1,point.x*innerWidth),clientY:Math.min(innerHeight-1,point.y*innerHeight),detail:e.detail,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,altKey:e.altKey,metaKey:e.metaKey});
 function setRange(input,commit=false){const r=input.getBoundingClientRect(),min=Number(input.min||0),max=Number(input.max||100),step=input.step==='any'?0:Number(input.step||1);let value=min+Math.max(0,Math.min(1,(point.x*innerWidth-r.left)/r.width))*(max-min);if(step)value=min+Math.round((value-min)/step)*step;input.value=String(Math.max(min,Math.min(max,value)));input.dispatchEvent(new Event(commit?'change':'input',{bubbles:true}));}
 function showSelect(select){dismissPicker();const r=select.getBoundingClientRect();picker=document.createElement('div');picker.className='hatter-pointer-picker';picker.setAttribute('role','listbox');picker.setAttribute('aria-label',select.getAttribute('aria-label')||'Choose an option');picker.style.left=Math.max(4,Math.min(innerWidth-Math.max(180,r.width)-4,r.left))+'px';picker.style.top=Math.max(4,Math.min(innerHeight-180,r.bottom))+'px';picker.style.minWidth=Math.max(180,r.width)+'px';for(const option of select.options){const button=document.createElement('button');button.type='button';button.setAttribute('role','option');button.setAttribute('aria-selected',String(option.selected));button.textContent=option.textContent;button.disabled=option.disabled;button.onclick=()=>{select.value=option.value;dismissPicker();select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));};picker.append(button);}document.body.append(picker);}
 function intercept(e){
  if(forwarding||!e.isTrusted)return;
  if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents){inside=false;paint();return;}
  if((e.type==='click'||e.type==='dblclick')&&e.detail===0)return;
  inside=true;const now=normalize(e),old=physical;physical=now;update();if(!active)return;
  if(e.type==='pointermove'&&old){point=reverseCursor(point,cfg.reverseX?now.x-old.x:old.x-now.x,cfg.reverseY?now.y-old.y:old.y-now.y);paint();}
  const hit=targetAt();if(!hit)return;hoverAt(hit);e.preventDefault();e.stopImmediatePropagation();
  if(e.type==='pointerdown')boardGesture=!!hit.closest('.board');const boardInput=boardGesture||!!hit.closest('.board');if(cfg.swapBoardButtons&&boardInput&&['click','dblclick','contextmenu'].includes(e.type))return;
  if(e.type==='wheel'){const wheel=new WheelEvent('wheel',{...options(e),deltaX:e.deltaX,deltaY:e.deltaY,deltaZ:e.deltaZ,deltaMode:e.deltaMode});if(dispatch(hit,wheel)){let scroll=hit;while(scroll&&scroll!==document.body){const style=getComputedStyle(scroll);if(/auto|scroll/.test(style.overflowY)&&scroll.scrollHeight>scroll.clientHeight)break;scroll=scroll.parentElement;}const scale=e.deltaMode===1?cfg.scrollLinePixels:e.deltaMode===2?innerHeight:1;(scroll||document.scrollingElement).scrollBy({top:e.deltaY*scale,left:e.deltaX*scale});}return;}
  if(e.type==='pointerdown'){if(picker&&!picker.contains(hit))dismissPicker();hit.closest('input,textarea,select,button,a,[tabindex]')?.focus({preventScroll:true});range=hit.closest('input[type="range"]');if(range)setRange(range);}
  if(e.type==='pointermove'&&range)setRange(range);
  if(e.type==='pointerup'&&range){setRange(range,true);range=null;}
  const select=hit.closest('select');if(e.type==='click'&&select){if(picker)dismissPicker();else showSelect(select);return;}
  const captured=e.type.startsWith('pointer')&&e.target.hasPointerCapture?.(e.pointerId),target=captured?e.target:hit;
  const event=e.type.startsWith('pointer')?new PointerEvent(e.type,{...options(e,boardInput),pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,pressure:e.pressure}):new MouseEvent(e.type,options(e,boardInput));dispatch(target,event);if(e.type==='pointerup'){if(cfg.swapBoardButtons&&boardGesture&&e.button===2)dispatch(targetAt(),new MouseEvent('click',{...options(e),button:0,buttons:0,detail:1}));boardGesture=false;}if(e.type==='pointercancel')boardGesture=false;update();
 }
 const types=['pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','click','dblclick','contextmenu','wheel'];for(const type of types)document.addEventListener(type,intercept,{capture:true,passive:false});
 const leave=e=>{if(!e.relatedTarget){inside=false;physical=null;paint();}};document.addEventListener('pointerout',leave);window.addEventListener('blur',()=>{inside=false;physical=null;paint();});const escape=e=>{if(e.key==='Escape'&&picker){e.preventDefault();e.stopImmediatePropagation();dismissPicker();}};document.addEventListener('keydown',escape,true);
 return {update,disconnect(){for(const type of types)document.removeEventListener(type,intercept,true);document.removeEventListener('pointerout',leave);document.removeEventListener('keydown',escape,true);dismissPicker();node.remove();root.classList.remove('hatter-battle-pointer-active');}};
}
