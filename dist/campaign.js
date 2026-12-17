import {initDeployment,closeDeployment} from './capture-deploy.js?v=territory-trapdoor-1';
import {initHatterReveals} from './hatter-reveals.js?v=signature-promotions-2';
import {catVisitChance} from './great-old-one.js';
import {assignCharacterOpening} from './character-openings.js?v=territory-trapdoor-1';
import {hasVariant} from './trial-rules.js?v=territory-trapdoor-1';
import {timeControl,normalizeRun} from './playthrough.js';
import {playerSide,opponentSide,assignPlayerSide,withOpponentPalette,applyHatterPiecePalette} from './match-sides.js?v=signature-promotions-2';
import {createClock} from './match-clock.js?v=dealer-kings-hand-1';
import {nextHostSetup} from './chess960.js?v=territory-trapdoor-1';
import {Chesshire} from './engine.js?v=territory-trapdoor-1';
export const PIECE_ORDER=['n','b','r','q','g','a','s','c'];
const traditional=['n','b','r','q'];
export function freshProgress(sheets,random=Math.random){return normalizeProgress({difficultyScale:2,progressVersion:4,stage:0,earned:[],wins:0,room:'hall',pos:{x:14,y:15},solvedDoors:[],defeated:[],meridianDefeated:false,transformationSeen:true,hatterDefeated:false,hatterPromotionUnlocked:false},sheets,random);}
export function normalizeProgress(saved,sheets,random=Math.random){
  const input=saved&&typeof saved==='object'?saved:{};
  const legacy=PIECE_ORDER.slice(0,Math.min(7,Math.max(0,Math.floor(Number(input.stage)||0))));
  const earned=[...new Set(Array.isArray(input.earned)?input.earned.map(id=>id==='m'?'c':id):legacy)].filter(id=>PIECE_ORDER.includes(id));
  const meridianDefeated=typeof input.meridianDefeated==='boolean'?input.meridianDefeated:earned.some(id=>['g','a','s','c'].includes(id))||!!input.hatterDefeated;
  const state={...input,progressVersion:4,undoCredits:0,greatOldOneTokens:0,catDefeated:!!(input.catDefeated||input.greatOldOneTokens||input.undoCredits),voidUnlocked:!!(input.catDefeated||input.freePlayShortcut||input.greatOldOneTokens||input.undoCredits),catHasPlayed:!!(input.catHasPlayed||input.undoCredits),catPresent:typeof input.catPresent==='boolean'?input.catPresent:random()<catVisitChance(input,sheets.schrodingerEncounter[0]),cycle:Math.max(0,Math.min(2,Math.floor(Number(input.cycle)||0))),earned,stage:earned.length,wins:Number(input.wins)||0,room:'hall',pos:{x:14,y:15},solvedDoors:[],defeated:[],meridianDefeated,transformationSeen:input.transformationSeen!==false,hatterDefeated:!!input.hatterDefeated,hatterPromotionUnlocked:!!(meridianDefeated||input.hatterPromotionUnlocked||input.hatterDefeated)};
  state.difficulty=input.difficulty==='legendary'&&input.difficultyScale!==2?'expert':input.difficulty;state.difficultyScale=2;state.timeMode=sheets.campaignCycles.some(r=>r.id===input.timeMode)?input.timeMode:(input.timeMode===null?null:(input.difficulty||input.cycle)?sheets.campaignCycles[state.cycle].id:null);state.cycle=state.timeMode?sheets.campaignCycles.findIndex(r=>r.id===state.timeMode):0;state.run=normalizeRun(input.run);
  state.solvedDoors=[...new Set([...(Array.isArray(input.solvedDoors)?input.solvedDoors:[]),...sheets.puzzles.filter(q=>earned.includes(q.reward)).map(q=>q.id)])].filter(id=>sheets.puzzles.some(q=>q.id===id));
  state.defeated=sheets.characters.filter(c=>earned.includes(c.reward)).map(c=>c.id);
  const room=sheets.rooms.find(r=>r.id===input.room);if(room&&(room.id==='hall'||sheets.puzzles.some(q=>q.opponent===room.id&&state.solvedDoors.includes(q.id)&&canOpenDoor(sheets,state,q))))state.room=room.id;
  if(input.pos&&Number.isInteger(input.pos.x)&&Number.isInteger(input.pos.y)&&input.pos.x>=2&&input.pos.x<=27&&input.pos.y>=4&&input.pos.y<=18)state.pos={...input.pos};return state;
}
export function resident(sheets,state){const row=sheets.characters.find(c=>c.id===(state.room==='hall'?(state.meridianDefeated&&!state.hatterDefeated?'hatter':'meridian'):state.room));return state.room==='hall'&&state.hatterDefeated?{...row,opening:sheets.postVictory[0].greeting,rematch:sheets.postVictory[0].invitation}:row;}
export function hostMissingPieces(sheets,state,id){const rule=sheets.hostGates.find(r=>r.id===id);return !rule||state[rule.unless]?[]:rule.requires.filter(p=>!state.earned.includes(p));}
export function canOpenDoor(sheets,state,q){if(q.phase==='hidden')return state.meridianDefeated;return true;}
export function visibleDoors(sheets,state){return sheets.puzzles.filter(q=>q.parent===state.room);}
export function createEncounter(sheets,state,opponentId,formation=['g','a','s','c'],random=Math.random){
  const opponent=withOpponentPalette(sheets,sheets.characters.find(c=>c.id===opponentId));if(!opponent)throw new Error('Unknown resident');
  const host=['meridian','hatter'].includes(opponent.id);const q=sheets.puzzles.find(q=>q.opponent===opponent.id);
  if(!host&&(!q||!canOpenDoor(sheets,state,q)||!state.solvedDoors.includes(q.id)))throw new Error('The trial door is not unlocked');
  if(opponent.id==='hatter'&&!state.meridianDefeated)throw new Error('Meridian has not transformed');
  const yours=[...state.earned];const theirs=opponent.id==='meridian'?traditional:opponent.id==='hatter'?PIECE_ORDER:[...new Set([...state.earned,opponent.reward])];
  const human=assignPlayerSide(sheets.sideAssignment[0],random),computer=human==='w'?'b':'w';
  const game=new Chesshire(sheets.pieces,yours.length,formation,{[human]:yours,[computer]:theirs},host?nextHostSetup(state,opponent.id):{territoryRule:sheets.territoryRules[0],trapDoorRule:sheets.trapDoorRules[0],trialVariant:sheets.trialVariants.find(r=>r.opponent===opponent.id)?.id||'none'});game.playerColor=human;game.opponentColor=computer;game.clock=createClock(timeControl(sheets,state));game.opponent=opponent;initDeployment(game,sheets,state);initHatterReveals(game,sheets.hatterRevealRules?.[0]);applyHatterPiecePalette(sheets,game);game.challenge=challengeDifficulty(sheets,state,opponent);game.rewardHandled=false;game.rulesVersion=4;game.campaignPromotions={mode:state.meridianDefeated?sheets.campaignPromotionRules[0].afterMeridian:host?sheets.campaignPromotionRules[0].meridian:sheets.campaignPromotionRules[0].beforeMeridian,reward:opponent.reward};game.hatterPromotion={w:state.meridianDefeated||state.hatterPromotionUnlocked||opponent.id==='hatter',b:state.meridianDefeated||opponent.id==='hatter'||state.hatterPromotionUnlocked};game.forceHatterPromotion=opponent.id==='hatter';if(game.hasVariant('territory')){game.orthodox=true;game.hatterPromotion={w:false,b:false};}assignCharacterOpening(sheets,state,game);return game;
}
export function resolveEncounter(state,game){
  if(!game.result||game.rewardHandled)return null;game.rewardHandled=true;closeDeployment(game);if(game.mittensChallenge){state.catHasPlayed=true;state.catPresent=false;if(game.result.winner===playerSide(game)){state.catDefeated=true;state.voidUnlocked=true;state.greatOldOneTokens=0;return {kind:'void-unlocked',piece:'v'};}return {kind:'loss',opponent:'mittens'};}if(game.delverChallenge)return {kind:'replay',opponent:'delver'};if(game.sandbox)return {kind:'sandbox',opponent:game.opponent.id,won:game.result.winner===playerSide(game)};if(game.result.winner!==playerSide(game))return {kind:'loss',opponent:game.opponent.id};state.wins++;
  const opponent=game.opponent;
  if(opponent.id==='meridian'){state.meridianDefeated=true;state.hatterPromotionUnlocked=true;state.transformationSeen=false;return {kind:'transformation',opponent:'meridian'};}
  if(opponent.id==='hatter'){state.hatterDefeated=true;state.hatterPromotionUnlocked=true;return {kind:'hatter',opponent:'hatter',piece:'h'};}
  if(!state.earned.includes(opponent.reward)){state.earned.push(opponent.reward);state.stage=state.earned.length;if(!state.defeated.includes(opponent.id))state.defeated.push(opponent.id);return {kind:'earned',piece:opponent.reward,opponent:opponent.id};}
  return {kind:'replay',opponent:opponent.id};
}
export function opponentProfile(base,opponent){return {...base,opponentId:opponent.id,aggression:base.aggression*opponent.kingPressure,style:{development:opponent.development,pawnAdvance:opponent.pawnAdvance,safety:opponent.safety,mobility:opponent.mobility,exchange:opponent.exchange,specialty:opponent.specialty}};}
export function worldObjects(sheets,state){
  const doors=visibleDoors(sheets,state).map(q=>({...q,id:'door-'+q.id,puzzleId:q.id,name:q.doorName,w:2,h:2}));
  const common=[{id:'board',name:resident(sheets,state).name+'’s table',x:13,y:8,w:4,h:3},{id:'resident',name:resident(sheets,state).name,x:14,y:6,w:2,h:2}];
  if(state.room!=='hall')return [...doors,...common,{id:'exit',name:'Return to the previous room',x:14,y:18,w:2,h:1}];
  const kitten=sheets.mittensChallenge[0],dog=sheets.delverChallenge[0];return [...doors,...sheets.lodgeExits,...common,...sheets.furniture,...(state.catPresent!==false?[{id:'mittens',name:'Schrödinger',x:kitten.x,y:kitten.y,w:kitten.width,h:kitten.height}]:[]),...(state.hatterDefeated?[{id:'delver',name:'Pavlov',x:dog.x,y:dog.y,w:dog.width,h:dog.height}]:[])];
}
export function worldBlocked(sheets,state,x,y){const bounds=sheets.worldBounds[0],door=sheets.doorCollision[0];if(x<bounds.minX||x>bounds.maxX||y<bounds.minY||y>bounds.maxY)return true;if(sheets.worldSolids.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h))return true;if(visibleDoors(sheets,state).some(q=>q.wall===door.wall&&y<=q.y&&x>=q.x-door.sidePadding&&x<q.x+door.width+door.sidePadding))return true;return worldObjects(sheets,state).some(o=>{if(o.id==='exit'||o.id==='cycle-exit'&&state.hatterDefeated)return false;if(o.puzzleId&&state.solvedDoors.includes(o.puzzleId)&&canOpenDoor(sheets,state,sheets.puzzles.find(q=>q.id===o.puzzleId)))return false;return x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h;});}

