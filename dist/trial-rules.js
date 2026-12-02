import {markRadioactive} from './capture-deploy.js?v=signature-promotions-1';
import {isVoid,sacrificial} from './void-piece.js';
import {hasType} from './piece-traits.js';
export const hasVariant=(game,id)=>Array.isArray(game.variants)?game.variants.includes(id):game.trialVariant===id;
export const DIE_TYPES=['p','n','b','r','q','k'];
export const captureKingMode=game=>!!game.sandboxWild||hasVariant(game,'fog')||hasVariant(game,'dice');
export function fogVisibility(game,color,plane=0){
 const sets=[new Set(),new Set()];for(const source of hasVariant(game,'alice')?[0,1]:[0]){const view=game.copy();if(view.plane!==source)view.swapPlanes();view.board.forEach((p,i)=>{if(p?.c!==color&&!isVoid(p))return;sets[source].add(i);for(const m of view.pseudo(i)){sets[source].add(m.to);for(const hop of m.checkerPath||[])sets[source].add(hop.checkerOver);if(hasVariant(game,'alice'))sets[1-source].add(m.to);}});if(view.ep&&view.ep.c!==color&&view.board.some((p,i)=>p?.c===color&&view.pawnMover(p)&&view.pseudo(i).some(m=>m.ep===view.ep.victim))){sets[source].add(view.ep.to);sets[source].add(view.ep.victim);}}
 return sets[plane];
}
export function atomicChecked(game,color){
 const king=game.board.findIndex(p=>p?.c===color&&hasType(p,'k')),enemyKing=game.board.findIndex(p=>p&&p.c!==color&&hasType(p,'k'));if(king<0)return true;if(enemyKing<0&&!hasVariant(game,'alice'))return false;
 const near=(a,b)=>Math.max(Math.abs(a%8-b%8),Math.abs((a>>3)-(b>>3)))<=1;
 return game.board.some((p,i)=>p&&p.c!==color&&!hasType(p,'k')&&(game.board.some((target,to)=>target?.c===color&&near(to,king)&&(enemyKing<0||!near(to,enemyKing))&&game.canCapture(p,target)&&game.attacks(i,to))||(game.ep?.c===color&&game.pawnMover(p)&&game.canCapture(p,game.board[game.ep.victim])&&game.attacks(i,game.ep.to)&&near(game.ep.to,king)&&(enemyKing<0||!near(game.ep.to,enemyKing)))));
}
export function atomicExplosion(game,center,capturerSquare,color){
 markRadioactive(game,center);
 const remove=i=>{const p=game.board[i];if(!p)return;game.captures[game.enemy(p.c)].push({t:p.t,c:p.c,ply:game.ply,reason:'atomic-explosion'});if(Math.max(Math.abs(i%8-center%8),Math.abs((i>>3)-(center>>3)))<=1)markRadioactive(game,i);game.board[i]=null;};
 remove(capturerSquare);
 for(let y=Math.max(0,(center>>3)-1);y<=Math.min(7,(center>>3)+1);y++)for(let x=Math.max(0,center%8-1);x<=Math.min(7,center%8+1);x++){const i=y*8+x,p=game.board[i];if(p&&!game.militia(p))remove(i);}
 if(game.sandbox?game.objectiveDefeated(game.enemy(color)):![...game.board,...game.mirror].some(p=>hasType(p,'k')&&p.c===game.enemy(color)))game.result={winner:color,kind:'Atomic explosion'};
}
export function diceType(piece){return DIE_TYPES.includes(piece.t)?piece.t:'p';}
export function rollDice(game){
 const next=()=>{let n=game.rngState|0;n^=n<<13;n^=n>>>17;n^=n<<5;game.rngState=n>>>0;return (n>>>0)/4294967296;};
 const alive=new Set([...game.board,...game.mirror].filter(p=>p?.c===game.turn||isVoid(p)).map(diceType)),faces=DIE_TYPES.filter(t=>alive.has(t));
 game.dice=faces.length?Array.from({length:3},()=>faces[Math.floor(next()*faces.length)]):[];game.diceRoll=[...game.dice];
}
