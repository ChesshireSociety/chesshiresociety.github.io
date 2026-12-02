import {hatterIllusionActive} from './hatter-reveals.js?v=signature-promotions-2';
export function playerSide(game){return game?.localTwoPlayer?(game.reviewPerspective||game.turn):(game?.playerColor==='b'?'b':'w');}
export function sidePalette(game,color){return game.sidePalettes?.[color]||(color===opponentSide(game)?game.opponent?.piecePalette:null);}
export function sideName(game,color){if(game.allAi)return game.aiSides[color].name||game.aiSides[color].character;return game.localTwoPlayer?(color==='w'?'White player':'Black player'):(color===playerSide(game)?'You':game.opponent?.name||'Opponent');}
export function customCharacters(sheets){return [...sheets.characters,...(sheets.customCharacters||[])];}
export function characterById(sheets,id){return [...customCharacters(sheets),...(sheets.challengeCharacters||[])].find(r=>r.id===id);}
export function opponentSide(game){return playerSide(game)==='w'?'b':'w';}
export function assignPlayerSide(rule,random=Math.random){return random()<rule.whiteChance?'w':'b';}
export function boardIndices(game){return Array.from({length:64},(_,i)=>playerSide(game)==='b'?63-i:i);}
export function withOpponentPalette(sheets,character){return character?{...character,piecePalette:sheets.opponentPalettes.find(row=>row.id===character.id)||{id:character.id,name:character.name,color:character.color,light:character.light,dark:character.dark}}:null;}

export function applyHatterPiecePalette(sheets,game){
 if(game.opponent?.id!=='hatter'||game.sandbox&&!game.bossIllusions||game.allAi||game.localTwoPlayer)return game;
 if(game.sandbox){game.hatterTruePalettes??=structuredClone(game.sidePalettes);const palette={...game.hatterTruePalettes[hatterIllusionActive(game,'appearance')?playerSide(game):opponentSide(game)]};game.sidePalettes={...game.sidePalettes,[opponentSide(game)]:palette};game.opponent={...game.opponent,piecePalette:palette};return game;}
 const palette={...sheets.hatterPiecePalettes.find(row=>row.playerSide===(hatterIllusionActive(game,'appearance')?playerSide(game):opponentSide(game)))};
 game.sidePalettes={...game.sidePalettes,[opponentSide(game)]:palette};
 game.opponent={...game.opponent,piecePalette:palette};return game;
}
