import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Chesshire} from './dist/engine.js';
import {finishTrapDoorTurn,trapDoorActive,trapDoorRemaining,trapDoorEvaluation} from './dist/trap-door.js';
import {chooseHatterMove} from './dist/hatter-ai.js';
import {searchKey} from './dist/legendary-ai.js';
import {stockfishCompatible,stockfishProjection} from './dist/stockfish-bridge.js';
import {createEncounter,normalizeProgress} from './dist/campaign.js';
import {snapshotMatch,restoreMatch} from './dist/save-slots.js';
import {ensureHistory,recordMove,historyPosition} from './dist/match-history.js';
import {KingsHand,makeDeck,kingsHandSnapshot,restoreKingsHand} from './dist/kings-hand.js';
import {MultiGame,makeMultiSetup} from './dist/multi-engine.js';
import {scheduleEffect} from './dist/sound.js';
const s=JSON.parse(fs.readFileSync('dist/sheets.json'));
const put=(g,i,t,c='w',plane=0)=>(plane?g.mirror:g.board)[i]={t,c,moved:true,stun:-1};
function empty(variants=['trapdoor']){const g=new Chesshire(s.pieces,8,undefined,undefined,{variants});g.opponent=s.characters.find(c=>c.id==='ravel');g.board.fill(null);g.mirror.fill(null);put(g,42,'k');put(g,21,'k','b');return g;}
function round(g){finishTrapDoorTurn(g,'w');finishTrapDoorTurn(g,'b');}
{
 let thuds=0,tones=0;const param={setValueAtTime(){},exponentialRampToValueAtTime(){}},node=()=>({connect(){},start(){},stop(){},frequency:param,gain:param});const ctx={currentTime:0,sampleRate:1000,createOscillator(){tones++;return node();},createGain:node,createBuffer:(channels,length)=>({getChannelData:()=>new Float32Array(length)}),createBufferSource(){thuds++;return node();},createBiquadFilter:node};scheduleEffect(ctx,{},'trapdoor');assert.equal(thuds,5);assert.equal(tones,5);assert(s.sounds.some(r=>r.id==='trapdoor'));assert(s.trapDoorRules[0].animationMs>0);
 console.log('PASS trapdoor sound schedules layered creaking/impact Foley through the existing audio master');
}
{
 const g=empty();g.board.fill(null);put(g,42,'k');put(g,21,'k','b');put(g,10,'p');put(g,51,'g','b');g.trapDoor.rounds=11;round(g);assert.equal(g.board[10].t,'q');assert.equal(g.board[51].t,'q');assert.deepEqual(g.kingStarts,{w:52,b:12});assert.equal(g.trapDoor.homes.w,60);assert.equal(g.trapDoor.homes.b,4);
 g.board[10]=null;g.board[51]=null;put(g,18,'p');g.turn='w';assert(g.moves().some(m=>m.from===18&&m.to===10&&m.promotion));
 const takeover=empty();takeover.board.fill(null);put(takeover,12,'k');put(takeover,37,'k','b');takeover.trapDoor.rounds=11;round(takeover);assert.deepEqual(takeover.result,{winner:'w',kind:'Usurpation'});
 const h=empty();h.board.fill(null);put(h,27,'k');put(h,36,'k','b');h.trapDoor.rounds=11;round(h);h.trapDoor.rounds=23;round(h);assert.deepEqual(h.kingStarts,{w:44,b:20});
 const battle=empty();battle.board.fill(null);put(battle,42,'k');put(battle,21,'k','b');battle.campaignPromotions={mode:'h'};put(battle,9,'c');battle.trapDoor.rounds=11;round(battle);assert.equal(battle.board[9].t,'h');
 const portal=empty();portal.board.fill(null);put(portal,42,'k');put(portal,21,'k','b');portal.campaignPromotions={mode:'h'};put(portal,9,'s');put(portal,35,'s');put(portal,36,'r','b');portal.trapDoor.rounds=11;round(portal);assert.equal(portal.board[9],null);assert.equal(portal.board[35].t,'h');assert.equal(portal.board[36],null);
 console.log('PASS inward promotion ranks, immediate exposed-pawn promotion, existing Hatter/Transposition explosions and advancing original-file Usurpation targets');
}
{
 const g=empty();g.orthodox=true;g.board.fill(null);put(g,27,'k');put(g,36,'k','b');
 for(let n=1;n<=48;n++){round(g);if(n<48)assert.equal(g.result,null);if(n%12===0)assert.equal(g.trapDoor.ring,n/12);}
 assert.equal(g.board.filter(Boolean).length,0);assert.equal(g.result.winner,null);
 const mate=empty();mate.board.fill(null);put(mate,0,'k','b');put(mate,18,'k');put(mate,17,'q');mate.play({from:17,to:9});assert.equal(mate.result.kind,'Checkmate');assert.equal(mate.result.winner,'w');assert.equal(mate.trapDoor.ring,0);
 console.log('PASS rings repeat at 12/24/36/48 and an early ordinary checkmate still ends the match');
}
{
 const g=empty();put(g,0,'r');put(g,7,'p','b');put(g,9,'b');
 for(let n=0;n<11;n++)round(g);assert.equal(trapDoorRemaining(g),1);assert(g.board[0]);finishTrapDoorTurn(g,'w');assert.equal(g.trapDoor.ring,0);finishTrapDoorTurn(g,'b');assert.equal(g.trapDoor.ring,1);assert.equal(g.board[0],null);assert.equal(g.board[7],null);assert(g.board[9]);assert.equal(trapDoorRemaining(g),12);assert.equal(g.result,null);
 assert(g.moves().every(m=>trapDoorActive(g,m.to)));assert.equal(g.attacks(9,0),false);
 for(let n=12;n<24;n++)round(g);assert.equal(g.trapDoor.ring,2);assert.equal(g.board[9],null);assert.equal(g.trapDoor.rounds,24);
 console.log('PASS collapse after both playing turns at 12 and 24, all piece types destroyed, absent cells stay unplayable');
}
{
 const g=empty(['trapdoor','alice']);put(g,7,'q','b',1);g.trapDoor.rounds=11;round(g);assert.equal(g.mirror[7],null);assert(g.board[42]);
 const h=empty();h.board.fill(null);put(h,0,'k');put(h,63,'k','b');h.trapDoor.rounds=11;round(h);assert.deepEqual(h.result,{winner:null,kind:'Trap Door'});
 const k=empty();k.board[21]=null;put(k,0,'k','b');k.trapDoor.rounds=11;round(k);assert.equal(k.result.winner,'w');
 console.log('PASS simultaneous collapse on both Alice planes, king destruction wins and simultaneous royal loss draws');
}
{
 const g=empty();put(g,27,'n');put(g,9,'n','b');ensureHistory(g);const before=structuredClone(g.trapDoor);const m=g.moves().find(m=>m.from===27);assert.deepEqual(g.trapDoor,before);g.play(m);recordMove(g,m,{actor:'w',piece:'n',before:empty()},s);assert.deepEqual(g.trapDoor.played,['w']);const h=historyPosition(g.history,1,s);assert.deepEqual(h.trapDoor,g.trapDoor);const clone=g.copy();clone.trapDoor.played.push('b');assert.deepEqual(g.trapDoor.played,['w']);assert.notEqual(searchKey(g),searchKey(clone));assert.equal(stockfishCompatible(g),false);assert.equal(stockfishProjection(g),null);
 const state=normalizeProgress({meridianDefeated:true,room:'ravel',solvedDoors:s.puzzles.map(p=>p.id),earned:['n','b','r','q']},s),match=createEncounter(s,state,'ravel');assert.equal(match.trialVariant,'trapdoor');match.trapDoor.rounds=11;match.trapDoor.played=['w'];const restored=restoreMatch(snapshotMatch(match),s,state);assert.deepEqual(restored.trapDoor,match.trapDoor);
 assert(s.sandboxVariants.some(v=>v.id==='dice'));assert(s.sandboxVariants.some(v=>v.id==='trapdoor'));assert(s.multiVariants.some(v=>v.id==='trapdoor'));
 console.log('PASS Bard assignment, Custom options, independent search state/key, history and saved half-round countdown');
}
{
 // Black must abandon the falling back rank, even when a queen is available to capture.
 const g=empty();g.board.fill(null);put(g,4,'k','b');put(g,42,'k');put(g,0,'r','b');put(g,16,'q');g.turn='b';g.trapDoor.rounds=11;g.trapDoor.played=['w'];
 const before=JSON.stringify(g);for(const id of ['beginner','novice','adept','expert','legendary']){const choice=chooseHatterMove(g,{id,rankChoice:1,timeMs:250,nodeBudget:1000,maxDepth:2,noise:0});assert(choice.move);assert.equal(g.board[choice.move.from].t,'k');const next=g.copy();next.play(choice.move);assert.notEqual(next.result?.winner,'w');assert([...next.board].some(p=>p?.c==='b'&&p.t==='k'));assert(!next.checked('b'));assert.equal(next.trapDoor.ring,1);}assert.equal(JSON.stringify(g),before);
 const safe=g.copy();safe.board[12]=safe.board[4];safe.board[4]=null;assert(trapDoorEvaluation(safe,'b')>trapDoorEvaluation(g,'b'));
 console.log('PASS all AI difficulties escape imminent royal collapse instead of taking material, preserve king safety and never mutate live state');
}
{
 const g=empty(['trapdoor','dice']);put(g,48,'p');g.dice=['p','p'];g.diceRoll=[...g.dice];g.play(g.moves().find(m=>m.from===48&&m.to===40));assert.equal(g.trapDoor.played.length,0);g.play(g.moves().find(m=>m.from===40&&m.to===32));assert.deepEqual(g.trapDoor.played,['w']);assert.equal(g.trapDoor.rounds,0);g.trapDoor.turnPlayed=false;g.passVariantTurn();assert.equal(g.trapDoor.rounds,0);
 console.log('PASS Dice submoves count once at turn end; passing without a play does not advance the collapse');
}
{
 const g=new KingsHand(s,{hatterDefeated:true},{variants:['trapdoor','dice'],playMode:'local',firstTurn:'w'});const card=makeDeck(s).find(c=>c.suit==='diamonds');g.hands={w:[card],b:[]};g.library=makeDeck(s).filter(c=>c.id!==card.id);g.graveyard=[];g.diceDone=false;g.board.dice=['p','p'];g.board.diceRoll=[...g.board.dice];
 const m=g.moves().find(m=>m.handAction==='dice'&&m.from===48&&m.to===40);assert(m);assert(g.move(m,[]));assert.equal(g.board.trapDoor.played.length,0);g.pass();assert.deepEqual(g.board.trapDoor.played,['w']);const restored=restoreKingsHand(s,kingsHandSnapshot(g));assert.deepEqual(restored.board.trapDoor,g.board.trapDoor);restored.pass();assert.equal(restored.board.trapDoor.rounds,0);
 console.log('PASS King’s Hand plus Dice: accepted moves count once, card-only passes do not advance rounds, saved state restores');
}
for(const players of [3,4]){
 const setup=makeMultiSetup(s,players);setup.variants=['trapdoor'];const g=new MultiGame(s,setup);const initial=g.mask.filter(Boolean).length;assert(g.trapDoor.layers.some(i=>i===0));for(let n=0;n<11;n++)for(const seat of g.seats)finishTrapDoorTurn(g,seat.c);assert.equal(g.trapDoor.ring,0);for(const seat of g.seats)finishTrapDoorTurn(g,seat.c);assert.equal(g.trapDoor.ring,1);assert(g.mask.filter((v,i)=>v&&trapDoorActive(g,i)).length<initial);assert(g.boards().flat().every((p,i)=>!p||trapDoorActive(g,i%g.board.length)));const restored=MultiGame.restore(s,g.snapshot());assert.deepEqual(restored.trapDoor,g.trapDoor);
 console.log(`PASS ${players}-army board geometry erodes its actual perimeter once per complete round and survives restore`);
}
