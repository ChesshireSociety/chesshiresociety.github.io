import {filterPromotionTypes,initialPromotions} from './custom-rules.js';
import {pieceMarkup} from './piece-art.js?v=dealer-kings-hand-1';
export function cleanPromotionOptions(input,sheets){return Array.isArray(input)?filterPromotionTypes([...new Set(input)].filter(id=>id!=='v'&&sheets.pieces.some(p=>p.id===id)),sheets.pieces):null;}
export function setupPromotions(setup,board,sheets){return cleanPromotionOptions(setup.promotionTypes,sheets)??initialPromotions(board,sheets.pieces);}
export function mountPromotionOptions(parent,sheets,setup,board,onChange){
 const panel=document.createElement('fieldset');panel.className='promotion-options';const heading=document.createElement('legend');heading.textContent='Promotion options';panel.append(heading);
 const chosen=setupPromotions(setup,board,sheets),grid=document.createElement('div');grid.className='promotion-options-grid';panel.append(grid);
 for(const id of cleanPromotionOptions(sheets.pieces.map(p=>p.id),sheets)){const def=sheets.pieces.find(p=>p.id===id),label=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span');input.type='checkbox';input.checked=chosen.includes(id);input.setAttribute('aria-label','Allow promotion to '+def.name);input.onchange=()=>{const next=new Set(chosen);input.checked?next.add(id):next.delete(id);onChange([...next]);};name.innerHTML=pieceMarkup(def);name.append(document.createTextNode(def.name));label.append(input,name);grid.append(label);}
 const reset=document.createElement('button');reset.type='button';reset.textContent='Use starting army options';reset.onclick=()=>onChange(null);panel.append(reset);parent.append(panel);
}
