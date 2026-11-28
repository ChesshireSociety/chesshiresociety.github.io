export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function turnPane(values,index){return values.map((v,i)=>(v+(i===index||i===(index+1)%values.length?1:0))%3);}
export function toggleLantern(values,index,size){return values.map((v,i)=>Math.abs(i%size-index%size)+Math.abs(Math.floor(i/size)-Math.floor(index/size))<=1?v^1:v);}
export function balanced(cfg,placements){return [1,2].every(side=>cfg.weights.filter((_,i)=>placements[i]===side).length===cfg.perSide&&cfg.weights.reduce((n,w,i)=>n+(placements[i]===side?w:0),0)===cfg.target)&&placements[cfg.weights.indexOf(cfg.captain)]===1;}
export function crateStart(cfg){const walls=[],crates=[],goals=[];let player;cfg.map.forEach((row,y)=>[...row].forEach((v,x)=>{const at=[x,y];if(v==='#')walls.push(at);if(v==='c')crates.push(at);if(v==='x')goals.push(at);if(v==='@')player=at;}));return {walls,crates,goals,player,width:cfg.map[0].length,height:cfg.map.length};}
export function pushCrate(state,dx,dy){const next=[state.player[0]+dx,state.player[1]+dy],has=(list,p)=>list.some(a=>same(a,p));if(next[0]<0||next[1]<0||next[0]>=state.width||next[1]>=state.height||has(state.walls,next))return state;const crates=state.crates.map(a=>[...a]),index=crates.findIndex(a=>same(a,next));if(index>=0){const to=[next[0]+dx,next[1]+dy];if(has(state.walls,to)||has(crates,to))return state;crates[index]=to;}return {...state,player:next,crates};}
export function foundationsComplete(state){return state.crates.every(p=>state.goals.some(g=>same(g,p)));}
export function invertedRoom(state,rules){return rules.find(r=>r.room===state.room&&state[r.requires]&&!state[r.unless]);}
export function roomDirection(state,rules,d){return invertedRoom(state,rules)?.invertKeyboard?d.map(v=>-v):d;}
