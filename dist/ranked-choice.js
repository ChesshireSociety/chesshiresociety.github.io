// Floors use the same centipawn boundaries as Game Review.
export function chooseRankedCandidate(rows, requestedRank=1, maximumLossCp=Infinity){
 const ranked=rows.slice().sort((a,b)=>b.score-a.score);if(!ranked.length)return null;
 let index=Math.min(Math.max(1,requestedRank),ranked.length)-1;
 while(index>0&&ranked[0].score-ranked[index].score>maximumLossCp)index--;
 return {...ranked[index],rank:index+1,requestedRank,lossCp:ranked[0].score-ranked[index].score};
}
