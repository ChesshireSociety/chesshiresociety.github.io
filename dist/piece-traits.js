export const BASE_TYPES=['p','n','b','r','q','k','g','a','s','c','h','d','j'];
export const hasType=(piece,type)=>!!piece&&(piece.t===type||piece.parts?.includes(type));
export const hasAnyType=(piece,types)=>types.some(t=>hasType(piece,t));
export const fusionParts=piece=>piece&&!piece.movementPart&&piece.t?.startsWith('custom-')&&Array.isArray(piece.parts)?piece.parts:null;
export function upgradePart(piece,from,to){piece.t=to;delete piece.parts;delete piece.fusionPromoted;}
export const canPromoteFusion=piece=>!piece?.parts||piece.parts.every(t=>['p','g','a','s','c','d'].includes(t));
