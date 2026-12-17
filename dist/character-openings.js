import {hasVariant,fogVisibility} from './trial-rules.js?v=territory-trapdoor-1';

const square=text=>'abcdefgh'.indexOf(text[0])+(8-Number(text[1]))*8;
const planMove=notation=>{const [piece,text]=notation.split(':');return text==='OO'?{piece,castle:'king'}:{piece,from:square(text.slice(0,2)),to:square(text.slice(2))};};
const boards=g=>[g.board,g.mirror];
const count=(g,color)=>boards(g).flat().filter(p=>p?.c===color).length;
const army=(g,color)=>[...new Set(boards(g).flat().filter(p=>p?.c===color).map(p=>p.t))].sort().join('');

export function openingPieceIsFresh(game,move,moves,rule){
  if(moves>=rule.distinctPiecesFirstMoves)return true;
  const board=move.plane?game.mirror:game.board;
  return !!board[move.from]&&!board[move.from].moved&&(move.castle==null||!!board[move.castle]&&!board[move.castle].moved);
}

export function assignCharacterOpening(sheets,progress,game){
  const rows=sheets.characterOpenings.filter(r=>r.opponent===game.opponent.id).sort((a,b)=>a.rotation-b.rotation);
  if(!rows.length)return;
  const rotations=progress.openingRotations&&typeof progress.openingRotations==='object'?{...progress.openingRotations}:{};
  const previous=Number.isSafeInteger(rotations[game.opponent.id])&&rotations[game.opponent.id]>=0?rotations[game.opponent.id]:0;
  game.characterOpening={id:rows[previous%rows.length].id,used:[],moves:0,closed:false};
  if(!game.sandbox&&game.variant==='standard'){
    const color=game.opponentColor,signature=army(game,color);
    const preset=sheets.characterOpeningPresets?.find(r=>r.openingId===game.characterOpening.id&&r.color===color&&r.army===signature&&r.variant===game.trialVariant);
    if(preset)game.characterOpening.presetId=preset.id;
  }
  rotations[game.opponent.id]=(previous+1)%rows.length;
  progress.openingRotations=rotations;
}

// Fog safety sees exactly the same information as the search engine.
function visiblePosition(game,color){
  const view=game.copy();
  if(hasVariant(game,'fog'))for(const plane of [0,1]){
    const seen=fogVisibility(game,color,plane);
    const key=plane?'mirror':'board';view[key]=view[key].map((p,i)=>seen.has(i)?p:null);
  }
  return view;
}

function safePosition(game,color,deadline){
  if(performance.now()>deadline)return false;
  if(game.result)return game.result.winner===color;
  if(game.checked(color))return false;
  const enemy=game.enemy(color),before=count(game,color),view=game.copy();view.turn=enemy;
  // Consider every opposing piece, including ones not rolled yet in Dice Chess.
  for(const move of view.unrestrictedMoves(enemy)){
    if(performance.now()>deadline)return false;
    const next=view.copy();next.play(move,move.promotion,{deferTerminal:true});
    if(count(next,color)<before||next.result?.winner===enemy)return false;
  }
  return performance.now()<=deadline;
}

function matches(game,move,notation,adapt){
  const plan=planMove(notation);
  if(plan.castle)return move.castle!=null&&move.castleSide===plan.castle;
  if(move.portal!=null||move.castle!=null||move.pursuit||move.checkerPath||move.promotion)return false;
  const {from,to,piece:expected}=plan,board=move.plane?game.mirror:game.board,p=board[move.from];
  if(move.to!==to||!p)return false;
  if(expected==='p'?!game.pawnMover(p):p.t!==expected)return false;
  // Pawn-family abilities remain intact; only their normal pawn steps are booked.
  if(move.from===from)return true;
  if(!adapt||p.moved||(move.from>>3)!==(game.turn==='w'?7:0))return false;
  return expected!==null&&p.t===expected;
}

export function chooseCharacterOpening(game,sheets){
  const state=game.characterOpening,rule=sheets.characterOpeningRules[0];
  if(!state||state.closed||game.result)return null;
  const close=()=>{state.closed=true;return null;};
  if(game.trapDoor&&game.trapDoor.interval-game.trapDoor.rounds%game.trapDoor.interval<=6)return close();
  const row=sheets.characterOpenings.find(r=>r.id===state.id&&r.opponent===game.opponent.id);
  if(!row||state.moves>=rule.maxMoves||game.sandboxWild||game.ply>=rule.maxMoves*2)return close();
  const color=game.turn,deadline=performance.now()+rule.safetyMs,view=visiblePosition(game,color);
  if(rule.stopOnThreat&&!safePosition(view,color,deadline))return close();
  const legal=game.moves().filter(m=>openingPieceIsFresh(game,m,state.moves,rule));
  const select=(move,index)=>{
    const next=view.copy();next.play(move,move.promotion,{deferTerminal:true});
    if(rule.stopOnUnsafe&&!safePosition(next,color,deadline))return close();
    state.used=[...state.used,index];state.moves++;
    return {move,engine:'Character opening book',search:{openingId:row.id,presetId:state.presetId||null,opening:color==='w'?row.whiteName:row.blackName,book:true},clockMs:rule.bookClockMs};
  };
  if(state.presetId){
    const preset=sheets.characterOpeningPresets?.find(r=>r.id===state.presetId&&r.openingId===row.id&&r.color===color&&r.variant===game.trialVariant);
    if(!preset)return close();
    for(let index=0;index<preset.moves.length;index++){
      if(state.used.includes(index))continue;
      const plan=preset.moves[index],move=legal.find(m=>{
        const p=(m.plane?game.mirror:game.board)[m.from];
        return p?.t===plan.piece&&m.from===plan.from&&m.to===plan.to&&(m.plane??0)===plan.plane&&(m.castleSide||'none')===plan.castle&&m.portal==null&&!m.pursuit&&!m.checkerPath&&!m.promotion;
      });
      if(move)return select(move,index);
      if(!hasVariant(game,'dice'))return close();
    }
    return close();
  }
  const plan=color==='w'?row.whiteMoves:row.blackMoves;
  for(let index=0;index<plan.length;index++){
    if(state.used.includes(index))continue;
    const notation=plan[index],{from,to,piece:expected,castle}=planMove(notation);
    const source=boards(game).map(b=>b[from]).find(p=>p?.c===color);
    // A trial can lack a traditional piece, or Chess960 can put it elsewhere.
    const home=from!==undefined&&(from>>3)===(color==='w'?7:0);
    let move=legal.find(m=>matches(game,m,notation,rule.adaptHomePieces));
    if(!move&&rule.adaptHomePieces&&game.variant==='chess960'&&home&&['n','b'].includes(expected)){
      move=legal.filter(m=>{
        const p=(m.plane?game.mirror:game.board)[m.from];
        return p?.t===expected&&!p.moved&&(m.from>>3)===(color==='w'?7:0)&&m.to%8>=2&&m.to%8<=5&&(m.to>>3)===(color==='w'?5:2)&&m.portal==null&&m.castle==null;
      }).sort((a,b)=>Math.abs(a.to-to)-Math.abs(b.to-to))[0];
    }
    if(!move&&castle)return close();
    if(!move&&(!source||(expected==='p'?!game.pawnMover(source):source.t!==expected)))continue;
    if(!move){if(hasVariant(game,'dice'))continue;return close();}
    return select(move,index);
  }
  // Dice may make every remaining motif unavailable this roll; search takes over.
  return close();
}
