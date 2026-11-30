import {hatterIllusionActive} from './hatter-reveals.js?v=hatter-check-recovery-3';
// The Hatter alone uses the optical checker pattern; custom boards keep their selected colors.
export function paintHatterBoard(grid,game,sheets){
 const cfg=sheets.hatterBoardAppearance[0];if(game.opponent?.id!==cfg.id||!hatterIllusionActive(game,'appearance'))return;
 grid.classList.add('hatter-pattern-board');grid.closest('.board-stage')?.classList.add('hatter-pattern-stage');
 grid.style.setProperty('--hatter-square-light',cfg.light);grid.style.setProperty('--hatter-square-dark',cfg.dark);
 const ns='http://www.w3.org/2000/svg',overlay=document.createElementNS(ns,'svg');overlay.classList.add('hatter-corner-pattern');overlay.setAttribute('viewBox','0 0 800 800');overlay.setAttribute('aria-hidden','true');
 for(let y=1;y<8;y++)for(let x=1;x<8;x++){
  const flower=document.createElementNS(ns,'g');flower.setAttribute('transform',`translate(${x*100} ${y*100})`);flower.setAttribute('fill',cfg.cornerRows[y-1][x-1]==='L'?cfg.accentLime:cfg.accentGreen);
  for(let angle=0;angle<360;angle+=90){const petal=document.createElementNS(ns,'path');petal.setAttribute('d',`M0 -2 L-${cfg.accentRadius*.36} -${cfg.accentRadius*.57} L0 -${cfg.accentRadius} L${cfg.accentRadius*.36} -${cfg.accentRadius*.57} Z`);petal.setAttribute('transform',`rotate(${angle})`);flower.append(petal);}overlay.append(flower);
 }grid.append(overlay);
}

export const hatterTableActive=state=>state.room==='hall'&&!!state.meridianDefeated&&!state.hatterDefeated;
const tableTextures=new WeakMap();
export function hatterTableSprite(sprite,state,sheets){
 if(!hatterTableActive(state))return sprite;
 if(tableTextures.has(sprite))return tableTextures.get(sprite);
 const cfg=sheets.hatterBoardAppearance[0],canvas=document.createElement('canvas');canvas.width=sprite.width;canvas.height=sprite.height;const ctx=canvas.getContext('2d');ctx.drawImage(sprite,0,0);
 const [tl,tr,br,bl]=cfg.worldQuad,point=(u,v)=>[canvas.width*((1-v)*(tl[0]+u*(tr[0]-tl[0]))+v*(bl[0]+u*(br[0]-bl[0]))),canvas.height*((1-v)*(tl[1]+u*(tr[1]-tl[1]))+v*(bl[1]+u*(br[1]-bl[1])))];
 const polygon=(pts,fill)=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach(([u,v],i)=>{const p=point(u,v);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.closePath();ctx.fill();};
 for(let y=0;y<8;y++)for(let x=0;x<8;x++)polygon([[x/8,y/8],[(x+1)/8,y/8],[(x+1)/8,(y+1)/8],[x/8,(y+1)/8]],(x+y)%2?cfg.dark:cfg.light);
 const r=cfg.accentRadius/800;for(let y=1;y<8;y++)for(let x=1;x<8;x++){const ink=cfg.cornerRows[y-1][x-1]==='L'?cfg.accentLime:cfg.accentGreen;for(let a=0;a<4;a++){const rot=([u,v])=>{for(let n=0;n<a;n++)[u,v]=[-v,u];return [x/8+u,y/8+v]};polygon([[0,-r*.14],[-r*.36,-r*.57],[0,-r],[r*.36,-r*.57]].map(rot),ink);}}
 ctx.globalAlpha=cfg.worldTextureBlend;ctx.drawImage(sprite,0,0);tableTextures.set(sprite,canvas);return canvas;
}
