import {Chesshire} from './engine.js?v=signature-promotions-2';
import {chooseMittensMove} from './mittens-ai.js';
self.onmessage=({data})=>{try{const game=new Chesshire(data.definitions,0);Object.assign(game,data.position);game.history=null;const result=chooseMittensMove(game,data.config,{timeMs:data.timeMs,rootMoves:data.legal,onProgress:result=>self.postMessage({result,interim:true})});self.postMessage({result});}catch(error){self.postMessage({error:String(error.message||error)});}};
