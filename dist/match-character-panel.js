import {drawResident,preloadLodgeArt} from './hd-lodge-art.js?v=dealer-cowboy-sidebar-1';
import {mountResultNotice} from './match-result-notice.js?v=portrait-results-1';

// Every match uses the same canvas, portrait framing and dialogue markup.
export function mountCharacterPanel(parent,{character,text='',notice=null,noticeConfig=null,drawPortrait=null,dialogueClass='',sheets=null}){
 const el=(tag,cls,value)=>{const n=document.createElement(tag);n.className=cls||'';if(value!==undefined)n.textContent=value;return n;};
 parent.classList.add('character-focus');
 const hero=el('div','opponent-commentator'),portrait=el('canvas'),identity=el('div','commentator-identity');
 portrait.width=96;portrait.height=128;portrait.setAttribute('role','img');portrait.setAttribute('aria-label',character.name);
 identity.append(el('strong','',character.name));hero.style.setProperty('--portrait-color',character.piecePalette?.color||character.color||'#617354');
 if(notice){const stack=el('div','portrait-result-stack');mountResultNotice(stack,notice,noticeConfig);stack.append(portrait);hero.append(stack,identity);}else hero.append(portrait,identity);
 const banter=el('p','opponent-banter'+(dialogueClass?' '+dialogueClass:''),text);banter.style.borderColor=character.color||'#617354';
 parent.append(hero,banter);
 if(drawPortrait)drawPortrait(portrait);else {const draw=()=>{if(portrait.isConnected)drawResident(portrait.getContext('2d'),character,0,0,2);};if(sheets)preloadLodgeArt(sheets).then(draw).catch(()=>{});else draw();}
 return {hero,portrait,banter};
}

