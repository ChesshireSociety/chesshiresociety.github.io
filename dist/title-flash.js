export const isTitleFlashPassword=(password,cfg)=>(cfg.aliases||[cfg.password]).includes(password.trim().toLowerCase());
// A new title-screen instance gets a fresh gate; power cycling does not reset it.
export function titleFlashGate(){let used=false;return {get used(){return used;},consume(){if(used)return false;used=true;return true;}};}
export function mountTitleFlash(root,cfg,canShow=()=>true){
 const gate=titleFlashGate(),overlay=document.createElement('div'),image=new Image();let busy=false;
 overlay.id='nightskyFlash';overlay.hidden=true;overlay.setAttribute('role','img');overlay.setAttribute('aria-label','A fleeting Chesshire puzzle');image.alt='';image.src=cfg.file;image.draggable=false;overlay.append(image);document.body.append(overlay);
 const ready=image.decode().then(()=>true,()=>false);
 return {password:cfg.password,matches:password=>isTitleFlashPassword(password,cfg),get busy(){return busy;},async showOnce(){
  if(gate.used||busy||!canShow())return false;busy=true;
  try{if(!await ready)return false;if(!gate.consume())return false;root.inert=true;overlay.hidden=false;const animation=overlay.animate([{opacity:1},{opacity:0}],{duration:cfg.durationMs,easing:'steps(1,end)',fill:'forwards'});await animation.finished;overlay.hidden=true;animation.cancel();return true;}
  finally{overlay.hidden=true;root.inert=false;busy=false;}
 },remove(){overlay.remove();}};
}
