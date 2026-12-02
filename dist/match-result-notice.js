import {playerSide,opponentSide,sidePalette} from './match-sides.js?v=signature-promotions-2';
export function resultNotice(won,color,config){
 const rgb=/^#[0-9a-f]{6}$/i.test(color)?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255):[1,1,1];
 const linear=rgb.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4),light=.2126*linear[0]+.7152*linear[1]+.0722*linear[2]>.3;
 return {text:won?config.win:config.lose,color,background:light?'#101714':'#fff4d4',outline:light?'#000000':'#ffffff'};
}
export function matchResultNotice(game,config){if(!game.result||game.result.winner==null||game.allAi||game.localTwoPlayer)return null;return resultNotice(game.result.winner===playerSide(game),sidePalette(game,opponentSide(game))?.color||game.opponent.color,config);}
export function mountResultNotice(parent,notice,config){
 if(!notice)return null;const badge=document.createElement('div');badge.className='match-result-notice';badge.textContent=notice.text;badge.setAttribute('role','status');badge.setAttribute('aria-live','polite');badge.style.color=notice.color;badge.style.background=notice.background;badge.style.setProperty('--result-outline',notice.outline);badge.style.setProperty('--result-flash-ms',config.periodMs+'ms');badge.style.setProperty('--result-low-opacity',config.minOpacity);parent.append(badge);return badge;
}
