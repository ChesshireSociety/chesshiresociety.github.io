import {chooseDelverMove,loadCheckersTablebase} from './delver-ai.js';
let table=null;
self.onmessage=async({data})=>{try{if(!table){try{table=await loadCheckersTablebase(data.tableFile);}catch{}}const result=chooseDelverMove(data.game,data.config,{timeMs:data.timeMs,tablebase:table,rootMoves:data.legal,onProgress:result=>self.postMessage({result,interim:true})});self.postMessage({result});}catch(e){self.postMessage({error:String(e.message||e)});}};
