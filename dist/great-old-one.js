// Legacy token save fields are ignored; only the cat visit helper remains active.
export const controlledOpponentTurn=()=>false;
export const canUseOldOneToken=()=>false;
export const useOldOneToken=()=>false;
export function settleControlledTurn(game){delete game.controlNextOpponent;}
export function catVisitChance(state,config={returnChance:.3,completedChance:.5}){return state.hatterDefeated?config.completedChance:config.returnChance;}
export function rollCatVisit(state,random=Math.random,config){state.catPresent=random()<catVisitChance(state,config);return state.catPresent;}
