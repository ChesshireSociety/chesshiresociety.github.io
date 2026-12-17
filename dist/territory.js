import {hasType} from './piece-traits.js';
export const territoryEnabled=g=>g.hasVariant?g.hasVariant('territory'):!!g.setup?.variants?.includes('territory');
export function initTerritory(g,rule){if(!territoryEnabled(g))return;g.territory=[g.board,g.mirror].map(b=>b.map(p=>p?p.c:null));if(rule)g.territoryPalette={...rule};}
export function claimTerritory(g,move,color){if(!g.territory)return;const plane=g.last?.plane??g.plane??0,at=g.last?.to??move.to;const claim=(i,p=plane)=>{if(Number.isInteger(i)&&g.territory[p][i]===null)g.territory[p][i]=color;};if(move.drop)for(const p of move.placements)claim(p.to,p.plane);else {claim(at);if(move.castle!=null)claim(g.last.rookTo??move.rookTo);}}
export function territoryCanCapture(g,attacker,target,plane=g.plane||0){
 if(!g.territory||!target)return true;const square=(plane?g.mirror:g.board).indexOf(target);if(square<0||g.territory[plane][square]!==target.c)return true;
 const rank=p=>Math.max(...(p.parts||[p.t]).map(t=>({p:0,g:0,a:0,s:0,c:0,d:0,j:0,n:1,b:2,r:3,q:4,k:4}[t]??0)));
 if(hasType(target,'q')||hasType(target,'k'))return true;return rank(attacker)>=rank(target);
}
export function territoryColor(g,i,plane,dark){const owner=g.territory?.[plane]?.[i];if(owner==null)return null;const r=g.territoryPalette||{},white=g.seats?owner%2===0:owner==='w';return white?(dark?r.whiteDark||'#ED861E':r.whiteLight||'#FFDF32'):(dark?r.blackDark||'#7838B1':r.blackLight||'#80CEFF');}
export function territoryEvaluation(g,perspective){if(!g.territory||g.result)return 0;let total=0;const n=g.layout?.size||8;
 for(const [plane,board]of [g.board,g.mirror].entries())for(let i=0;i<board.length;i++){
  const owner=g.territory[plane][i],central=Math.max(0,7-Math.abs(i%n-(n-1)/2)-Math.abs(Math.floor(i/n)-(n-1)/2));if(owner!=null)total+=(owner===perspective?1:-1)*(2+central*1.5);
  const p=board[i];if(!p)continue;const sign=p.c===perspective?1:-1;if(owner===p.c){const bonus={n:35,b:55,r:80}[p.t]||0;total+=sign*bonus;}else if(owner!=null&&!hasType(p,'k'))total-=sign*12;
 }return total;
}
