import {playerSide,opponentSide} from './match-sides.js?v=hatter-check-recovery-3';

export function rememberOpponentMove(game,move,actor){
  if(actor!==opponentSide(game))return;
  const sourcePlane=move.plane??0,arrivalPlane=game.last?.plane??sourcePlane;
  const trail={from:{square:move.from,plane:sourcePlane},to:{square:game.last?.to??move.to,plane:arrivalPlane}};
  if(move.castle!=null)trail.rook={from:{square:move.castle,plane:sourcePlane},to:{square:game.last.rookTo,plane:arrivalPlane}};
  game.opponentMoveTrail=trail;
}

export function prepareOpponentTrail(game){
  if(game.turn===opponentSide(game)&&!game.result){game.opponentMoveTrail=null;return;}
  // Recover the previous move on older saved games, without confusing a human
  // Dice move with the opponent's last move.
  if(game.opponentMoveTrail===undefined){
    const last=game.history?.entries?.at(-1);
    if(last?.kind==='move'&&last.actor===opponentSide(game))rememberOpponentMove(game,last.move,last.actor);
  }
}

export function opponentTrailClass(game,square,plane,visible=true){
  if(!visible||game.turn!==playerSide(game)&&!game.result)return '';
  const trail=game.opponentMoveTrail;if(!trail)return '';
  const same=p=>p?.square===square&&p.plane===plane;
  if(same(trail.to)||same(trail.rook?.to))return ' opponent-last-to';
  if(same(trail.from)||same(trail.rook?.from))return ' opponent-last-from';
  return '';
}
