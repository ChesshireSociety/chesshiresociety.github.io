import {hasType} from './piece-traits.js';
import {hasVariant} from './trial-rules.js?v=signature-promotions-1';
export const STANDARD_BACK_RANK=Object.freeze(['r','n','b','q','k','b','n','r']);
const layouts=[];
// 4 bishop files of each color, 6 queen files, and 10 knight pairs = 960 layouts.
for(const dark of [0,2,4,6])for(const light of [1,3,5,7])for(let queen=0;queen<6;queen++)for(let a=0;a<5;a++)for(let b=a+1;b<5;b++){
  const rank=Array(8).fill(null);rank[dark]='b';rank[light]='b';let free=rank.flatMap((p,i)=>p===null?[i]:[]);rank[free[queen]]='q';free=rank.flatMap((p,i)=>p===null?[i]:[]);rank[free[a]]='n';rank[free[b]]='n';free=rank.flatMap((p,i)=>p===null?[i]:[]);free.forEach((file,i)=>rank[file]=['r','k','r'][i]);layouts.push(Object.freeze(rank));
}
export const CHESS960_LAYOUTS=Object.freeze(layouts);
export function nextHostSetup(state,host,random=Math.random){
  const history=state.hostLayouts||{},excluded=new Set([history[host],state.lastHostLayout]);
  const candidates=layouts.flatMap((rank,index)=>excluded.has(index)?[]:[index]);const index=candidates[Math.min(candidates.length-1,Math.floor(random()*candidates.length))];
  state.hostLayouts={...history,[host]:index};state.lastHostLayout=index;
  return {variant:'chess960',backRank:[...layouts[index]]};
}
const path=(from,to)=>Array.from({length:Math.abs(to-from)+1},(_,i)=>from+i*Math.sign(to-from));
const attacked=(game,square,color)=>{if(hasVariant(game,'fog')||hasVariant(game,'alice')&&game.mirror[square])return false;if(hasVariant(game,'atomic')){const view=game.copy();view.board[square]={t:'k',c:color};return view.checked(color);}return game.board.some((p,i)=>p&&p.c!==color&&game.attacks(i,square));};
export function castleMoves(game,from){
  const king=game.board[from];if(!king||!hasType(king,'k')||king.moved||king.marked||king.stun===game.ply||game.checked(king.c))return [];
  const home=game.castleHomes[king.c];if(from!==home.king)return [];
  const row=king.c==='w'?56:0,out=[];
  for(const rookFrom of home.rooks){
    const rook=game.board[rookFrom];if(!hasType(rook,'r')||rook.c!==king.c||rook.moved||rook.stun===game.ply)continue;
    const kingSide=rookFrom>from,to=row+(kingSide?6:2),rookTo=row+(kingSide?5:3),kingPath=path(from,to),rookPath=path(rookFrom,rookTo);
    if([...new Set([...kingPath,...rookPath])].some(i=>i!==from&&i!==rookFrom&&game.board[i]))continue;
    const transit=game.copy();transit.board[from]=null;
    if(kingPath.slice(0,-1).some(i=>attacked(transit,i,king.c)))continue;
    const final=game.copy();final.board[from]=null;final.board[rookFrom]=null;final.board[rookTo]=rook;final.board[to]=king;
    if(attacked(final,to,king.c))continue;
    out.push({from,to,castle:rookFrom,rookTo,castleSide:kingSide?'king':'queen'});
  }
  return out;
}
