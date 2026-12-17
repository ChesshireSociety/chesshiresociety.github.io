import {territoryEvaluation} from './territory.js?v=territory-trapdoor-1';
import {trapDoorEvaluation} from './trap-door.js?v=territory-trapdoor-1';
import {movePiece,reserveValue} from './capture-deploy.js?v=territory-trapdoor-1';
import {hasType} from './piece-traits.js';
import {hasVariant} from './trial-rules.js?v=territory-trapdoor-1';
import {usurpationPolicy,usurpationEvaluation} from './ai-objectives.js?v=territory-trapdoor-1';
import {chooseLegendaryMove} from './legendary-ai.js?v=territory-trapdoor-1';
export function evaluatePosition(game,perspective,aggression=1.12,style={}){let total=evaluateSingleBoard(game,perspective,aggression,style);if(hasVariant(game,'alice')&&!game.result){const other=game.copy();other.swapPlanes();total+=evaluateSingleBoard(other,perspective,aggression,style);}return territoryEvaluation(game,perspective)+trapDoorEvaluation(game,perspective)+total+reserveValue(game,perspective)+usurpationEvaluation(game,perspective,style.usurpation);}
const DEFAULT={id:'adept',maxDepth:3,nodeBudget:2600,timeMs:950,noise:12,aggression:1.12};
const WIN=1000000;
// Geometric pressure is an inexpensive safety estimate, not a second legal-move search.
function pressure(game,index,color){return game.board.reduce((n,p,i)=>n+(p&&p.c===color&&game.attacks(i,index)?1:0),0);}
function threatened(game,index){const target=game.board[index];if(!target)return false;if(hasVariant(game,'alice')&&game.mirror[index])return false;return game.board.some((p,i)=>p&&p.c!==target.c&&game.canCapture(p,target)&&game.attacks(i,index)&&(!hasVariant(game,'atomic')||p.t!=='k'));}
export function trialActivity(game,move,child,policy,color){
  if(!policy)return 0;const source=(move.plane?game.mirror:game.board)[move.from];if(source?.t!==policy.piece||source.c!==color)return 0;
  const view=child.copy();if(hasVariant(child,'alice')&&view.plane!==(child.last?.plane??0))view.swapPlanes();const to=child.last?.to??move.to,p=view.board[to];
  return p?.c===color&&p.t===policy.piece&&!threatened(view,to)?policy.activityBonus:0;
}
export function pickImpreciseChoice(scored,cfg,random=Math.random){
  if(!scored.length)return null;const sorted=[...scored].sort((a,b)=>b.score-a.score),best=sorted[0];
  if(!cfg.mistakeChance||random()>=cfg.mistakeChance)return best;
  const ordinary=sorted.filter(row=>Math.abs(row.score)<WIN-1000),anchor=cfg.overlookMate&&best.score>WIN-1000&&ordinary.length?ordinary[0]:best;
  const alternatives=ordinary.filter(row=>row!==best&&row.score>=anchor.score-cfg.mistakeWindow);
  return alternatives.length?alternatives[Math.min(alternatives.length-1,Math.floor(random()*alternatives.length))]:best;
}
function evaluateSingleBoard(game,perspective,aggression=1.12,style={}){
  if(game.result)return game.result.winner==null?0:game.result.winner===perspective?WIN:-WIN;
  let total=0;const kings={w:game.board.findIndex(p=>p?.c==='w'&&p.t==='k'),b:game.board.findIndex(p=>p?.c==='b'&&p.t==='k')};
  game.board.forEach((p,i)=>{
    if(!p||p.t==='v')return;const sign=p.c===perspective?1:-1,x=i%8,y=i>>3,advance=p.c==='w'?6-y:y-1;
    let value=game.defs[p.t].value*(p.t==='k'?1:(style.exchange??1));const centrality=7-(Math.abs(x-3.5)+Math.abs(y-3.5));
    if(game.hasVariant('hill')&&hasType(p,'k'))value+=(3.5-Math.max(Math.abs(x-3.5),Math.abs(y-3.5)))*140;
    if(p.t!=='k')value+=centrality*5*(style.development??1);
    if(game.militia(p))value+=Math.max(0,advance)*13*(style.pawnAdvance??1);
    if(p.t==='n'||p.t==='b')value+=Math.max(0,p.c==='w'?7-y:y)*5;
    if(p.stun===game.ply)value-=25;
    if(p.marked)value-=260*(style.specialty==='a'?1.8:1);
    if(p.t===style.specialty)value+=22;
    if(p.c===perspective&&p.t===style.focusPiece){value+=game.defs[p.t].value*(style.focusRetention??0);value+=Math.min(3,pressure(game,i,p.c))*(style.focusDefender??0);if(threatened(game,i))value-=game.defs[p.t].value*(style.focusThreat??0);}
    if(['n','b','r','q'].includes(p.t))value+=game.pseudo(i,true).length*1.4*(style.mobility??1);
    if(p.t==='k'){if(game.checked(p.c))value-=45*(style.safety??1);const protectors=game.board.filter((v,j)=>v&&v.c===p.c&&v.t!=='k'&&Math.abs(j%8-x)<=1&&Math.abs((j>>3)-y)<=1).length;value+=protectors*5*(style.safety??1);}
    if(p.t==='g'&&style.specialty==='g'&&game.board.filter(v=>v?.c===p.c&&v.t==='g').length===2)value+=38;
    if(p.t==='s'&&style.specialty==='s'&&game.board.filter(v=>v?.c===p.c&&v.t==='s').length===2)value+=35;
    const enemy=game.enemy(p.c),king=kings[enemy];
    if(king>=0&&p.t!=='k'){
      const distance=Math.abs(x-king%8)+Math.abs(y-(king>>3));value+=Math.max(0,8-distance)*4*aggression;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const a=king%8+dx,b=(king>>3)+dy;if(a>=0&&a<8&&b>=0&&b<8&&game.attacks(i,b*8+a))value+=(dx||dy?7:32)*aggression;}
    }
    if(p.t==='k'&&game.board.filter(v=>v&&v.t!=='k'&&!game.militia(v)).length<=4)value+=Math.max(0,p.c==='w'?7-y:y)*9;
    total+=sign*value;
  });return total;
}
function priority(g,m){const position=m.plane?g.mirror:g.board,p=movePiece(g,m),victim=position[g.captureSquare(m)];const forward=m.drop?0:p.c==='w'?(m.from>>3)-(m.to>>3):(m.to>>3)-(m.from>>3);return (victim?g.defs[victim.t].value*10-g.defs[p.t].value:0)+(m.portal!=null?35:0)+forward*7+(7-Math.abs(m.to%8-3.5))*3;}
function ordered(g,moves,preferred){return moves.sort((a,b)=>(preferred&&b.from===preferred.from&&b.to===preferred.to?100000:0)+priority(g,b)-(preferred&&a.from===preferred.from&&a.to===preferred.to?100000:0)-priority(g,a));}
// Iterative deepening keeps the last fully completed iteration under a strict budget.
export function chooseHatterMove(game,options={}){
  const cfg={...DEFAULT,...options},started=performance.now(),root=game.turn,allowed=cfg.rootMoves?new Set(cfg.rootMoves.map(m=>JSON.stringify(m))):null;
  let legal=ordered(game,game.moves().filter(m=>!allowed||allowed.has(JSON.stringify(m))));const objective=usurpationPolicy(game,legal);if(!cfg.rankChoice)legal=objective.moves;
  if(objective.win&&!cfg.rankChoice)return {move:objective.win,depth:1,nodes:legal.length,profile:cfg.id,score:WIN-1,elapsedMs:performance.now()-started,objective:'Usurpation',selection:{completeRoot:true,rootCount:legal.length,selectedScore:WIN-1,maxScore:WIN-1,depth:1,provenOutcome:'Usurpation'}};
  if(!legal.length)return {move:null,depth:0,nodes:0,profile:cfg.id};
  if(cfg.id==='legendary'||cfg.rankChoice)return chooseLegendaryMove(game,{...cfg,rootMoves:legal},{evaluatePosition,trialActivity});
  const deadline=started+cfg.timeMs;let nodes=0,completedDepth=0,best=legal[0],bestScore=-Infinity;
  let completedScores=[];const aborted=Symbol('search-budget');const jitter=new Map(legal.map(m=>[JSON.stringify(m),(Math.random()-.5)*cfg.noise]));
  function visit(g,depth,alpha,beta,ply){
    if(++nodes>cfg.nodeBudget||performance.now()>deadline)throw aborted;
    if(g.result)return (g.result.winner==null?0:g.result.winner===root?WIN-ply:-WIN+ply);
    if(depth===0)return evaluatePosition(g,root,cfg.aggression,cfg.style);
    const moves=ordered(g,g.moves());if(!moves.length)return g.turn===root?-WIN+ply:WIN-ply;
    const maximizing=g.turn===root;let value=maximizing?-Infinity:Infinity;
    for(const move of moves){const child=g.copy();child.play(move);const score=visit(child,depth-1,alpha,beta,ply+1);
      if(maximizing){value=Math.max(value,score);alpha=Math.max(alpha,value);}else{value=Math.min(value,score);beta=Math.min(beta,value);}if(beta<=alpha)break;
    }return value;
  }
  for(let depth=1;depth<=cfg.maxDepth;depth++){
    let iterationBest=best,iterationScore=-Infinity;let alpha=-Infinity;const scores=[];
    try{for(const move of ordered(game,[...legal],best)){
      const child=game.copy();child.play(move);let score=visit(child,depth-1,cfg.mistakeChance?-Infinity:alpha,Infinity,1);score+=trialActivity(game,move,child,cfg.trialFocus,root);score+=jitter.get(JSON.stringify(move))||0;scores.push({move,score});
      if(score>iterationScore){iterationScore=score;iterationBest=move;}alpha=Math.max(alpha,score-cfg.noise);
    }}catch(e){if(e!==aborted)throw e;break;}
    best=iterationBest;bestScore=iterationScore;completedScores=scores;completedDepth=depth;if(bestScore>WIN-1000)break;
  }
  const choice=pickImpreciseChoice(completedScores,cfg);if(choice){best=choice.move;bestScore=choice.score;}
  return {move:best,depth:completedDepth,nodes,score:Number.isFinite(bestScore)?bestScore:0,profile:cfg.id,elapsedMs:performance.now()-started};
}
