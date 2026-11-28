import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Chesshire} from './dist/engine.js';
import {assignCharacterOpening,chooseCharacterOpening,openingPieceIsFresh} from './dist/character-openings.js';
import {snapshotMatch,restoreMatch} from './dist/save-slots.js';
import {freshProgress,createEncounter} from './dist/campaign.js';
import {CHESS960_LAYOUTS} from './dist/chess960.js';
const sheets=JSON.parse(fs.readFileSync('dist/sheets.json')),ids=['n','b','r','q'];
const sq=s=>'abcdefgh'.indexOf(s[0])+(8-Number(s[1]))*8;
function game(id='meridian',color='w',variant='none'){const g=new Chesshire(sheets.pieces,4,[],{w:ids,b:ids},{trialVariant:variant});g.opponent=[...sheets.characters,...sheets.customCharacters].find(c=>c.id===id);g.opponentColor=color;g.playerColor=g.enemy(color);g.challenge={effectiveId:'legendary',scale:2};if(color==='b')g.play(g.moves().find(m=>m.from===sq('a2')&&m.to===sq('a3')));return g;}
let slowest=0;
for(const c of sheets.characters){const progress={};for(let attempt=0;attempt<6;attempt++){const g=game(c.id);assignCharacterOpening(sheets,progress,g);assert.equal(g.characterOpening.id,c.id+'-'+attempt%3);}for(const color of ['w','b'])for(let rotation=0;rotation<3;rotation++){const g=game(c.id,color);assignCharacterOpening(sheets,{openingRotations:{[c.id]:rotation}},g);const start=performance.now(),r=chooseCharacterOpening(g,sheets);slowest=Math.max(slowest,performance.now()-start);assert(r,c.id+' '+color+' '+rotation+' should use an opening');assert(g.moves().some(m=>JSON.stringify(m)===JSON.stringify(r.move)));assert.equal(g.characterOpening.moves,1);}}
console.log('PASS all 30 openings for both colors and persistent three-match rotation; slowest '+slowest.toFixed(1)+'ms');
// An attacked pawn must stop the book, even when it has a defender.
{const g=game('cinder');assignCharacterOpening(sheets,{},g);g.board[sq('e2')]=null;g.board[sq('e4')]={t:'p',c:'w',moved:true};g.board[sq('d7')]=null;g.board[sq('d5')]={t:'p',c:'b',moved:true};assert.equal(chooseCharacterOpening(g,sheets),null);assert(g.characterOpening.closed);g.board[sq('d5')]=null;assert.equal(chooseCharacterOpening(g,sheets),null,'do not reenter book after reacting');}
// The planned pawn advance is illegal to book if it newly hangs that pawn.
{const g=game('cinder');g.board.fill(null);g.board[sq('a1')]={t:'k',c:'w'};g.board[sq('h8')]={t:'k',c:'b'};g.board[sq('e2')]={t:'p',c:'w'};g.board[sq('b7')]={t:'b',c:'b'};assignCharacterOpening(sheets,{},g);assert.equal(chooseCharacterOpening(g,sheets),null);assert(g.characterOpening.closed);}
console.log('PASS existing threats and newly hanging pieces abandon the book permanently');
for(const [id,variant]of [['bastion','atomic'],['oriel','alice'],['nix','fog'],['ravel','dice']]){const g=game(id,'w',variant);assignCharacterOpening(sheets,{},g);const r=chooseCharacterOpening(g,sheets);if(r)assert(g.moves().some(m=>JSON.stringify(m)===JSON.stringify(r.move)));else assert(g.characterOpening.closed);}
for(const rank of CHESS960_LAYOUTS.filter((_,i)=>i%47===0)){const g=new Chesshire(sheets.pieces,4,[],{w:ids,b:ids},{variant:'chess960',backRank:rank});g.opponent=sheets.characters[0];assignCharacterOpening(sheets,{},g);const r=chooseCharacterOpening(g,sheets);if(r)assert(g.moves().some(m=>m.from===r.move.from&&m.to===r.move.to));}
console.log('PASS actual variant legality and sampled randomized back ranks');
{const progress=freshProgress(sheets);Object.assign(progress,{difficulty:'legendary',timeMode:'untimed',earned:ids,solvedDoors:sheets.puzzles.map(p=>p.id),room:'cinder'});const first=createEncounter(sheets,progress,'cinder',undefined,()=>.9);chooseCharacterOpening(first,sheets);const saved=snapshotMatch(first),restored=restoreMatch(saved,sheets,progress);assert.deepEqual(restored.characterOpening,first.characterOpening);const next=createEncounter(sheets,progress,'cinder',undefined,()=>.9);assert.equal(next.characterOpening.id,'cinder-1');assert(!next.characterOpening.closed);assert.deepEqual(freshProgress(sheets).openingRotations,undefined);}
console.log('PASS match restore keeps book progress, next attempt rotates, new saves reset');

