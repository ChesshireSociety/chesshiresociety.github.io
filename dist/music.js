export const MUSIC_VOLUME_KEY='chesshire-music-volume';
export function musicContextAllowed({room,atTable,opponent,transforming=false,saveSuspended=false}){
  return !transforming&&!saveSuspended&&((atTable&&opponent==='dealer')||(room==='hall'&&(!atTable||['meridian','hatter','mittens','delver'].includes(opponent)))||(['cinder','vesper','aurelia','orrin','ravel','oriel','nix','bastion'].includes(room)&&(!atTable||opponent===room)));
}
export function musicTrackForContext(rows,context){return rows.find(row=>row.phase===(context.atTable&&context.opponent==='dealer'?'dealer':context.atTable&&context.opponent==='delver'&&context.matchActive!==false?'pavlov':context.atTable&&context.opponent==='mittens'&&context.matchActive!==false?'maverick':context.room==='cinder'?'knight':context.room==='vesper'?'bishop':context.room==='aurelia'?'queen':context.room==='orrin'?'rook':context.room==='ravel'?'bard':context.room==='oriel'?'sorcerer':context.room==='nix'?'assassin':context.room==='bastion'?'guard':context.meridianDefeated?'hatter':'meridian'))||rows[0];}
export class LobbyMusic {
  constructor(rows,storage=localStorage){
    this.rows=Array.isArray(rows)?rows:[rows];const row=this.rows[0];this.track=row;this.generation=0;this.ducked=false;this.duckTimer=null;
    this.storage=storage;this.armed=false;this.wanted=false;this.muted=false;this.pending=false;
    let saved;try{saved=storage.getItem(MUSIC_VOLUME_KEY);}catch{}
    const volume=saved===null||saved===undefined?row.defaultVolume:Number(saved);
    this.volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):row.defaultVolume;
    this.audio=new Audio(row.file);this.audio.id='lobbyMusic';this.audio.loop=row.loop;this.audio.preload='metadata';this.audio.hidden=true;this.audio.volume=this.volume;document.body.append(this.audio);
  }
  applyVolume(){this.audio.volume=this.volume*(this.track.gain??1)*(this.ducked?0.4:1);}
  duck(){this.ducked=true;this.applyVolume();clearTimeout(this.duckTimer);this.duckTimer=setTimeout(()=>{this.ducked=false;this.applyVolume();},500);}
  setVolume(value){this.volume=Math.max(0,Math.min(1,Number(value)||0));this.applyVolume();try{this.storage.setItem(MUSIC_VOLUME_KEY,String(this.volume));}catch{}this.sync();}
  setMuted(muted){this.muted=muted;this.sync();}
  setContext(context){const track=musicTrackForContext(this.rows,context);if(track.id!==this.track.id){this.generation++;this.audio.pause();this.pending=false;this.track=track;this.audio.src=track.file;this.audio.loop=track.loop;this.audio.load();}this.applyVolume();this.wanted=musicContextAllowed(context);this.sync();}
  arm(){this.armed=true;this.sync();}
  sync(){
    const playing=this.armed&&this.wanted&&!this.muted&&this.volume>0;
    if(!playing){this.audio.pause();return;}
    if(!this.audio.paused||this.pending)return;this.pending=true;const generation=this.generation;
    this.audio.play().then(()=>{if(generation===this.generation&&(!this.wanted||this.muted||this.volume===0))this.audio.pause();}).catch(()=>{}).finally(()=>{if(generation===this.generation)this.pending=false;});
  }
}
