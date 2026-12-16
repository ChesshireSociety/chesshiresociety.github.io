import {MultiGame} from './multi-engine.js?v=dice-control-safety-1';
import {chooseMultiMove} from './multi-ai.js?v=dice-control-safety-1';
self.onmessage=({data})=>{try{const game=MultiGame.restore(data.sheets,data.game),result=chooseMultiMove(game,data.sheets,{timeMs:data.timeMs,rootMoves:data.legal,onProgress:result=>self.postMessage({result,interim:true})});self.postMessage({result});}catch(error){self.postMessage({error:String(error.message||error)});}};
