import {Chesshire} from './engine.js?v=signature-promotions-2';
import {chooseHatterMove} from './hatter-ai.js?v=signature-promotions-2';
self.onmessage=({data})=>{try{const game=new Chesshire(data.definitions,0);Object.assign(game,data.position);const result=chooseHatterMove(game,{...data.profile,onIteration:result=>self.postMessage({id:data.id,...result,interim:true})});self.postMessage({id:data.id,...result});}catch(e){self.postMessage({id:data.id,error:String(e.message||e)});}};
