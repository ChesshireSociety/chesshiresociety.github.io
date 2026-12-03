import {titleIsDark,titleAmbient} from './dist/title-light-state.js';
import {titleFlashGate,isTitleFlashPassword} from './dist/title-flash.js';
import fs from 'node:fs';import assert from 'node:assert/strict';import {scheduleEffect} from './dist/sound.js';
const s=JSON.parse(fs.readFileSync('dist/sheets.json')),config=s.titleScreen[0];
for(const file of [config.background,config.props]){const data=fs.readFileSync('dist/'+file);assert.equal(data.toString('ascii',1,4),'PNG');assert(data.readUInt32BE(16)>1000);assert(data.readUInt32BE(20)>700);}const atlas=fs.readFileSync('dist/'+config.props);assert.equal(atlas[25],6,'Prop atlas must preserve RGBA transparency');assert.equal(s.titleProps.length,7);const cells=new Set();for(const row of s.titleProps){assert(row.col>=0&&row.col<config.columns&&row.row>=0&&row.row<config.rows);assert(row.x-row.width/2>=0&&row.x+row.width/2<=100);assert(row.y-row.height/2>=0&&row.y+row.height/2<=100);cells.add(row.col+','+row.row);}assert.equal(cells.size,7);console.log('PASS title assets, alpha atlas, independent sprite rows and initial positions');
const frequencies=[],param=()=>({setValueAtTime(v){frequencies.push(v);},exponentialRampToValueAtTime(){}}),node=()=>({connect(){},start(){},stop(){}}),ctx={currentTime:0,sampleRate:8000,createBuffer:(_c,n)=>({getChannelData:()=>new Float32Array(n)}),createBufferSource:node,createBiquadFilter:()=>({...node(),frequency:param()}),createGain:()=>({...node(),gain:param()}),createOscillator:()=>({...node(),frequency:param()})};scheduleEffect(ctx,{},'boot');for(const frequency of [262,330,392,523,659,784])assert(frequencies.includes(frequency));console.log('PASS startup sound schedules the complete synthesized boot melody');

const once=titleFlashGate();assert(once.consume());assert(!once.consume());assert(titleFlashGate().consume());assert.equal(s.titleFlash[0].durationMs,1000);assert.equal(s.titleFlash[0].password,'knightvision');assert(fs.existsSync('dist/'+s.titleFlash[0].file));assert.equal(s.titleNotes[0].text,'I see you');assert.equal(s.titleNotes[0].requiresDark,true);console.log('PASS one-use title-visit flash gate, exact 1000ms configuration, supplied image and darkness-only glowing ink');

for(const word of ['knightvision','knight vision','KNIGHT VISION',' KnightVision '])assert(isTitleFlashPassword(word,s.titleFlash[0]));assert(!isTitleFlashPassword('night',s.titleFlash[0]));console.log('PASS spaced and unspaced passwords resolve to the same once-per-visit flash');

assert(!isTitleFlashPassword('nightsky',s.titleFlash[0]));assert(!isTitleFlashPassword('night sky',s.titleFlash[0]));

const lc=s.titleLightControls[0];assert(!titleIsDark({lamp:true}));assert(titleIsDark({lamp:false}));assert(titleAmbient({lamp:true},lc)>titleAmbient({lamp:false},lc));assert(!s.titleProps.some(r=>r.id==='candle'));assert(s.titleLights.every(r=>r.kind==='lamp'));console.log('PASS lamp-only darkness and title lighting; candle removed');

for(const oldPassword of ['nightvision','night vision','NIGHT VISION'])assert(!isTitleFlashPassword(oldPassword,s.titleFlash[0]));
