// Three joined 8-file by 4-rank sectors. Paths carry their local frame across
// seams; a central diagonal has two color-preserving continuations.
export const threeIndex=(sector,file,rank)=>sector*32+rank*8+file;
export const threeCell=i=>({sector:Math.floor(i/32),file:i%8,rank:Math.floor(i%32/8)});
export function threeStep(i,df,dr){const {sector,file,rank}=threeCell(i),f=file+df,r=rank+dr;if(f<0||f>7||r<0)return [];if(r<=3)return [{to:threeIndex(sector,f,r),df,dr,flip:1}];if(r!==4||dr!==1)return [];
 if(rank===3&&(file===3&&df===1||file===4&&df===-1))return [1,2].map(offset=>({to:threeIndex((sector+offset)%3,file,3),df:-df,dr:-dr,flip:-1}));
 const neighbor=(sector+(f<4?1:2))%3;return [{to:threeIndex(neighbor,7-f,3),df:-df,dr:-dr,flip:-1}];}
export function threeRay(from,df,dr){const out=[],queue=[{i:from,df,dr,path:[],seen:new Set([from+':'+df+':'+dr])}];while(queue.length){const state=queue.shift();for(const step of threeStep(state.i,state.df,state.dr)){const key=step.to+':'+step.df+':'+step.dr;if(state.seen.has(key))continue;const path=[...state.path,step.to];out.push(path);queue.push({i:step.to,df:step.df,dr:step.dr,path,seen:new Set([...state.seen,key])});}}return out;}
export function threeWalk(from,vectors){let states=[{to:from,flip:1}];for(const [df,dr]of vectors){const next=[];for(const state of states)for(const step of threeStep(state.to,df*state.flip,dr*state.flip))next.push({to:step.to,flip:state.flip*step.flip});states=next;}return states;}
export function threeKnights(from){const out=new Set();for(const a of [[1,0],[-1,0],[0,1],[0,-1]])for(const sign of [-1,1]){const b=[-a[1]*sign,a[0]*sign];for(const path of [[a,a,b],[a,b,a],[b,a,a]])for(const end of threeWalk(from,path))if(end.to!==from)out.add(end.to);}return [...out];}
const rotate=(p,angle)=>({x:p.x*Math.cos(angle)-p.y*Math.sin(angle),y:p.x*Math.sin(angle)+p.y*Math.cos(angle)});
export function threePolygon(layout,index,view=0){const {sector,file,rank}=threeCell(index),height=layout.homeHeight||Math.sqrt(3)*4,seamScale=(3+Math.sqrt(3)*height/4)/4,point=(f,r)=>{const fileX=f-4,t=r/4,x=fileX*(1+(seamScale-1)*t);return rotate({x,y:height*(1-t)+Math.abs(fileX)*seamScale/Math.sqrt(3)*t},(sector-view)*Math.PI*2/3);};return [point(file,rank),point(file+1,rank),point(file+1,rank+1),point(file,rank+1)];}
export function threeCenter(layout,index,view=0){const points=threePolygon(layout,index,view);return {x:points.reduce((n,p)=>n+p.x,0)/4,y:points.reduce((n,p)=>n+p.y,0)/4};}

// Fit an upright 64:80 piece viewport entirely inside its projected square.
// A half-plane bound for every edge keeps all four corners inside at any turn rotation.
export function threePieceFrame(layout,index,view=0,{pieceInset:inset=.9,pieceAspect:aspect=.8}={}){const polygon=threePolygon(layout,index,view),center=threeCenter(layout,index,view);let halfHeight=Infinity;for(let k=0;k<polygon.length;k++){const a=polygon[k],b=polygon[(k+1)%polygon.length],nx=b.y-a.y,ny=a.x-b.x,distance=Math.abs(nx*(center.x-a.x)+ny*(center.y-a.y));halfHeight=Math.min(halfHeight,distance/(Math.abs(nx)*aspect+Math.abs(ny)));}const height=2*halfHeight*inset,width=height*aspect;return {x:center.x-width/2,y:center.y-height/2,width,height};}