export function challengeDifficulty(sheets,state,opponent){
 const levels=sheets.difficulties,base=levels.findIndex(d=>d.id===state.difficulty),index=base<0?0:base;
 const rule=sheets.challengeRules.find(r=>r.opponent===opponent.id),missing=rule?rule.requires.filter(id=>!state.earned.includes(id)):[];
 const active=missing.length>0,forced=active&&rule.force!=='none',offset=active?rule.stages:0;
 const effective=forced?levels.find(d=>d.id===rule.force):levels[Math.min(levels.length-1,index+offset)];
 return {scale:2,baseId:levels[index].id,effectiveId:effective.id,missing,reason:active?rule.reason:'Selected difficulty; no challenge increase.',ruleId:active?rule.id:'none'};
}
export function encounterProfile(sheets,game){
 let profile=opponentProfile(sheets.difficulties.find(d=>d.id===game.challenge.effectiveId),game.opponent);const pace=sheets.aiPacing.find(p=>p.id===game.trialVariant);
 if(pace&&profile.id!=='legendary')profile={...profile,timeMs:Math.min(profile.timeMs,pace.timeMs),maxDepth:Math.min(profile.maxDepth,pace.maxDepth),nodeBudget:Math.min(profile.nodeBudget,pace.nodeBudget)};
 const skill=hasVariant(game,'alice')?sheets.aliceSkill.find(row=>row.id===profile.id):null;
 if(skill)profile={...profile,timeMs:Math.min(profile.timeMs,skill.timeMs),maxDepth:Math.min(profile.maxDepth,skill.maxDepth),nodeBudget:Math.min(profile.nodeBudget,skill.nodeBudget),noise:skill.noise,aggression:profile.aggression*skill.aggressionScale,mistakeChance:skill.mistakeChance,mistakeWindow:skill.mistakeWindow,overlookMate:skill.overlookMate};
 if(game.opponent.reward!=='none'){const policy=sheets.trialFocus[0];profile={...profile,trialFocus:{...policy,piece:game.opponent.reward},style:{...profile.style,focusPiece:game.opponent.reward,focusRetention:policy.retentionWeight,focusThreat:policy.threatWeight,focusDefender:policy.defenderBonus}};}
 const beginner=sheets.beginnerStyle.find(r=>r.id===profile.id);if(beginner)profile={...profile,...beginner};
 if(profile.id==='legendary')profile={...profile,...sheets.legendarySearch[0],mistakeChance:0,noise:0,aggression:1,style:{},trialFocus:null};
 profile.style={...profile.style,usurpation:sheets.aiObjectives[0]};
 const ranked=sheets.rankedDifficulty?.find(r=>r.id===profile.id);if(ranked)profile={...profile,...sheets.legendarySearch[0],id:profile.id,rankChoice:ranked.rank,rankCandidates:true,requireCompleteRoot:true,noise:0,mistakeChance:0,aggression:1,style:{usurpation:sheets.aiObjectives[0]},trialFocus:null};
 const floor=sheets.rankedFloors?.find(r=>r.id===profile.id);if(floor)profile.maximumLossCp=profile.id==='novice'&&game.aiLastBlunder?sheets.analysisQuality[0].mistakeCp:floor.maximumLossCp;
 return profile;
}

