import {trapDoorPolicy} from './trap-door.js?v=territory-trapdoor-1';
import {hasType} from './piece-traits.js';
// Protect the variant objective before adding any difficulty-specific mistakes.
export function usurpationPolicy(game,legal){
 legal=trapDoorPolicy(game,legal);
  if(game.captureKingMode()||game.sandbox&&game.sandboxUsurpation===false)return {moves:legal,win:null};const root=game.turn;
  const isKingMove=(g,m)=>hasType((m.plane?g.mirror:g.board)[m.from],'k');
  for(const m of legal)if(isKingMove(game,m)&&m.to===game.kingStarts[game.enemy(root)]){const child=game.copy();child.play(m);if(child.result?.winner===root&&child.result.kind==='Usurpation')return {moves:[m],win:m};}
  const target=game.kingStarts[root],enemy=game.enemy(root),opposingKing=[...game.board.map((p,i)=>({p,i})),...game.mirror.map((p,i)=>({p,i}))].find(({p})=>p?.c===enemy&&hasType(p,'k'));if(!opposingKing)return {moves:legal,win:null};const {p,i}=opposingKing,reach=p.marked?2:1;if(Math.max(Math.abs(i%8-target%8),Math.abs((i>>3)-(target>>3)))>reach)return {moves:legal,win:null};
  const safe=legal.filter(m=>{const child=game.copy();child.play(m);if(child.result)return child.result.winner===root;return !child.moves().some(reply=>{if(!isKingMove(child,reply)||reply.to!==child.kingStarts[root])return false;const finish=child.copy();finish.play(reply);return finish.result?.winner===enemy&&finish.result.kind==='Usurpation';});});
  return {moves:safe.length?safe:legal,win:null,defended:safe.length>0&&safe.length<legal.length};
}

export function usurpationEvaluation(game,perspective,policy={proximityWeight:8,dangerWeight:90,endgameMaterial:2000}){if(game.captureKingMode()||game.result||game.sandbox&&game.sandboxUsurpation===false)return 0;const pieces=[...game.board,...game.mirror],material=pieces.filter(p=>p&&!game.militia(p)&&!hasType(p,'k')).reduce((n,p)=>n+game.defs[p.t].value,0);let total=0;for(const c of ['w','b']){const index=pieces.findIndex(p=>p?.c===c&&hasType(p,'k'));if(index<0)continue;const i=index%64,target=game.kingStarts[game.enemy(c)],distance=Math.max(Math.abs(i%8-target%8),Math.abs((i>>3)-(target>>3))),near=Math.max(0,3-distance),bonus=(7-distance)*policy.proximityWeight*(material<=policy.endgameMaterial?2:1)+near*near*policy.dangerWeight;total+=(c===perspective?1:-1)*bonus;}return total;}

// Prove short royal-square threats with the actual rules before consulting a standard engine.
export function royalThreatPolicy(game,legal){
 legal=trapDoorPolicy(game,legal);
 if(game.sandbox&&game.sandboxUsurpation===false)return {moves:legal,win:null};const immediate=usurpationPolicy(game,legal);if(immediate.win||game.captureKingMode())return immediate;
 const root=game.turn,enemy=game.enemy(root);if([...game.board,...game.mirror].filter(Boolean).length<=12||immediate.moves.some(m=>m.promotion))for(const move of immediate.moves){const child=game.copy();child.play(move);if(child.result?.winner===root)return {...immediate,moves:[move],win:move,terminalKind:child.result.kind};}const target=game.kingStarts[root],distance=i=>Math.max(Math.abs(i%8-target%8),Math.abs((i>>3)-(target>>3))),king=game.board.findIndex(p=>p?.c===enemy&&hasType(p,'k'));
 if(king<0||distance(king)>2||game.trialVariant!=='none')return immediate;
 const winsNext=g=>g.moves().some(m=>{if(!hasType(g.board[m.from],'k')||m.to!==target)return false;const c=g.copy();c.play(m);return c.result?.winner===enemy&&c.result.kind==='Usurpation';});
 const safe=immediate.moves.filter(move=>{const child=game.copy();child.play(move);if(child.result)return child.result.winner===root;
  for(const reply of child.moves()){if(!hasType(child.board[reply.from],'k')||distance(reply.to)>1)continue;const attack=child.copy();attack.play(reply);if(attack.result){if(attack.result.winner===enemy)return false;continue;}const escapes=attack.moves().some(answer=>{const after=attack.copy();after.play(answer);return after.result?after.result.winner===root:!winsNext(after);});if(!escapes)return false;}
  return true;
 });return {...immediate,moves:safe.length?safe:immediate.moves,royalProof:true};
}
