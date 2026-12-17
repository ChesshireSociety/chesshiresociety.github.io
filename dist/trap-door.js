import {threeStep} from './three-board.js';
import {hasType} from './piece-traits.js';

export const trapDoorEnabled=g=>g.hasVariant?g.hasVariant('trapdoor'):!!g.setup?.variants?.includes('trapdoor');
export function initTrapDoor(g,rule={interval:12}){
 if(!trapDoorEnabled(g))return;
 const mask=g.mask||Array(64).fill(true),n=g.layout?.size||8,three=g.layout?.kind==='three-sector';
 const neighbors=i=>three?[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>threeStep(i,x,y).map(s=>s.to)):[[i%n>0?i-1:-1],[i%n<n-1?i+1:-1],[i>=n?i-n:-1],[i<n*(n-1)?i+n:-1]];
 const layers=mask.map((on,i)=>on&&neighbors(i).some(a=>!a.length||a.every(j=>!mask[j]))?0:-1);
 for(let ring=0;layers.some((v,i)=>mask[i]&&v<0);ring++){
  let changed=false;for(let i=0;i<mask.length;i++)if(mask[i]&&layers[i]<0&&neighbors(i).some(a=>a.some(j=>layers[j]===ring))){layers[i]=ring+1;changed=true;}if(!changed)break;
 }
 g.trapDoor={interval:rule.interval||12,rounds:0,ring:0,played:[],turnPlayed:false,layers};
}
export const trapDoorActive=(g,i)=>!g.trapDoor||g.trapDoor.layers[i]>=g.trapDoor.ring;
export const trapDoorRemaining=g=>g.trapDoor?g.trapDoor.interval-g.trapDoor.rounds%g.trapDoor.interval:null;
export const trapDoorBackRank=(g,color)=>color==='w'?(g.trapDoor?.ring||0):7-(g.trapDoor?.ring||0);
export const trapDoorText=g=>g.trapDoor?`Trap Door · ${trapDoorRemaining(g)} full turn${trapDoorRemaining(g)===1?'':'s'} until the next ring falls`:'';
export function trapDoorMoveAllowed(g,m){return !g.trapDoor||[m.drop?undefined:m.from,m.to,m.portal,m.via,m.rookTo,m.castle,m.pursuit?.to,...(m.checkerPath||[]).flatMap(h=>[h.from,h.to,h.over??h.checkerOver]),...(m.placements||[]).map(p=>p.to)].filter(Number.isInteger).every(i=>trapDoorActive(g,i));}
export function finishTrapDoorTurn(g,actor,played=true){
 const state=g.trapDoor;if(!state||g.result||!played)return;
 const armies=g.seats?g.seats.filter(s=>s.alive).map(s=>s.c):['w','b'];
 if(!state.played.includes(actor))state.played.push(actor);
 if(!armies.every(c=>state.played.includes(c)))return;
 state.played=[];state.rounds++;if(state.rounds%state.interval)return;
 const ring=state.ring++,lost=[];
 for(const [plane,board] of [g.board,g.mirror].entries())board.forEach((p,i)=>{if(state.layers[i]===ring&&p){lost.push({...p,square:i,plane});if(g.captures)g.captures[g.enemy(p.c)].push({t:p.t,c:p.c,ply:g.ply,reason:'trap-door'});board[i]=null;}});
 state.lastCollapse={round:state.rounds,ring,pieces:lost};
 if(g.kingStarts){state.homes||={...g.kingStarts};for(const c of ['w','b'])g.kingStarts[c]=state.homes[c]%8+8*(c==='w'?7-state.ring:state.ring);}
 const settle=()=>{
  if(g.seats){for(const seat of g.seats.filter(s=>s.alive))if(g.royalTargets[seat.c]?![...g.board,...g.mirror].some(p=>p?.c===seat.c&&hasType(p,'k')):![...g.board,...g.mirror].some(p=>p?.c===seat.c))g.remove(seat.c);g.eliminate();}
  else {const dead=armies.filter(c=>g.sandbox&&g.royalTargets?.[c]===false?![...g.board,...g.mirror].some(p=>p?.c===c):![...g.board,...g.mirror].some(p=>p?.c===c&&hasType(p,'k')));if(dead.length&&!g.result)g.result={winner:dead.length===armies.length?null:g.enemy(dead[0]),kind:'Trap Door'};}
 };settle();if(g.result)return;
 // The freshly exposed back rank promotes immediately, using this match's legal choices.
 for(const plane of [0,1]){
  if(g.seats){for(let i=0;i<g.board.length;i++)if(trapDoorActive(g,i))g.promoteOnSquare?.(i,plane);}
  else {if(g.plane!==plane)g.swapPlanes();for(let i=0;i<64;i++)if(trapDoorActive(g,i))g.promoteOnSquare?.(i);}
 }
 if(!g.seats&&g.plane!==0)g.swapPlanes();
 settle();
 if(!g.seats&&!g.result&&!g.orthodox&&!g.captureKingMode()&&(!g.sandbox||g.sandboxUsurpation)){
  const winners=['w','b'].filter(c=>g.board[g.kingStarts[g.enemy(c)]]?.c===c&&hasType(g.board[g.kingStarts[g.enemy(c)]],'k'));
  if(winners.length)g.result={winner:winners.length===1?winners[0]:null,kind:'Usurpation'};
 }
}
// King survival outweighs material and personality; urgency rises before a collapse.
export function trapDoorEvaluation(g,perspective){
 const s=g.trapDoor;if(!s||g.result)return 0;let value=0;const remaining=trapDoorRemaining(g);
 for(const board of [g.board,g.mirror])board.forEach((p,i)=>{if(!p)return;const distance=s.layers[i]-s.ring,sign=p.c===perspective?1:-1,king=hasType(p,'k'),weight=king?6000:Math.min(900,g.defs?.[p.t]?.value||300);if(distance===0)value-=sign*weight*(1+8/(remaining+1));else if(king)value+=sign*Math.min(2,distance)*100;});return value;
}
export function trapDoorPolicy(g,legal){
 if(!g.trapDoor||!legal.length)return legal;const actor=g.turn,rows=legal.map(move=>{const child=g.copy();child.apply(move);if(child.hasVariant('dice')&&!child.dice.length)child.passVariantTurn(false);const loss=child.result&&child.result.winner!==actor;return {move,child,loss};}),safe=rows.filter(r=>!r.loss);return safe.length?safe.map(r=>r.move):legal;
}
