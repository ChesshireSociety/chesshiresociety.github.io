import fs from 'node:fs';
import assert from 'node:assert/strict';
import {MultiGame,ThreeSectorGame,makeMultiSetup,boardMask,homeSquare} from './dist/multi-engine.js';
import {threeCell,threeIndex,threeStep,threeKnights,threePolygon,threePieceFrame} from './dist/three-board.js';
import {chooseMultiMove} from './dist/multi-ai.js';
const s=JSON.parse(fs.readFileSync('dist/sheets.json'));
for(const layout of s.multiBoards.filter(r=>r.players===3))for(let view=0;view<3;view++){
 const edges=new Map();let area=0;
 for(let i=0;i<96;i++){
  const polygon=threePolygon(layout,i,view),frame=threePieceFrame(layout,i,view,s.threeBoardRendering[0]);
  assert(frame.width>0&&frame.height>0);assert(Math.abs(frame.width/frame.height-.8)<1e-9);
  const corners=[[frame.x,frame.y],[frame.x+frame.width,frame.y],[frame.x+frame.width,frame.y+frame.height],[frame.x,frame.y+frame.height]];
  let signed=0;for(let e=0;e<4;e++){const a=polygon[e],b=polygon[(e+1)%4];signed+=a.x*b.y-b.x*a.y;const endpoints=[a,b].map(p=>Math.round(p.x*1e6)+','+Math.round(p.y*1e6)).sort().join('|');edges.set(endpoints,(edges.get(endpoints)||0)+1);}
  area+=Math.abs(signed)/2;
  for(const [x,y]of corners)for(let e=0;e<4;e++){const a=polygon[e],b=polygon[(e+1)%4],cross=(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);assert(cross*Math.sign(signed)>=-1e-8,'Piece viewport stays inside its own square');}
 }
 assert([...edges.values()].every(n=>n===1||n===2));assert.equal([...edges.values()].filter(n=>n===1).length,48,'A closed hexagon has no open internal seams');
 const vertices=[];for(let sector=0;sector<3;sector++){vertices.push(threePolygon(layout,threeIndex(sector,0,0),view)[0],threePolygon(layout,threeIndex(sector,7,0),view)[1]);}vertices.sort((a,b)=>Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x));const hull=Math.abs(vertices.reduce((sum,a,i)=>{const b=vertices[(i+1)%6];return sum+a.x*b.y-b.x*a.y;},0))/2;assert(Math.abs(area-hull)<1e-7,'All 96 cells tile the complete hexagon without gaps or overlap');
}
console.log('PASS 864 projected cells: closed hexagon, joined seams and fitted upright pieces at all rotations and presets');
for(const layout of s.multiBoards){
 const setup=makeMultiSetup(s,layout.players,layout.id),g=new MultiGame(s,setup);
 assert.equal(g.seats.length,layout.players);assert.equal(g.board.filter(Boolean).length,16*layout.players);
 if(layout.players===3){assert(g instanceof ThreeSectorGame);assert.equal(g.mask.length,96);for(let i=0;i<96;i++)assert.equal(threePolygon(layout,i).length,4);}
 for(let c=0;c<layout.players;c++){assert.equal(g.turn,c);assert(g.moves().length);g.play(g.moves()[0]);}
 assert.equal(g.turn,0);const restored=MultiGame.restore(s,g.snapshot());assert.deepEqual(restored.position(),g.position());assert.equal(restored.moves().length,g.moves().length);
 const answer=chooseMultiMove(g,s,{timeMs:80});assert(answer?.move);assert(g.moves().some(m=>JSON.stringify(m)===JSON.stringify(answer.move)));
 const replay=MultiGame.restore(s,{...g.initial,history:[],initial:g.initial});for(const e of g.history)replay.play(e.move);assert.deepEqual(replay.board,g.board);
 for(const seat of g.seats.slice(1)){for(const b of g.boards())for(let i=0;i<b.length;i++)if(b[i]?.c===seat.c&&b[i].t==='k')b[i]=null;g.eliminate();assert(!seat.alive);assert(!g.boards().flat().some(p=>p?.c===seat.c));}
 assert.equal(g.result.winner,0);
}
assert(new MultiGame(s) instanceof ThreeSectorGame);
assert.equal(threeKnights(threeIndex(0,3,3)).length,10);
const center=threeStep(threeIndex(0,3,3),1,1);assert.equal(center.length,2);assert(center.every(e=>(threeCell(e.to).file+threeCell(e.to).rank)%2===0));
console.log('PASS six board layouts, three-sector seams and ten central knight routes, full armies, turns, legal AI, replay/save and king elimination');
function fixture(variants=[]){const setup=makeMultiSetup(s,4,'4-classic');setup.army='empty';setup.variants=variants;const n=14,idx=(x,y)=>y*n+x;setup.board=Array(196).fill(null);for(const [c,x,y]of [[0,6,13],[1,0,6],[2,6,0],[3,13,6]])setup.board[idx(x,y)]={t:'k',c};const g=new MultiGame(s,setup);return {g,idx};}
{
 const {g,idx}=fixture(['alice']);g.board[idx(6,9)]={t:'r',c:0};g.board[idx(6,7)]={t:'s',c:1};g.board[idx(4,6)]={t:'s',c:1};g.mirror[idx(4,6)]={t:'n',c:2};
 assert(!g.moves().some(m=>m.from===idx(6,9)&&m.to===idx(6,7)),'Alice rejects occupied mirror at actual Sorcerer-collapse destination');
 g.mirror[idx(4,6)]=null;const m=g.moves().find(m=>m.from===idx(6,9)&&m.to===idx(6,7));assert(m);g.play(m);assert.equal(g.mirror[idx(4,6)].t,'r');assert(!g.boards().flat().some(p=>p?.c===1&&p.t==='s'));
}
{
 const {g,idx}=fixture(['atomic']);g.board[idx(5,12)]={t:'r',c:0};g.board[idx(6,12)]={t:'p',c:1};assert(!g.moves().some(m=>m.from===idx(5,12)&&m.to===idx(6,12)),'Atomic cannot destroy own only king');
}
{
 const setup=makeMultiSetup(s,3);setup.army='checkers';const g=new MultiGame(s,setup);assert.equal(g.board.filter(Boolean).length,36);assert(g.board.every((p,i)=>!p||(threeCell(i).file+threeCell(i).rank)%2===1));assert(g.moves().length);
}
{
 const {g,idx}=fixture(['dice']);g.board[idx(6,12)]={t:'h',c:0};g.board[idx(5,12)]={t:'c',c:0};g.roll();assert(g.dice.every(t=>['p','k'].includes(t)));assert.equal(g.dice.length,3);assert(g.moves().length);
}
console.log('PASS Alice actual landing protection, network collapse, Atomic king safety, three-sector checker colors and surviving-piece Dice faces');
