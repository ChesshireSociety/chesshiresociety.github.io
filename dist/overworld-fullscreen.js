export function mountOverworldFullscreen(button,labels,onError){
 const root=document.documentElement;
 function sync(){const active=document.fullscreenElement===root;document.body.classList.toggle('overworld-fullscreen',active);button.textContent=active?labels.exit:labels.enter;button.setAttribute('aria-pressed',String(active));}
 button.disabled=!document.fullscreenEnabled||!root.requestFullscreen;
 if(button.disabled)button.title=labels.unavailable;
 button.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();}catch{onError(labels.failed);}sync();};
 document.addEventListener('fullscreenchange',sync);sync();
 return ()=>document.removeEventListener('fullscreenchange',sync);
}
