import fs from 'node:fs';import assert from 'node:assert/strict';
import {Chesshire} from './dist/engine.js';
import {initTerritory,territoryColor,territoryEvaluation} from './dist/territory.js';
import {createEncounter,normalizeProgress} from './dist/campaign.js';
import {snapshotMatch,restoreMatch} from './dist/save-slots.js';
import {searchKey} from './dist/legendary-ai.js';
import {orthodoxKey} from './dist/orthodox-draws.js';
import {stockfishCompatible,stockfishProjection} from './dist/stockfish-bridge.js';
import {chooseHatterMove} from './dist/hatter-ai.js';
import {ensureHistory,recordMove,historyPosition} from './dist/match-history.js';
import {KingsHand,makeDeck} from './dist/kings-hand.js';
const s=JSON.parse(fs.readFileSync('dist/sheets.json'));
const put=(g,i,t,c='w')=>g.board[i]={t,c,moved:true,stun:-1};
function empty(){const g=new Chesshire(s.pieces,0,undefined,undefined,{variants:['territory'],territoryRule:s.territoryRules[0]});g.board.fill(null);put(g,60,'k');put(g,4,'k','b');g.opponent=s.characters.find(c=>c.id==='bastion');initTerritory(g,s.territoryRules[0]);return g;}
{
 const g=empty();g.board.fill(null);put(g,56,'k');put(g,42,'k','b');put(g,49,'b','b');put(g,50,'b','b');put(g,34,'b','b');put(g,43,'n');initTerritory(g);assert(g.checked('w'));assert.equal(g.moves().length,0);g.territory[0][49]='w';assert(g.moves().some(m=>m.from===43&&m.to===49));
 const h=empty();h.board.fill(null);put(h,56,'k');put(h,42,'k','b');put(h,33,'q','b');h.orthodox=true;h.turn='b';initTerritory(h);h.play({from:33,to:41});assert.equal(h.result.kind,'Stalemate');assert.equal(h.result.winner,null);
 console.log('PASS fortification-dependent mate escapes and standard stalemate draws');
}
{
 const g=new Chesshire(s.pieces,0,['p','p','p','p'],{w:['n','b','r','q'],b:['n','b','r','q']},{variants:['territory']});assert(g.territory[0].slice(0,16).every(c=>c==='b'));assert(g.territory[0].slice(16,48).every(c=>c===null));assert(g.territory[0].slice(48).every(c=>c==='w'));g.play({from:52,to:36,double:true});assert.equal(g.territory[0][36],'w');assert.equal(g.territory[0][44],null);g.board[36]=null;assert.equal(g.territory[0][36],'w');g.turn='b';put(g,28,'r','b');g.play({from:28,to:36});assert.equal(g.territory[0][36],'w');assert.equal(g.territory[0][28],null);
 console.log('PASS initial occupied ownership, destination-only claims, permanent ownership after removal and enemy occupation');
}
{
 const rank={p:0,n:1,b:2,r:3,q:4,k:4};let combinations=0;
 for(const attacker of Object.keys(rank))for(const defender of Object.keys(rank))for(const territory of [null,'w','b']){
  const g=empty();put(g,35,attacker);put(g,27,defender,'b');g.territory[0][27]=territory;
  assert.equal(g.canCapture(g.board[35],g.board[27]),territory!=='b'||['q','k'].includes(defender)||rank[attacker]>=rank[defender],`${attacker} against ${defender} on ${territory}`);combinations++;
 }
 const g=empty();put(g,35,'n');put(g,18,'r','b');g.territory[0][18]='b';assert(!g.moves().some(m=>m.from===35&&m.to===18));g.territory[0][18]='w';assert(g.moves().some(m=>m.from===35&&m.to===18));
 console.log(`PASS ${combinations} attacker/defender/territory combinations, queen/king exceptions and forbidden capture destinations`);
}
{
 const g=empty();put(g,63,'r');g.board[60].moved=false;g.board[63].moved=false;g.territory[0][61]=null;g.territory[0][62]=null;const castle=g.moves().find(m=>m.castle===63);assert(castle);g.play(castle);assert.equal(g.territory[0][61],'w');assert.equal(g.territory[0][62],'w');
 const ep=empty();put(ep,28,'p');put(ep,27,'p','b');ep.ep={to:19,victim:27,c:'b'};const m=ep.moves().find(m=>m.from===28&&m.ep===27);assert(m);ep.play(m);assert.equal(ep.territory[0][19],'w');assert.equal(ep.board[27],null);
 const promotion=empty();put(promotion,8,'p');promotion.allowed.w=['q','r','b','n'];const m2=promotion.moves().find(m=>m.from===8&&m.to===0&&m.promotion==='r');assert(m2);promotion.play(m2);assert.equal(promotion.territory[0][0],'w');put(promotion,16,'b','b');assert(!promotion.canCapture(promotion.board[16],promotion.board[0]));
 console.log('PASS castling claims both landings, en passant claims destination, promotions immediately acquire dynamic fortification');
}
{
 const g=empty();put(g,56,'r');ensureHistory(g);const before=g.copy(),m=g.moves().find(m=>m.from===56&&m.to===40);g.play(m);recordMove(g,m,{before,actor:'w',piece:'r'},s);assert.deepEqual(historyPosition(g.history,1,s).territory,g.territory);const copy=g.copy();copy.territory[0][16]='b';assert.equal(g.territory[0][16],null);assert.notEqual(searchKey(g),searchKey(copy));assert.notEqual(orthodoxKey(g),orthodoxKey(copy));assert.equal(stockfishCompatible(g),false);assert.equal(stockfishProjection(g),null);
 const state=normalizeProgress({meridianDefeated:true,earned:['n','b','r','q'],room:'bastion',solvedDoors:s.puzzles.map(q=>q.id)},s),guard=createEncounter(s,state,'bastion');assert(guard.hasVariant('territory'));assert(guard.board.some(p=>p?.t==='g'));assert(guard.board.some(p=>p?.t==='p'));assert.deepEqual(guard.promotionChoices('w'),['q','r','b','n']);assert(guard.orthodox);assert.deepEqual(restoreMatch(snapshotMatch(guard),s,state).territory,guard.territory);
 assert(s.sandboxVariants.some(v=>v.id==='territory'));assert(s.sandboxVariants.some(v=>v.id==='atomic'));
 const safe=empty();put(safe,27,'r');safe.territory[0][27]='w';const hostile=safe.copy();hostile.territory[0][27]='b';assert(territoryEvaluation(safe,'w')>territoryEvaluation(hostile,'w'));
 assert.equal(territoryColor(safe,27,0,false),'#FFDF32');assert.equal(territoryColor(safe,27,0,true),'#ED861E');assert.equal(territoryColor(hostile,27,0,false),'#80CEFF');assert.equal(territoryColor(hostile,27,0,true),'#7838B1');
 console.log('PASS original Guard army/reward integration, standard promotions, independent state, replay, save, AI keys and exact checker colors');
}
{
 const g=empty();put(g,35,'n');put(g,18,'r','b');g.territory[0][18]='b';const choice=chooseHatterMove(g,{id:'legendary',timeMs:150,nodeBudget:500,maxDepth:2});assert(g.moves().some(m=>JSON.stringify(m)===JSON.stringify(choice.move)));assert(!(choice.move.from===35&&choice.move.to===18));assert.equal(g.checked('w'),false);
 const h=new KingsHand(s,{hatterDefeated:true},{variants:['territory'],firstTurn:'w',playMode:'local'}),deck=makeDeck(s);h.hands.w=[deck.find(c=>c.suit==='diamonds')];h.hands.b=[deck.find(c=>c.suit==='joker')];const before=h.board.territory.map(a=>[...a]),move=h.moves().find(m=>m.from===52&&m.to===36);assert(move);h.move(move,h.hands.w.map(c=>c.id));assert.equal(h.board.territory[0][36],'w');h.respond(true);assert.deepEqual(h.board.territory,before);
 console.log('PASS AI chooses legal territory-aware moves; Joker undo restores ownership exactly');
}
