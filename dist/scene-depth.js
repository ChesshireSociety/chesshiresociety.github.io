import {visibleDoors,canOpenDoor} from './campaign.js?v=hatter-check-recovery-3';
import {groundPosition} from './sprite-motion.js';
export function sceneDepthLayers(sheets,state,motion){
 const cfg=sheets.sceneDepth[0],layers=[],addDoor=(row,paletteId,opened,locked,earned=false)=>layers.push({id:'door-'+row.id,kind:'door',row,paletteId,opened,locked,earned,foot:(row.y+cfg.doorFootRows)*cfg.tileSize});
 for(const q of visibleDoors(sheets,state))addDoor(q,q.opponent,state.solvedDoors.includes(q.id),!canOpenDoor(sheets,state,q),state.earned.includes(q.reward));
 if(state.room==='hall')addDoor(sheets.lodgeExits[0],null,state.hatterDefeated,!state.hatterDefeated);else addDoor({id:'return',name:'Return',x:cfg.returnX,y:cfg.returnY},null,true,false);
 for(const row of sheets.propArt)if(state.room==='hall'||row.id==='table')layers.push({id:row.id,kind:'prop',row,foot:row.foot});
 if(state.room==='hall'&&state.catPresent!==false){const kitten=sheets.mittensChallenge[0];layers.push({id:'mittens',kind:'mittens',x:(kitten.x+.5)*cfg.tileSize,foot:(kitten.y+1)*cfg.tileSize});}
 if(state.room==='hall'&&state.hatterDefeated){const dog=sheets.delverChallenge[0];layers.push({id:'delver',kind:'delver',x:(dog.x+.5)*cfg.tileSize,foot:(dog.y+1)*cfg.tileSize});}
 layers.push({id:'resident',kind:'resident',x:cfg.residentX,foot:cfg.residentFoot});
 if(motion)layers.push({id:'player',kind:'player',foot:groundPosition(motion).y});
 return layers.sort((a,b)=>a.foot-b.foot||(cfg.tiePolicy==='player-in-front'?(Number(a.id==='player')-Number(b.id==='player')):0));
}
