export const backwardTypes=['n','b','r','q','k','h','j'];
export function hasBackwardMovement(piece,definitions){if(!piece)return false;const p=Array.isArray(piece)?{t:piece[0],parts:piece[8]}:piece,def=definitions.find(d=>d.id===p.t);return backwardTypes.includes(p.t)||(p.parts||def?.parts||[]).some(t=>backwardTypes.includes(t))||def?.offsets?.some(([,dy])=>dy>0)||false;}
export function filterPromotionTypes(types,definitions=[]){return types.filter(t=>t!=='k'&&!definitions.find(d=>d?.id===t)?.parts?.includes('k'));}
export function initialPromotions(board,definitions){return filterPromotionTypes([...new Set(board.filter(p=>hasBackwardMovement(p,definitions)).map(p=>Array.isArray(p)?p[0]:p.t))],definitions);}
export function promoteTo(piece,type,definitions){piece.t=type;delete piece.parts;delete piece.fusionPromoted;const def=definitions.find(d=>d.id===type);if(def?.parts)piece.parts=[...def.parts];}
export const hillSquares=[27,28,35,36];
export function isHillSquare(game,i){if(!game.layout)return hillSquares.includes(i);if(game.layout.kind==='three-sector')return Math.floor(i%32/8)===3&&[3,4].includes(i%8);const n=game.layout.size,a=Math.floor((n-1)/2),b=Math.ceil((n-1)/2);return [a,b].includes(i%n)&&[a,b].includes(Math.floor(i/n));}
