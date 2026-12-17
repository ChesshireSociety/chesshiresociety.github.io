import {initTerritory,claimTerritory,territoryCanCapture} from './territory.js?v=territory-trapdoor-1';
import {trapDoorBackRank,initTrapDoor,trapDoorActive,trapDoorMoveAllowed,finishTrapDoorTurn} from './trap-door.js?v=territory-trapdoor-1';
import {copyDeployment,closeDeployment,movePiece,captureForDeployment,applyDeployment,legalDeployment,deploymentMoves} from './capture-deploy.js?v=territory-trapdoor-1';
import {promoteTo,hillSquares,filterPromotionTypes} from './custom-rules.js';
import {isVoid,voidMoves,applyVoid} from './void-piece.js';
import {hasType,hasAnyType,fusionParts,upgradePart,canPromoteFusion} from './piece-traits.js';
import {customOffsets} from './custom-pieces.js?v=dealer-kings-hand-1';
import {checkersBoard,checkersKey} from './delver-ai.js';
import {orthodoxKey,orthodoxDraw} from './orthodox-draws.js?v=territory-trapdoor-1';
import {checkerPiece,checkerThreat,checkerMoves,mandatoryCheckers} from './checker-rules.js';
import {hasVariant,captureKingMode,atomicChecked,atomicExplosion,diceType,rollDice} from './trial-rules.js?v=territory-trapdoor-1';
import {STANDARD_BACK_RANK,castleMoves} from './chess960.js?v=territory-trapdoor-1';
import {chooseHatterMove} from './hatter-ai.js?v=territory-trapdoor-1';
// Data rows become the piece definitions used by the engine and presentation.
export class Chesshire {
  constructor(definitions, stage=0, formation=['g','a','s','c'],sideStages={w:stage,b:stage},setup={}) {
    this.defs=Object.fromEntries(definitions.map(row=>[row.id,Object.freeze({...row})]));
    this.stage=stage;this.sideStages={...sideStages};this.allowed={w:Array.isArray(sideStages.w)?[...sideStages.w]:definitions.filter(d=>d.unlock<=sideStages.w).map(d=>d.id),b:Array.isArray(sideStages.b)?[...sideStages.b]:definitions.filter(d=>d.unlock<=sideStages.b).map(d=>d.id)};this.hatterPromotion={w:false,b:false};this.forceHatterPromotion=false;this.rulesVersion=4; this.board=Array(64).fill(null); this.turn='w'; this.ply=0; this.ep=null; this.result=null; this.last=null;this.captures={w:[],b:[]};
    this.variants=Array.isArray(setup.variants)?[...setup.variants]:null;this.trialVariant=setup.trialVariant||'none';this.mirror=Array(64).fill(null);this.plane=0;this.dice=[];this.diceRoll=[];this.turnNumber=0;this.rngState=(Math.random()*4294967295>>>0)||1;this.dicePlanCache=new Map();this.variant=setup.variant||'standard';this.backRank=[...(setup.backRank||STANDARD_BACK_RANK)];const kingFile=this.backRank.indexOf('k'),rookFiles=this.backRank.flatMap((p,i)=>p==='r'?[i]:[]);this.kingStarts={w:56+kingFile,b:kingFile};this.castleHomes={w:{king:56+kingFile,rooks:rookFiles.map(i=>56+i)},b:{king:kingFile,rooks:[...rookFiles]}};
    for(const color of ['w','b']) {
      const rank=color==='w'?7:0, pawns=color==='w'?6:1;
      this.backRank.forEach((t,x)=>{if(this.allowed[color].includes(t)||t==='k')this.board[rank*8+x]={t,c:color,moved:false,marked:false,stun:-1};});
      for(let x=0;x<8;x++){let t=formation[Math.min(x,7-x)]; if(!this.allowed[color].includes(t))t='p';this.board[pawns*8+x]={t,c:color,moved:false,marked:false,stun:-1};}
    }
    if(this.hasVariant('dice'))rollDice(this);initTrapDoor(this,setup.trapDoorRule);initTerritory(this,setup.territoryRule);
  }
  copy(){const n=Object.create(Chesshire.prototype);Object.assign(n,this);n.kingStarts={...this.kingStarts};if(this.territory)n.territory=this.territory.map(b=>[...b]);if(this.trapDoor)n.trapDoor=structuredClone(this.trapDoor);n.deployment=copyDeployment(this.deployment);if(this.royalTargets)n.royalTargets={...this.royalTargets};if(this.fogReserve)n.fogReserve=Object.fromEntries(Object.entries(this.fogReserve).map(([c,r])=>[c,{...r}]));n.board=this.board.map(p=>p?{...p}:null);n.mirror=this.mirror.map(p=>p?{...p}:null);n.dice=[...this.dice];n.diceRoll=[...this.diceRoll];n.captures={w:this.captures.w.map(p=>({...p})),b:this.captures.b.map(p=>({...p}))};return n;}
  hasVariant(id){return hasVariant(this,id);}
  objectiveDefeated(c){const pieces=[...this.board,...this.mirror].filter(p=>p?.c===c&&!isVoid(p));return this.royalTargets?.[c]?!pieces.some(p=>hasType(p,'k'))&&!this.fogReserve?.[c]?.kings:pieces.length===0&&!this.fogReserve?.[c]?.pieces;}
  customOutcome(){if(!this.sandbox&&!this.checkersOnly)return;const w=this.objectiveDefeated('w'),b=this.objectiveDefeated('b');if(w||b)this.result={winner:w&&b?null:w?'b':'w',kind:w&&b?'Draw':'Custom army defeated'};else if(this.hasVariant('hill')){const winners=['w','b'].filter(c=>[this.board,this.mirror].some(board=>hillSquares.some(i=>board[i]?.c===c&&hasType(board[i],'k'))));if(winners.length)this.result={winner:winners.length===1?winners[0]:null,kind:'King of the Hill'};}}
  enemy(c){return c==='w'?'b':'w';}
  pawnMover(p){return p&&(p.movementPart?['p','g','a','s','c'].includes(p.t):hasAnyType(p,['p','g','a','s','c']));}
  militia(p){return hasAnyType(p,['p','g','a','s','c']);}
  promotable(p){return (this.militia(p)||this.sandbox&&hasType(p,'d'))&&canPromoteFusion(p)&&!p.fusionPromoted;}
  promotionChoices(color,type='p'){if(!this.sandbox&&this.hasVariant('territory'))return ['q','r','b','n'];if(!this.sandbox&&this.campaignPromotions?.mode==='h')return ['h'];if(!this.sandbox&&this.campaignPromotions?.mode==='challenge-piece')return [this.campaignPromotions.reward];if(this.sandbox&&Array.isArray(this.customPromotionTypes))return filterPromotionTypes(this.customPromotionTypes,Object.values(this.defs));return ['q','r','b','n'].filter(t=>(this.allowed[color].includes(t)||this.deployment?.owner===color&&this.deployment.reward===t)).concat(this.hatterPromotion[color]?['h']:[]);}
  captureSquare(m){if(m.drop)return -1;if(m.castle!=null)return -1;const step=m.checkerPath?.[0]||m.pursuit||m;return step.checkerOver??step.ep??step.to;}
  landingSquare(m){if(m.pursuit)return m.to;const target=this.board[this.captureSquare(m)];if(hasType(target,'s')){const other=this.board.findIndex((v,i)=>i!==this.captureSquare(m)&&v?.c===target.c&&hasType(v,'s'));if(other>=0)return other;}return m.to;}
  promotes(m){if(m.drop)return false;if(this.hasVariant('atomic')&&this.board[this.captureSquare(m)])return false;if(this.hasVariant('alice')&&m.plane!=null&&m.plane!==this.plane){const view=this.copy();view.swapPlanes();return view.promotes(m);}const p=this.board[m.from];return !!p&&this.promotable(p)&&this.promotionChoices(p.c,p.t).length>0&&(this.landingSquare(m)>>3)===trapDoorBackRank(this,p.c);}
  canCapture(attacker,target){
    if(isVoid(target)&&!isVoid(attacker))return true;if(!target||attacker.c===target.c||!territoryCanCapture(this,attacker,target))return false;
    if(!hasType(target,'g'))return true;
    const guards=this.board.flatMap((p,i)=>hasType(p,'g')&&p.c===target.c?[i]:[]);
    const phalanx=guards.length===2&&(guards[0]>>3)===(guards[1]>>3);
    const types=attacker.movementPart?[attacker.t]:attacker.parts||[attacker.t];return types.some(t=>phalanx?!['r','b','n'].includes(t):!['p','g','a','s','c'].includes(t));
  }
  attacks(from,to){
    const p=this.board[from];if(!p||isVoid(p)||from===to||!trapDoorActive(this,from)||!trapDoorActive(this,to))return false;
    if(this.board[to]?.c!==p.c&&!territoryCanCapture(this,p,this.board[to]))return false;
    const dx=to%8-from%8,dy=(to>>3)-(from>>3), ax=Math.abs(dx),ay=Math.abs(dy);
    if(fusionParts(p))return fusionParts(p).some(t=>{const view=this.copy();view.board[from]={...p,t,movementPart:true};return view.attacks(from,to);});
    if(customOffsets(this,p))return customOffsets(this,p).some(([x,y])=>dx===x*(p.c==='w'?1:-1)&&dy===y*(p.c==='w'?1:-1));
    if(this.pawnMover(p))return ay===1&&dy===(p.c==='w'?-1:1)&&ax===1;
    if(checkerPiece(p))return checkerThreat(this,from,to);
    if(p.t==='n')return ax*ay===2;
    if(p.t==='h')return (dx===0||dy===0)&&Math.max(ax,ay)<=2;
    if(p.t==='k')return Math.max(ax,ay)===1; // Kings still exclude adjacent enemy king squares.
    if(!((['b','q'].includes(p.t)&&ax===ay)||(['r','q'].includes(p.t)&&(dx===0||dy===0))))return false;
    const step=Math.sign(dx)+8*Math.sign(dy);for(let i=from+step;i!==to;i+=step)if(this.board[i])return false;return true;
  }
  captureKingMode(){return captureKingMode(this);}
  swapPlanes(){[this.board,this.mirror]=[this.mirror,this.board];this.plane=1-this.plane;}
  checked(c){if(this.captureKingMode())return false;if(this.hasVariant('alice')){for(const plane of [0,1]){const view=this.copy();if(view.plane!==plane)view.swapPlanes();const kings=view.board.flatMap((p,i)=>p?.c===c&&hasType(p,'k')?[i]:[]);if(kings.some(k=>view.hasVariant('atomic')?atomicChecked(view,c):!view.mirror[k]&&view.board.some((p,i)=>p&&p.c!==c&&view.attacks(i,k))))return true;}return ![...this.board,...this.mirror].some(p=>p?.c===c&&hasType(p,'k'));}if(this.hasVariant('atomic'))return atomicChecked(this,c);const k=this.board.findIndex(p=>p?.c===c&&hasType(p,'k'));return k<0||this.board.some((p,i)=>p&&p.c!==c&&this.attacks(i,k));}
  pseudo(from,attackOnly=false){
    const p=this.board[from];if(!p||isVoid(p))return [];const out=[],x=from%8,y=from>>3;
    const add=(a,b,extra={})=>{if(a<0||a>7||b<0||b>7)return false;const to=b*8+a;if(!trapDoorActive(this,to))return false;const t=this.board[to];if(!t)out.push({from,to,...extra});else if((t.c!==p.c||isVoid(t))&&(!hasType(t,'k')||this.captureKingMode())&&this.canCapture(p,t))out.push({from,to,...extra});return !t;};
    if(fusionParts(p)){const moves=fusionParts(p).flatMap(t=>{const view=this.copy();view.board[from]={...p,t,movementPart:true};return view.pseudo(from,attackOnly).map(m=>({...m,fusionMovePart:t}));});return moves.filter((m,i,a)=>a.findIndex(v=>JSON.stringify({...v,fusionMovePart:null})===JSON.stringify({...m,fusionMovePart:null}))===i);}
    if(customOffsets(this,p)){const facing=p.c==='w'?1:-1;for(const [dx,dy]of customOffsets(this,p))add(x+dx*facing,y+dy*facing);return out;}
    if(checkerPiece(p)){out.push(...checkerMoves(this,from));}
    else if(this.pawnMover(p)){
      const d=p.c==='w'?-1:1;
      if(y+d>=0&&y+d<8&&!this.board[from+d*8]){add(x,y+d);if(!p.moved&&y===(p.c==='w'?6:1)&&!this.board[from+d*16])add(x,y+d*2,{double:true});}
      for(const a of [x-1,x+1]){if(a<0||a>7||y+d<0||y+d>7)continue;const to=(y+d)*8+a,t=this.board[to];if((t?.c===this.enemy(p.c)||isVoid(t))&&(!hasType(t,'k')||this.captureKingMode())&&this.canCapture(p,t))out.push({from,to});if(!this.hasVariant('alice')&&this.ep?.to===to&&this.ep.c!==p.c&&this.canCapture(p,this.board[this.ep.victim]))out.push({from,to,ep:this.ep.victim});}
    }else if(p.t==='k'){
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
        const a=x+dx,b=y+dy;if(a<0||a>7||b<0||b>7)continue;const mid=b*8+a;add(a,b);
        if(p.marked&&!this.board[mid]){const temp=this.copy();temp.board[mid]=temp.board[from];temp.board[from]=null;if(!temp.checked(p.c))for(let ex=-1;ex<=1;ex++)for(let ey=-1;ey<=1;ey++)if((ex||ey)&&(a+ex!==x||b+ey!==y))add(a+ex,b+ey,{via:mid});}
      }
      if(!attackOnly)out.push(...castleMoves(this,from));
    }else if(p.t==='n'){for(const [dx,dy]of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]])add(x+dx,y+dy);}
    else if(p.t==='h'){for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])for(const d of [1,2])add(x+dx*d,y+dy*d);}
    else{const dirs=[];if(['b','q'].includes(p.t))dirs.push([1,1],[-1,1],[1,-1],[-1,-1]);if(['r','q'].includes(p.t))dirs.push([1,0],[-1,0],[0,1],[0,-1]);for(const[dx,dy]of dirs)for(let d=1;d<8;d++){if(x+dx*d<0||x+dx*d>7||y+dy*d<0||y+dy*d>7)break;if(!add(x+dx*d,y+dy*d))break;}}
    // Enter a friendly portal using the piece's normal movement; exit beside its partner.
    if(!attackOnly){const portals=this.board.flatMap((v,i)=>hasType(v,'s')&&v.c===p.c?[i]:[]);if(portals.length>=2)for(const entry of portals){if(entry===from||!this.portalReach(from,entry))continue;for(const exit of portals.filter(i=>i!==entry))for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const a=exit%8+dx,b=(exit>>3)+dy;if((dx||dy)&&a>=0&&a<8&&b>=0&&b<8&&!this.board[b*8+a])out.push({from,to:b*8+a,portal:entry});}}}
    if(hasType(p,'a')&&(p.pursuit===this.ply||this.hasVariant('dice')&&p.pursuitTurn===this.turnNumber)&&!attackOnly){for(const base of [...out]){if(this.promotes(base))continue;const temp=this.copy();temp.apply(base);const at=temp.last.to,extra=at+(p.c==='w'?-8:8);if(extra>=0&&extra<64&&!temp.board[extra]&&!temp.checked(p.c))out.push({...base,to:extra,pursuit:{...base}});}}
    return out.filter((m,i,a)=>a.findIndex(n=>n.to===m.to&&!!n.portal===!!m.portal&&n.castle===m.castle&&(!m.checkerPath||JSON.stringify(n.checkerPath)===JSON.stringify(m.checkerPath)))===i);
  }
  portalReach(from,to){const p=this.board[from],dx=to%8-from%8,dy=(to>>3)-(from>>3);if(checkerPiece(p))return Math.abs(dx)===1&&Math.abs(dy)===1&&(p.t==='j'||dy===(p.c==='w'?-1:1));if(this.pawnMover(p)){const d=p.c==='w'?-1:1;return dx===0&&(dy===d||(!p.moved&&(from>>3)===(p.c==='w'?6:1)&&dy===2*d&&!this.board[from+d*8]));}return this.attacks(from,to);}
  boardMoves(c=this.turn){if(this.hasVariant('alice')&&!this.aliceView){const out=[];for(const plane of [0,1]){const view=this.copy();view.turn=c;if(view.plane!==plane)view.swapPlanes();view.aliceView=true;out.push(...view.baseMoves(c).map(m=>({...m,plane})));}return mandatoryCheckers(out);}if(c!==this.turn){const view=this.copy();view.turn=c;return mandatoryCheckers(view.baseMoves(c));}return mandatoryCheckers(this.baseMoves(c));}
  unrestrictedMoves(c=this.turn){const view=c===this.turn?this:this.copy();view.turn=c;return [...view.boardMoves(c),...deploymentMoves(view)];}
  moves(c=this.turn){return this.hasVariant('dice')?this.diceMoves(c):this.unrestrictedMoves(c);}
  baseMoves(c=this.turn){
    if(this.result)return [];const king=this.board.findIndex(p=>hasType(p,'k')&&p.c===c);
    const fear=!this.captureKingMode()&&this.board.some((p,i)=>p?.c===this.enemy(c)&&hasType(p,'h')&&this.attacks(i,king));
    const result=[];this.board.forEach((p,i)=>{if(!p||p.c!==c&&!isVoid(p)||(this.hasVariant('dice')?p.stunTurn===this.turnNumber:p.stun===this.ply)||(fear&&!hasType(p,'k')))return;for(const m of (isVoid(p)?voidMoves(this,i,this.plane,c):this.pseudo(i)).filter(m=>trapDoorMoveAllowed(this,m))){const choices=this.promotes(m)&&this.promotionChoices(c,p.t).length?(this.forceHatterPromotion&&c===(this.opponentColor||'b')&&this.hatterPromotion[c]?['h']:this.promotionChoices(c,p.t)):[null];for(const promotion of choices){const move=promotion?{...m,promotion}:m;const n=this.copy();n.apply(move);if(move.voidSacrifice&&n.result){result.push(move);continue;}if(this.checkersOnly||(this.sandbox&&!this.royalTargets?.[c])||[...n.board,...n.mirror].some(v=>v?.c===c&&hasType(v,'k'))){if(!n.aliceBlocked&&!n.aliceSourceUnsafe&&!n.checked(c))result.push(move);}}}});return result;
  }

  apply(m,promotion){
    if(this.trapDoor&&!this.trapDoorExternalTurns)this.trapDoor.turnPlayed=true;
    if(m.drop){const actor=this.turn;applyDeployment(this,m);claimTerritory(this,m,actor);this.finishTrapDoorMove(actor);return;}
    if(m.voidSacrifice){const actor=this.turn;applyVoid(this,m);claimTerritory(this,m,actor);this.finishTrapDoorMove(actor);if(this.hasVariant('dice')){this.dice=[];this.turn=this.enemy(this.turn);}return;}
    const color=this.turn,sourcePlane=m.plane??this.plane;if(this.hasVariant('alice')&&sourcePlane!==this.plane)this.swapPlanes();
    captureForDeployment(this,m);
    const directCapture=m.checkerPath?m.checkerPath.some(h=>!!this.board[h.checkerOver]):!!this.board[this.captureSquare(m)],mover=this.board[m.from],originalType=mover.t,wasBard=m.checkerPath?m.checkerPath.some(hop=>hasType(this.board[hop.checkerOver],'c')):hasType(this.board[this.captureSquare(m)],'c'),royal=hasAnyType(mover,['k','q']);
    if(m.checkerPath){const ply=this.ply;let final=null;for(const step of m.checkerPath){this.turn=color;this.ply=ply;this.applyCore(step,promotion??m.promotion);final={...this.last};if(this.result||!this.board[this.last.to]||this.board[this.last.to].t!==originalType)break;}this.last={...final,from:m.from,checkerPath:m.checkerPath};}else this.applyCore(m,promotion);
    if(this.hasVariant('alice')){
      this.aliceSourceUnsafe=this.checked(color);const destinations=[this.last.to,...(m.castle!=null?[this.last.rookTo]:[])].filter(i=>this.board[i]);this.aliceBlocked=destinations.some(i=>this.mirror[i]);
      if(!this.aliceBlocked)for(const i of destinations){this.mirror[i]=this.board[i];this.board[i]=null;}
      this.last.plane=1-this.plane;if(this.plane!==0)this.swapPlanes();
    }
    if(this.hasVariant('dice')){
      const arrival=(this.last.plane?this.mirror:this.board)[this.last.to];if(wasBard&&arrival){arrival.stun=-1;arrival.stunTurn=this.turnNumber+2;}
      if(royal)for(const p of [...this.board,...this.mirror])if(hasType(p,'a')&&p.c!==color){p.pursuit=-1;p.pursuitTurn=this.turnNumber+1;}
      if(hasType(mover,'a')){mover.pursuit=-1;mover.pursuitTurn=-1;}
      this.dice=this.dice.filter((_,i)=>!(m.dieIndices||[]).includes(i));this.turn=color;
    }
    claimTerritory(this,m,color);this.finishTrapDoorMove(color);
    if(this.hasVariant('andernach')){const arrival=(this.last.plane?this.mirror:this.board)[this.last.to];if(directCapture&&arrival?.c===color&&!hasType(arrival,'k')){arrival.c=this.enemy(color);arrival.moved=true;}this.customOutcome();}
  }
  finishTrapDoorMove(actor){if(!this.trapDoor||this.trapDoorExternalTurns||this.hasVariant('dice'))return;finishTrapDoorTurn(this,actor);this.trapDoor.turnPlayed=false;}
  promoteOnSquare(dest,promotion,m={}){const p=this.board[dest];if(!p)return dest;
    if(this.board[dest]===p&&this.promotable(p)&&(dest>>3)===trapDoorBackRank(this,p.c)&&this.promotionChoices(p.c,p.t).length){
      const choices=this.promotionChoices(p.c,p.t);let chosen=this.forceHatterPromotion&&p.c===(this.opponentColor||'b')&&this.hatterPromotion[p.c]?'h':promotion??m.promotion??choices[0];if(!choices.includes(chosen))chosen=choices[0];
      if(hasType(p,'s')){const other=this.board.findIndex((v,i)=>i!==dest&&v?.c===p.c&&hasType(v,'s'));if(other>=0){this.board[dest]=null;this.board[other]=null;dest=other;this.board[dest]=p;}}
      promoteTo(p,chosen,Object.values(this.defs));if(this.sandbox&&hasType(p,'k')){this.royalTargets[p.c]=true;this.sandboxWild=true;this.sandboxUsurpation=false;}
      if(chosen==='h'){const x=dest%8,y=dest>>3;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=x+dx,b=y+dy;if(a<0||a>7||b<0||b>7)continue;const v=this.board[b*8+a];if(v&&v.c!==p.c){this.captures[p.c].push({t:v.t,c:v.c,ply:this.ply,reason:'hatter-explosion'});if(hasType(v,'k')&&!this.sandbox)this.result={winner:p.c,kind:'Fatality'};this.board[b*8+a]=null;}}}
    }
    return dest;
  }
  applyCore(m,promotion){
    if(m.castle!=null){const king=this.board[m.from],rook=this.board[m.castle],rookTo=m.rookTo??((m.to>>3)*8+(m.to%8===6?5:3));this.board[m.from]=null;this.board[m.castle]=null;this.board[m.to]=king;this.board[rookTo]=rook;king.moved=true;rook.moved=true;this.ep=null;for(const v of this.board)if(hasType(v,'a')&&v.c!==king.c)v.pursuit=this.ply+1;this.last={from:m.from,to:m.to,rookFrom:m.castle,rookTo};this.ply++;this.turn=this.enemy(king.c);return;}

    const step=m.pursuit||m,p=this.board[m.from],royalMove=hasAnyType(p,['k','q']);let captured=this.board[this.captureSquare(m)];if(captured)this.captures[p.c].push({t:captured.t,c:captured.c,ply:this.ply,reason:step.ep!=null?'en-passant':'capture'});this.board[m.from]=null;if(step.ep!=null)this.board[step.ep]=null;
    if(captured)this.board[this.captureSquare(m)]=null;if(hasType(captured,'k')&&this.captureKingMode()&&(!this.sandbox||this.objectiveDefeated(this.enemy(p.c))))this.result={winner:p.c,kind:'King captured'};
    let dest=step.to;
    if(hasType(captured,'s')){const hidden=this.fogReserve?.[captured.c];if(hidden?.sorcerers){hidden.pieces-=hidden.sorcerers;hidden.sorcerers=0;}const other=this.board.findIndex(v=>v?.c===captured.c&&hasType(v,'s'));for(const board of [this.board,this.mirror])for(let i=0;i<board.length;i++){const linked=board[i];if(linked?.c===captured.c&&hasType(linked,'s')){this.captures[p.c].push({t:linked.t,c:linked.c,ply:this.ply,reason:'portal-collapse'});board[i]=null;}}if(other>=0)dest=other;}
    if(hasType(captured,'c'))p.stun=this.ply+2;
    if(m.pursuit)dest=m.to;
    this.board[dest]=p;p.moved=true;
    this.ep=m.double&&!m.pursuit?{to:(m.from+m.to)/2,victim:m.to,c:p.c}:null;
    if(isVoid(captured)){this.captures[this.enemy(p.c)].push({t:p.t,c:p.c,ply:this.ply,reason:'void-retaliation'});this.board[dest]=null;}
    if(this.hasVariant('atomic')&&captured&&!isVoid(captured))atomicExplosion(this,this.captureSquare(m),dest,p.c);
    if(this.board[dest]===p)dest=this.promoteOnSquare(dest,promotion,m);
    if(!this.sandbox&&hasType(p,'d')&&canPromoteFusion(p)&&(dest>>3)===trapDoorBackRank(this,p.c))upgradePart(p,'d','j');
    if(!this.hasVariant('andernach'))this.customOutcome();
    if(royalMove)for(const v of this.board)if(hasType(v,'a')&&v.c!==p.c)v.pursuit=this.ply+1;
    this.last={from:m.from,to:dest};this.ply++;this.turn=this.enemy(p.c);
  }
  play(m,promotion,options={}){if(this.result)return false;if(m.drop){m=legalDeployment(this,m);if(!m)return false;if(this.hasVariant('dice')&&!this.diceMoves().some(v=>v.drop===m.drop&&v.to===m.to))return false;}this.playCore(m,promotion,options);if(this.result)closeDeployment(this);return true;}
  playCore(m,promotion,{deferTerminal=false}={}){
    if(this.result)return;const mover=this.turn,checkerProgress=this.checkersOnly&&(this.board[m.from]?.t==='d'||!!this.board[this.captureSquare(m)]);if(this.orthodox){this.orthodoxRepetitions={...(this.orthodoxRepetitions||{})};if(!Object.keys(this.orthodoxRepetitions).length)this.orthodoxRepetitions[orthodoxKey(this)]=1;this.orthodoxHalfMoves=this.board[m.from]?.t==='p'||this.board[this.captureSquare(m)]?0:(this.orthodoxHalfMoves||0)+1;}this.apply(m,promotion);this.customOutcome();if(this.result)return;if(this.checkersOnly){this.checkersQuietPly=checkerProgress?0:(this.checkersQuietPly||0)+1;const key=checkersKey(checkersBoard(this),this.turn==='w'?1:-1);this.checkersRepetitions={...this.checkersRepetitions,[key]:(this.checkersRepetitions?.[key]||0)+1};if(!this.moves().length)this.result={winner:mover,kind:'No legal moves'};else if(this.checkersRepetitions[key]>=3)this.result={winner:null,kind:'Threefold repetition'};else if(this.checkersQuietPly>=(this.checkersDrawQuietPlies||80))this.result={winner:null,kind:'Forty-move draw'};return;}if(this.hasVariant('dice')){if(!this.dice.length||!this.diceCandidates().length)this.passVariantTurn(false);return;}if(this.hasVariant('fog'))return;if(this.sandboxWild){if(!deferTerminal&&!this.moves().length)this.result={winner:mover,kind:'No legal moves'};return;}
    const markPlane=this.hasVariant('alice')&&!this.board.some(p=>hasType(p,'k')&&p.c===this.turn);if(markPlane)this.swapPlanes();
    const opposing=this.turn,k=this.board.findIndex(p=>hasType(p,'k')&&p.c===opposing),king=this.board[k];
    if(king){const markedBefore=king.marked;if(this.board.some((p,i)=>p?.c===mover&&hasType(p,'a')&&this.attacks(i,k)))king.marked=true;
      if(markedBefore&&this.board.some((p,i)=>p?.c===mover&&hasAnyType(p,['q','r','b','n'])&&this.attacks(i,k))){this.result={winner:mover,kind:'Marked Mate'};if(markPlane)this.swapPlanes();return;}}
    if(markPlane)this.swapPlanes();
    const ownKing=this.board.findIndex(p=>hasType(p,'k')&&p.c===mover);if(!this.orthodox&&(!this.sandbox||this.sandboxUsurpation)&&ownKing===this.kingStarts[this.enemy(mover)]){this.result={winner:mover,kind:'Usurpation'};return;}
    if(!deferTerminal&&!this.moves().length)this.result=this.orthodox&&!this.checked(opposing)?{winner:null,kind:'Stalemate'}:{winner:mover,kind:this.checked(opposing)?'Checkmate':'Surrender'};if(this.orthodox&&!this.result){const key=orthodoxKey(this);this.orthodoxRepetitions[key]=(this.orthodoxRepetitions[key]||0)+1;const draw=orthodoxDraw(this);if(this.orthodoxRepetitions[key]>=3)this.result={winner:null,kind:'Threefold repetition'};else if(draw)this.result={winner:null,kind:draw};}
  }
  diceCandidates(c=this.turn){
    const out=[];for(const m of this.unrestrictedMoves(c)){const type=diceType(movePiece(this,m)),first=this.dice.indexOf(type);if(first<0)continue;let indices=m.voidSacrifice?this.dice.map((_,i)=>i):[first];if(m.castle!=null){const rook=this.dice.findIndex((d,i)=>i!==first&&d==='r');if(rook<0)continue;indices.push(rook);}out.push({...m,dieIndices:indices});}return out;
  }
  dicePlanKey(kind){return kind+JSON.stringify([this.board,this.mirror,this.plane,this.variants,this.dice,this.ep,this.ply,this.turnNumber,this.turn,this.deployment]);}
  diceUsage(){if(!this.dice.length||this.result)return 0;const key=this.dicePlanKey('usage');if(this.dicePlanCache.has(key))return this.dicePlanCache.get(key);let max=0;for(const move of this.diceCandidates()){const next=this.copy();next.apply(move);max=Math.max(max,(move.dieIndices?.length||1)+next.diceUsage());if(max===this.dice.length)break;}if(this.dicePlanCache.size>5000)this.dicePlanCache.clear();this.dicePlanCache.set(key,max);return max;}
  diceCanWin(){if(this.result)return true;if(!this.dice.length)return false;const key=this.dicePlanKey('win');if(this.dicePlanCache.has(key))return this.dicePlanCache.get(key);const candidates=this.diceCandidates().sort((a,b)=>(this.board[this.captureSquare(b)]?.t==='k'?1:0)-(this.board[this.captureSquare(a)]?.t==='k'?1:0));let win=false;for(const move of candidates){const next=this.copy();next.apply(move);if(next.result||next.diceCanWin()){win=true;break;}}if(this.dicePlanCache.size>5000)this.dicePlanCache.clear();this.dicePlanCache.set(key,win);return win;}
  dicePlan(){return {max:this.diceUsage(),win:this.diceCanWin()};}
  diceMoves(c=this.turn){if(this.result)return [];const plans=this.diceCandidates(c).map(move=>{const next=this.copy();next.apply(move);return {move,next,max:move.dieIndices.length+next.diceUsage()};}),max=Math.max(0,...plans.map(p=>p.max));return plans.filter(p=>p.max===max||p.next.result||p.next.diceCanWin()).map(p=>p.move);}
  passVariantTurn(blocked=true){if(this.trapDoor&&!this.trapDoorExternalTurns){finishTrapDoorTurn(this,this.turn,this.trapDoor.turnPlayed);this.trapDoor.turnPlayed=false;if(this.result)return;}if(this.sandbox&&blocked&&!this.unrestrictedMoves('w').length&&!this.unrestrictedMoves('b').length){this.result={winner:null,kind:'Blocked armies'};return;}this.turn=this.enemy(this.turn);if(this.hasVariant('dice')){this.turnNumber++;rollDice(this);}else this.ply++;}
  choose(profile={}){return chooseHatterMove(this,profile).move;}
}

