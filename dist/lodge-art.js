import {resident,visibleDoors,canOpenDoor} from './campaign.js?v=hatter-check-recovery-2';
import {drawHatter} from './hatter-art.js';
export function drawResident(ctx,c,x,y,scale=1){
  if(c.appearance==='hatter'){drawHatter(ctx,x,y,scale);return;}
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const r=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  r(11,45,26,18,c.dark);r(7,50,7,13,c.color);r(35,49,7,14,c.color);r(15,47,18,15,c.color);r(21,48,5,13,c.light);r(15,26,20,20,'#b6b4a1');r(13,22,24,7,c.dark);r(15,25,5,8,'#d2d0ba');r(17,34,4,2,'#233331');r(29,34,4,2,'#233331');r(22,41,7,1,'#5f655a');r(12,61,7,3,'#172a29');r(30,61,7,3,'#172a29');
  if(c.appearance==='meridian'){r(12,8,26,19,'#18252c');r(8,25,34,4,'#101b24');r(13,21,24,4,'#c8b68c');r(15,45,19,18,'#1b2934');r(19,46,11,13,'#ece9dc');r(22,47,5,4,'#493c38');r(23,51,3,10,'#493c38');}
  if(c.appearance==='bard'){r(13,15,23,11,c.dark);r(18,7,13,10,c.color);r(9,26,8,22,c.color);r(33,26,7,22,c.dark);r(19,48,12,12,'#dec583');r(21,50,8,8,c.dark);r(24,51,1,4,c.light);r(24,54,3,1,c.light);}
  if(c.appearance==='knight'){r(12,17,25,13,'#778783');r(15,25,20,8,'#566966');r(17,29,17,3,'#243b3a');r(22,9,5,10,c.light);r(27,11,9,4,c.color);r(10,44,26,5,c.color);r(31,45,9,8,c.light);}
  if(c.appearance==='bishop'){r(12,17,26,10,c.color);r(17,11,16,8,c.color);r(22,8,6,7,c.light);r(9,26,7,19,c.dark);r(35,25,6,21,c.dark);r(28,32,6,6,c.light);r(29,33,4,4,'#627383');}
  if(c.appearance==='mason'){r(9,20,31,6,c.light);r(13,13,23,9,c.color);r(16,48,17,15,'#a59c7e');r(18,51,13,8,'#6f745e');r(36,47,3,16,'#a69565');r(32,46,11,5,c.light);}
  if(c.appearance==='queen'){r(12,15,25,13,c.color);for(const a of [12,22,32])r(a,9,5,9,c.light);r(13,25,24,4,c.dark);r(9,42,7,20,c.color);r(35,42,7,20,c.color);r(17,46,16,4,c.light);r(23,49,5,5,'#d5b7a1');}
  if(c.appearance==='guard'){r(10,17,29,23,c.color);r(13,18,23,5,c.light);r(14,28,21,5,'#243a48');for(let a=16;a<35;a+=5)r(a,28,2,5,c.light);r(22,8,5,10,c.light);r(6,49,9,14,c.light);r(7,51,7,8,c.color);}
  if(c.appearance==='assassin'){r(12,16,26,10,c.dark);r(17,9,16,10,c.color);r(8,25,9,21,c.dark);r(34,23,8,25,c.color);r(15,32,20,10,'#b6bbb1');r(17,35,4,2,c.dark);r(29,34,4,2,c.dark);r(26,42,8,2,c.dark);r(13,46,22,5,c.color);}
  if(c.appearance==='sorcerer'){r(12,20,26,6,c.light);r(17,12,17,9,c.color);r(21,6,9,8,c.color);r(15,31,21,8,c.dark);r(16,32,8,6,c.light);r(27,32,8,6,c.light);r(24,35,3,1,c.light);r(8,24,6,22,'#98b8bf');r(35,25,5,24,'#7d9fae');r(22,49,6,7,c.dark);r(24,50,2,4,c.light);}
  ctx.restore();
}
export function drawLodge(ctx,state,sheets,frame){
  const c=resident(sheets,state);const hall=state.room==='hall';
  const r=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  const line=(x1,y1,x2,y2,color,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();};
  const text=(t,x,y,color='#d5c38c',size=6)=>{ctx.fillStyle=color;ctx.font=`${size}px monospace`;ctx.textAlign='center';ctx.fillText(t,x,y);ctx.textAlign='left';};
  r(0,0,480,320,'#101b25');
  for(let y=4;y<20;y++)for(let x=1;x<29;x++){const col=(x+y)%2?'#657173':'#9a9d8e';r(x*16,y*16,16,16,col);r(x*16,y*16,16,1,'#273b4240');if((x*3+y)%7===0)line(x*16+2,y*16+3,x*16+14,y*16+8,'#c5c8af25');}
  r(16,64,448,4,'#c4ae6c');r(16,304,448,4,'#b7a36b');r(16,64,4,244,'#b7a36b');r(460,64,4,244,'#b7a36b');
  r(16,0,448,63,'#24303f');for(let x=16;x<464;x+=32){r(x,0,1,58,'#45505a');r(x+3,8,26,35,'#2b394a');r(x+5,10,22,31,'#1d2b3c');}r(16,55,448,7,'#786a48');r(16,60,448,2,'#d4bb75');
  r(0,0,16,320,'#1a2834');r(464,0,16,320,'#1a2834');
  // Brass pillars, a geometric eye, and a tessellated ceremonial carpet.
  for(const x of [27,437]){r(x,65,15,239,'#263544');r(x+3,69,8,229,'#68747c');r(x+5,71,2,225,'#9ca59f');r(x-2,65,19,6,'#bdab73');r(x-2,298,19,6,'#bdab73');}
  r(170,108,140,146,hall?'#26394b':c.dark);r(173,111,134,140,'#9a8659');r(176,114,128,134,hall?'#304553':c.color);for(let y=120;y<244;y+=14)for(let x=183;x<302;x+=14){r(x,y,3,3,'#d4c58a33');}
  line(240,114,292,211,'#a4a173');line(292,211,188,211,'#a4a173');line(188,211,240,114,'#a4a173');
  ctx.strokeStyle='#c3b47c';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(240,166,26,11,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(240,166,6,0,Math.PI*2);ctx.stroke();
  // A vaulted lodge emblem above the central table.
  line(214,48,240,12,'#b8a268');line(240,12,266,48,'#b8a268');line(266,48,214,48,'#b8a268');ctx.strokeStyle='#d3bd7c';ctx.beginPath();ctx.ellipse(240,35,10,4,0,0,Math.PI*2);ctx.stroke();r(238,33,4,4,'#dfd6a5');
  for(const x of [142,330]){r(x,92,6,22,'#c6b985');r(x-4,111,14,4,'#6c674e');r(x,87+(frame%40<20?0:1),6,6,'#e5d293');}
  r(209,132,70,40,'#292d2d');r(207,128,74,40,'#84734e');r(210,130,68,34,'#a19166');r(213,166,5,14,'#404e4a');r(270,166,5,14,'#404e4a');for(let y=0;y<8;y++)for(let x=0;x<8;x++)r(227+x*4,136+y*3,4,3,(x+y)%2?'#4c6e5b':'#d8d2a2');
  for(const x of [216,271]){r(x,143,3,11,'#d6cda5');r(x,138,3,5,'#f4d89a');r(x+1,136,1,3,'#fff2ba');}
  drawResident(ctx,c,221,80,.68);
  if(hall){
    // The rulebook on a raised lectern in the south-west corner.
    r(95,281,35,18,'#514a3b');r(93,273,39,10,'#a7976a');r(99,272,25,10,'#d3c69c');r(111,273,1,9,'#7f7658');for(let i=0;i<3;i++){r(101,274+i*2,8,1,'#888063');r(114,274+i*2,7,1,'#888063');}r(99,284,4,16,'#5b5c46');r(124,284,4,16,'#5b5c46');
    r(47,99,22,13,'#a3a58d');r(49,101,17,1,'#606e66');r(49,104,15,1,'#606e66');r(49,107,16,1,'#606e66');
  }else{
    // Each chamber has its own material, motif, and furnishings.
    for(const x of [80,370]){r(x,85,26,100,c.dark);r(x+3,87,20,94,c.color);text({knight:'⚑',bishop:'☾',mason:'▤',queen:'♛',guard:'◇',assassin:'✦',sorcerer:'◎',bard:'◡'}[c.appearance],x+13,131,c.light,20);r(x+8,182,10,5,'#bdab78');}
    if(c.appearance==='knight')for(const x of [74,382]){line(x,224,x+18,203,'#c7cdb3',3);line(x+3,216,x+12,225,c.light,2);}
    if(c.appearance==='bishop'){ctx.fillStyle='#9e91c580';ctx.beginPath();ctx.arc(240,60,32,Math.PI,0);ctx.fill();for(let i=0;i<5;i++)r(211+i*13,40,3,23,'#c0b3e5');}
    if(c.appearance==='mason')for(let i=0;i<6;i++)r(78+(i%3)*13,220+(i/3|0)*9,12,8,i%2?'#9aa7a1':'#667d7b');
    if(c.appearance==='queen')for(const x of [95,365]){r(x,212,26,29,'#c1a35c');r(x+3,215,20,23,c.dark);r(x+9,219,9,10,c.light);}
    if(c.appearance==='guard')for(const x of [92,372]){line(x,207,x,250,c.light,2);r(x-6,215,13,21,c.color);r(x-4,217,9,10,c.light);}
    if(c.appearance==='assassin')for(let i=0;i<5;i++){r(92+i*72,252,4,8,'#c7c5ae');r(92+i*72,248,4,4,i%2?c.light:c.color);}
    if(c.appearance==='mad'){ctx.strokeStyle=c.light;ctx.beginPath();ctx.arc(100,228,19,0,Math.PI*2);ctx.stroke();line(100,228,100,212,c.light,2);line(100,228,113,228,c.light,2);}
    if(c.appearance==='sorcerer')for(const x of [94,377]){ctx.strokeStyle=c.light;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,224,15,23,0,0,Math.PI*2);ctx.stroke();r(x-3,248,7,8,c.dark);}
    r(218,296,43,22,'#c1ae74');r(223,297,33,23,'#1e2e3a');text(sheets.puzzles.find(q=>q.opponent===state.room)?.parent==='hall'?'LODGE':'RETURN',240,309,'#c7b47e',6);
    text(c.room.toUpperCase(),240,277,c.light,7);
  }
    if(hall){const door=sheets.lodgeExits[0],x=door.x*16,y=door.y*16; r(x-4,y-8,40,43,'#151f2c');r(x-3,y-8,38,5,'#c3ad6b');r(x-3,y-3,4,36,'#c3ad6b');r(x+31,y-3,4,36,'#c3ad6b');r(x+1,y-2,30,33,state.hatterDefeated?'#749086':'#343d45');text('EXIT',x+16,y-12,'#e3d5a3',6);text(state.hatterDefeated?'↗':'⌑',x+16,y+16,'#e3d5a3',13);if(!state.hatterDefeated){r(x+8,y+21,16,3,'#b8a16a');r(x+14,y+16,4,12,'#b8a16a');}}
    for(const q of visibleDoors(sheets,state)){const op=sheets.characters.find(c=>c.id===q.opponent),x=q.x*16,y=q.y*16;const solved=state.solvedDoors.includes(q.id),earned=state.earned.includes(q.reward);
      r(x-4,y-9,40,43,'#151f2c');r(x-3,y-8,38,5,'#b19b61');r(x-3,y-3,4,36,'#b19b61');r(x+31,y-3,4,36,'#b19b61');r(x+1,y-2,30,33,solved?'#101d2b':op.dark);r(x+4,y+1,24,28,solved?op.dark:op.color);r(x+15,y+1,2,28,'#182c36');r(x+24,y+16,3,3,earned?'#faf2af':solved?'#abd4be':'#d2ba78');
      const icon={n:'♞',b:'♝',r:'♜',q:'♛',g:'▣',a:'▲',s:'●',c:'◡'}[q.reward];text(icon,x+16,y+15,op.light,12);text(q.doorName.toUpperCase(),x+16,y-12,'#d4c28e',5);if(solved){r(x+6,y+26,20,3,earned?'#e4cd88':op.light);}if(!canOpenDoor(sheets,state,q)){r(x+9,y+19,14,3,'#d5c17a');r(x+14,y+15,4,11,'#d5c17a');}
    }
}
