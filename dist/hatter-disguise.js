import {isHatterBoss,hatterIllusionActive} from './hatter-reveals.js?v=signature-promotions-1';
import {hasVariant,fogVisibility} from './trial-rules.js?v=signature-promotions-1';
import {playerSide,opponentSide} from './match-sides.js?v=signature-promotions-1';
const slot=(g,p)=>p.plane?g.mirror[p.index]:g.board[p.index];
const active=(g,cfg)=>!!cfg&&(!isHatterBoss(g)||hatterIllusionActive(g,'disguise'))&&(g.sandbox?hasVariant(g,'hatter'):g.opponent?.id===cfg.opponent)&&!g.result&&(!cfg.playerTurnOnly||g.turn===playerSide(g));
export function syncHatterDisguise(game,cfg,random=Math.random){
 if(!active(game,cfg)){if(game.hatterDisguise){game.hatterDisguise=null;return true;}return false;}
 const visible=hasVariant(game,'fog')?[fogVisibility(game,playerSide(game),0),fogVisibility(game,playerSide(game),1)]:null;
 const pieces=[];for(const [plane,board]of [game.board,game.mirror].entries())board.forEach((p,index)=>{if(p?.c===opponentSide(game)&&(!visible||visible[plane].has(index)))pieces.push({plane,index,type:p.t});});
 const size=Math.min(cfg.pieces,cfg.differentTypes?new Set(pieces.map(p=>p.type)).size:pieces.length),previous=game.hatterDisguise;
 const membersValid=size>=2&&Array.isArray(previous?.pair)&&previous.pair.length===size&&previous.pair.every(p=>{if(!p||![0,1].includes(p.plane)||!Number.isInteger(p.index)||p.index<0||p.index>=64)return false;const piece=slot(game,p);return piece?.c===opponentSide(game)&&piece.t===p.type&&(!visible||visible[p.plane].has(p.index));});
 const valid=membersValid&&previous.ply===game.ply&&previous.side===playerSide(game)&&new Set(previous.pair.map(p=>p.plane+':'+p.index)).size===size&&(!cfg.differentTypes||new Set(previous.pair.map(p=>p.type)).size===size);if(valid)return false;
 const selected=[];let candidates=[...pieces];while(selected.length<size&&size>=2){const at=Math.min(candidates.length-1,Math.max(0,Math.floor(random()*candidates.length))),p=candidates[at];selected.push(p);candidates=candidates.filter(v=>cfg.differentTypes?v.type!==p.type:v!==p);}
 const pair=selected.length>=2?selected:null;game.hatterDisguise=pair?{ply:game.ply,side:playerSide(game),pair}:null;return !!previous||!!pair;
}
export function apparentPieceType(game,index,plane,cfg){const real=(plane?game.mirror:game.board)[index];if(!real)return null;if(!active(game,cfg)||real.c!==opponentSide(game))return real.t;const mask=game.hatterDisguise;if(mask?.ply!==game.ply||mask.side!==playerSide(game)||!Array.isArray(mask.pair)||mask.pair.length<2)return real.t;const member=mask.pair.findIndex(p=>p.index===index&&p.plane===plane);return member<0?real.t:mask.pair[(member+1)%mask.pair.length].type;}