// Alice transfer and Fog visibility are tested against the variant's actual rules.
{const g=game('oriel','w','alice');assignCharacterOpening(sheets,{},g);const r=chooseCharacterOpening(g,sheets);assert(r);g.play(r.move);assert(g.mirror[r.move.to]?.c==='w');assert.equal(g.board[r.move.to],null);}
{const g=game('nix','w','fog');assignCharacterOpening(sheets,{},g);const hidden=g.copy();hidden.characterOpening=structuredClone(g.characterOpening);hidden.board[sq('a8')]=null;hidden.board[sq('a6')]={t:'q',c:'b'};const a=chooseCharacterOpening(g,sheets),b=chooseCharacterOpening(hidden,sheets);assert.deepEqual(a?.move,b?.move,'unseen enemy relocation must not affect opening choice');}
// Atomic: a capture next to the king must stop the book even if the king is not its target.
{const g=game('bastion','w','atomic');g.board.fill(null);g.board[sq('e1')]={t:'k',c:'w'};g.board[sq('h8')]={t:'k',c:'b'};g.board[sq('d2')]={t:'p',c:'w'};g.board[sq('e2')]={t:'p',c:'w'};g.board[sq('b4')]={t:'b',c:'b'};assignCharacterOpening(sheets,{},g);assert.equal(chooseCharacterOpening(g,sheets),null);}
console.log('PASS Alice transfer, hidden-information isolation and Atomic king safety');

// Preflight every scripted cell against a full conventional army. The opponent is
// reduced to its distant king so that only the book's own development is tested.
for(const row of sheets.characterOpenings)for(const color of ['w','b']){const g=game(row.opponent);g.board=g.board.map(p=>p?.c!==color&&p?.t!=='k'?null:p);g.turn=color;const plan=color==='w'?row.whiteMoves:row.blackMoves;assert.equal(plan.length,10);for(const notation of plan){const [type,text]=notation.split(':');g.turn=color;g.result=null;const legal=g.moves(),m=text==='OO'?legal.find(m=>m.castle!=null&&m.castleSide==='king'):legal.find(m=>m.from===sq(text.slice(0,2))&&m.to===sq(text.slice(2))&&g.board[m.from]?.t===type&&m.castle==null&&m.portal==null);assert(m,row.id+' '+color+' invalid step '+notation);if(plan.indexOf(notation)<5)assert(openingPieceIsFresh(g,m,plan.indexOf(notation),sheets.characterOpeningRules[0]),'Repeated base opening piece '+row.id);g.apply(m);}}
console.log('PASS all 600 scripted move cells are legal development, including castling');
{const g=game('cinder');g.board=g.board.map(p=>p?.c==='b'&&p.t!=='k'?null:p);assignCharacterOpening(sheets,{},g);for(let i=0;i<10;i++){g.turn='w';g.result=null;const pick=chooseCharacterOpening(g,sheets);assert(pick,'safe opening should continue for ten own moves: '+i);g.play(pick.move);g.turn='w';g.ply=(i+1)*2;}assert.equal(g.characterOpening.moves,10);assert.equal(chooseCharacterOpening(g,sheets),null);assert(g.characterOpening.closed);}
console.log('PASS ten safe opening moves, then automatic return to full search');

for(const variant of ['none','alice']){const g=game('cinder','w',variant),first=g.moves().find(m=>m.from===sq('g1')&&m.to===sq('f3'));g.play(first);g.turn='w';const repeat=g.unrestrictedMoves().find(m=>(m.plane?g.mirror:g.board)[m.from]?.t==='n'&&m.from===sq('f3'));assert(repeat);for(let n=1;n<5;n++)assert.equal(openingPieceIsFresh(g,repeat,n,sheets.characterOpeningRules[0]),false);assert.equal(openingPieceIsFresh(g,repeat,5,sheets.characterOpeningRules[0]),true);}
console.log('PASS first five moves reject reused pieces on both Alice boards; reuse is allowed from move six');
