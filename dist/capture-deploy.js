import {trapDoorActive} from './trap-door.js?v=territory-trapdoor-1';
import {hasVariant,fogVisibility} from './trial-rules.js?v=territory-trapdoor-1';
import {hasType} from './piece-traits.js';

export function initDeployment(game,sheets,progress,allowSandbox=false){
 const encounter=sheets.captureDeployEncounters?.find(r=>r.id===game.opponent?.id);
 if(!encounter||game.sandbox&&!allowSandbox||game.mittensChallenge||game.delverChallenge)return game;
 game.deployment={...sheets.captureDeployRules[0],...encounter,owner:game.playerColor,unlocked:[...progress.earned],reserve:[],nextId:1,startPly:game.ply,radioactive:[[],[]],closed:false};return game;
}
export function copyDeployment(state){return state?{...state,reserve:state.reserve.map(r=>({...r})),radioactive:state.radioactive.map(r=>[...r])}:state;}
export function closeDeployment(game){if(game.deployment){game.deployment.reserve=[];game.deployment.closed=true;}}
export function movePiece(game,move){return move.drop?{t:move.deployType,c:game.deployment?.owner||game.turn}:(move.plane?game.mirror:game.board)[move.from];}
export function captureForDeployment(game,move){
 const d=game.deployment;if(!d||d.closed||game.ply<d.startPly||game.turn!==d.owner||move.drop||move.castle!=null)return;
 const square=game.captureSquare(move),victim=game.board[square];if(!victim||victim.c===d.owner||d.unlocked.includes(victim.t)||!d.eligible.includes(victim.t)||!d.eligibleTypes.includes(victim.t))return;
 const count=d.paired&&victim.t==='s'?[...game.board,...game.mirror].filter(p=>p?.c===victim.c&&hasType(p,'s')).length:1;
 d.reserve.push({id:d.nextId++,type:victim.t,count,bishopParity:victim.t==='b'?(square%8+(square>>3))%2:null,availablePly:game.ply+1});
}
export function markRadioactive(game,square){const d=game.deployment;if(d?.radioactive&&d.radiation&&!d.closed&&game.ply>=d.startPly){const plane=game.plane||0;if(!d.radioactive[plane].includes(square))d.radioactive[plane].push(square);}}
export function isRadioactive(game,square,plane=0){return !!game.deployment?.radioactive?.[plane]?.includes(square);}
function half(game,square){const d=game.deployment,rank=8-(square>>3);return Number.isInteger(square)&&square>=0&&square<64&&(d.owner==='w'?rank>=d.whiteMinRank&&rank<=d.whiteMaxRank:rank>=d.blackMinRank&&rank<=d.blackMaxRank);}
function fear(game){if(game.captureKingMode())return false;for(const plane of hasVariant(game,'alice')?[0,1]:[game.plane||0]){const view=game.copy();if(view.plane!==plane)view.swapPlanes();const king=view.board.findIndex(p=>p?.c===game.turn&&hasType(p,'k'));if(king>=0&&(!hasVariant(game,'alice')||!view.mirror[king])&&view.board.some((p,i)=>p?.c!==game.turn&&hasType(p,'h')&&view.attacks(i,king)))return true;}return false;}
function available(game,id){const d=game.deployment;return d&&!d.closed&&!game.result&&game.turn===d.owner?d.reserve.find(r=>r.id===id&&r.availablePly<=game.ply):null;}
export function deploymentMove(game,id,placements){const entry=available(game,id);if(!entry||!Array.isArray(placements)||placements.length!==entry.count||![1,2].includes(entry.count))return null;
 if(entry.count===2&&(!hasVariant(game,'alice')||new Set(placements.map(p=>p.plane)).size!==2))return null;
 const visible=hasVariant(game,'fog')?fogVisibility(game,game.turn,0):null;
 for(const p of placements){if(!p||!trapDoorActive(game,p.to)||!half(game,p.to)||!Number.isInteger(p.plane)||!(hasVariant(game,'alice')?[0,1]:[0]).includes(p.plane))return null;
  if(visible&&!visible.has(p.to))return null; // Do not inspect hidden occupancy before visibility.
  if((p.plane?game.mirror:game.board)[p.to]||entry.type==='b'&&(p.to%8+(p.to>>3))%2!==entry.bishopParity||entry.type==='g'&&isRadioactive(game,p.to,p.plane))return null;
 }
 const die=hasVariant(game,'dice')?game.dice.indexOf('p'):-1;if(hasVariant(game,'dice')&&(entry.type!=='c'||die<0))return null;
 const ordered=[...placements].sort((a,b)=>a.plane-b.plane);return {from:-1,to:ordered[0].to,plane:ordered[0].plane,drop:id,deployType:entry.type,placements:ordered.map(p=>({...p})),...(die>=0?{dieIndices:[die]}:{})};
}
export function applyDeployment(game,move){const d=game.deployment,entry=d.reserve.find(r=>r.id===move.drop);for(const p of move.placements)(p.plane?game.mirror:game.board)[p.to]={t:entry.type,c:d.owner,moved:d.dropMoved,marked:false,stun:-1,pursuit:-1,stunTurn:-1,pursuitTurn:-1};d.reserve=d.reserve.filter(r=>r.id!==entry.id);game.ep=null;game.last={from:-1,to:move.to,plane:move.plane,drop:entry.id,placements:move.placements.map(p=>({...p}))};game.ply++;if(hasVariant(game,'dice')){game.dice=game.dice.filter((_,i)=>i!==move.dieIndices[0]);}else game.turn=game.enemy(d.owner);}
export function legalDeployment(game,move,skipFear=false){const candidate=deploymentMove(game,move.drop,move.placements);if(!candidate||candidate.deployType!==move.deployType||!skipFear&&fear(game))return null;const view=game.copy();applyDeployment(view,candidate);return view.checked(game.turn)?null:candidate;}
export function deploymentMoves(game){const d=game.deployment;if(!d||d.closed||game.result||game.turn!==d.owner||!d.reserve.length||fear(game))return [];
 const result=[];for(const entry of d.reserve){const first=[];for(let to=0;to<64;to++){const placements=entry.count===2?[{plane:0,to},{plane:1,to:0}]:[{plane:0,to}];if(entry.count===1){const m=deploymentMove(game,entry.id,placements);if(m&&legalDeployment(game,m,true))result.push(m);}else if(half(game,to)&&!game.board[to])first.push(to);}
  if(entry.count===2)for(const a of first)for(let b=0;b<64;b++){const m=deploymentMove(game,entry.id,[{plane:0,to:a},{plane:1,to:b}]);if(m&&legalDeployment(game,m,true))result.push(m);}
 }return result;
}
export function reserveValue(game,perspective){const d=game.deployment;return !d||d.closed?0:d.reserve.reduce((sum,r)=>sum+(game.defs[r.type]?.value||0)*r.count,0)*d.reserveValueScale*(d.owner===perspective?1:-1);}
