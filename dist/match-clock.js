import {playerSide,opponentSide} from './match-sides.js?v=signature-promotions-2';
export function createClock(cycle){return cycle?.minutes?{version:2,mode:cycle.id,initialMs:cycle.minutes*60000,incrementMs:cycle.incrementMs||0,remaining:{w:cycle.minutes*60000,b:cycle.minutes*60000},anchor:null,active:null}:null;}
export function clockSnapshot(clock){return clock&&['rapid','blitz','bullet'].includes(clock.mode)&&['w','b'].every(side=>Number.isFinite(clock.remaining?.[side])&&clock.remaining[side]>=0)?{version:clock.version??1,mode:clock.mode,initialMs:clock.initialMs||(clock.mode==='bullet'?120000:clock.mode==='rapid'?600000:300000),incrementMs:clock.incrementMs??(clock.mode==='bullet'?3000:clock.mode==='blitz'?5000:0),remaining:{...clock.remaining},anchor:null,active:null}:null;}
export function migrateClock(clock,cycle){const saved=clockSnapshot(clock);if(!saved||!cycle?.minutes)return saved;if(saved.version===2&&saved.mode===cycle.id)return saved;const oldMinutes=saved.version===1?(saved.mode==='rapid'?10:5):(saved.mode==='blitz'?5:2);return {...createClock(cycle),remaining:Object.fromEntries(['w','b'].map(side=>[side,Math.max(0,cycle.minutes*60000-Math.max(0,oldMinutes*60000-saved.remaining[side]))]))};}
export function tickClock(game,now=Date.now()){
  const c=game?.clock;if(!c||game.result||c.anchor===null)return false;
  const side=c.active;c.remaining[side]=Math.max(0,c.remaining[side]-Math.max(0,now-c.anchor));c.anchor=now;
  if(c.remaining[side]===0){game.result={winner:side==='w'?'b':'w',kind:'Time expired'};c.anchor=null;c.active=null;return true;}return false;
}
export function resumeClock(game,now=Date.now()){if(!game?.clock)return;if(!game.result)tickClock(game,now);if(!game.result){game.clock.anchor=now;game.clock.active=game.turn;}else{game.clock.anchor=null;game.clock.active=null;}}
export function pauseClock(game,now=Date.now()){const expired=tickClock(game,now);if(game?.clock){game.clock.anchor=null;game.clock.active=null;}return expired;}
export function formatClock(ms){const seconds=Math.ceil(Math.max(0,ms)/1000);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
// Charge simulated deliberation once, crediting actual calculation/animation time already spent.
export function chargeComputerThink(game,plannedMs,elapsedMs,now=Date.now()){
  const computer=opponentSide(game);if(!game.clock||game.turn!==computer||game.result)return false;if(tickClock(game,now))return true;
  game.clock.remaining[computer]=Math.max(0,game.clock.remaining[computer]-Math.max(0,plannedMs-Math.max(0,elapsedMs)));
  if(game.clock.remaining[computer]===0){game.result={winner:playerSide(game),kind:'Time expired'};game.clock.anchor=null;game.clock.active=null;return true;}return false;
}
export function computerThinkTime(game,cycles,rules,random=Math.random){
  if(!game.clock)return 0;const row=cycles.find(r=>r.id===game.clock.mode),remaining=game.clock.remaining[opponentSide(game)];
  if(!row)return 0;const material=[...game.board,...game.mirror].filter(Boolean).length,complexity=Math.min(1,material/24),variation=.45+.55*random();
  return Math.max(0,Math.min(row.minThinkMs+(row.maxThinkMs-row.minThinkMs)*complexity*variation,remaining/rules.forecastTurns,remaining*rules.lowTimeFraction));
}

export function awardClockIncrement(game,side){const c=game?.clock;if(!c||!['w','b'].includes(side)||c.remaining[side]<=0)return;const increment=c.incrementMs??(c.mode==='blitz'?5000:c.mode==='bullet'?3000:0),cap=c.initialMs||(c.mode==='bullet'?120000:300000);c.remaining[side]=Math.min(cap,c.remaining[side]+increment);}
