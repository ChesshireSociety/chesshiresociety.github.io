export function nextDealerLine(game,sheets,event,random=Math.random){
 const used=new Set(Array.isArray(game.dealerDialogueUsed)?game.dealerDialogueUsed:[]),pool=sheets.dealerDialogue.find(r=>r.id===event)?.lines||[],available=pool.filter(line=>!used.has(line));let text=available[Math.min(available.length-1,Math.floor(random()*available.length))];
 if(!text){const fallback=sheets.dealerDialogueFallback[0];outer:for(const lead of fallback.leads)for(const thought of fallback.thoughts){const line=lead+' '+thought;if(!used.has(line)){text=line;break outer;}}}
 if(!text)return '';used.add(text);game.dealerDialogueUsed=[...used];game.dealerSpeech=text;return text;
}
