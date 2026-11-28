// Legacy token save fields are ignored; only the cat visit helper remains active.
export const controlledOpponentTurn=()=>false;
export const canUseOldOneToken=()=>false;
export const useOldOneToken=()=>false;
export function settleControlledTurn(game){delete game.controlNextOpponent;}
export function rollCatVisit(state,random=Math.random,chance=.5){state.catPresent=!state.catHasPlayed||random()<chance;return state.catPresent;}