export function nextCycle(){throw new Error('Repeat initiations have been removed; use a new save slot for a new game.');}

export function runtimeSearchProfile(sheets,game){const profile=encounterProfile(sheets,game),mode=game.clock?.mode||'untimed',timing=game.sandbox?sheets.customAiTiming[0]:sheets.engineTiming.find(r=>r.id===mode)||sheets.engineTiming[0],remaining=game.clock?.remaining?.[opponentSide(game)];return {...profile,maxDepth:12,nodeBudget:2000000,timeMs:Math.max(10,Math.min(timing.searchMs,remaining===undefined?Infinity:remaining/timing.clockForecast)),moveLimitMs:timing.moveLimitMs,watchdogGraceMs:200};}

export function lossDoor(sheets,state,game){
 const policy=sheets.chamberAttempts?.[0];if(!policy?.relockAfterLoss||!game?.result||game.result.winner!==opponentSide(game))return null;
 const q=sheets.puzzles.find(q=>q.opponent===game.opponent.id);if(!q||state.room!==q.opponent)return null;
 if(policy.permanentAfterVictory&&(state.earned.includes(q.reward)||state.defeated.includes(q.opponent)))return null;return q;
}
export function exitLostChamber(sheets,state,game){
 const q=lossDoor(sheets,state,game);if(!q)return null;state.solvedDoors=state.solvedDoors.filter(id=>id!==q.id);state.room=q.parent;state.pos=q.x<=2?{x:q.x+2,y:q.y+1}:q.x>=26?{x:q.x-1,y:q.y+1}:{x:q.x,y:q.y+2};return q;
}
