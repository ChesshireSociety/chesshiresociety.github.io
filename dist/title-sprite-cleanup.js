// Keep the cup's silhouette and antialiasing, discarding detached atlas debris.
export function cleanSpriteAlpha(data,width,height,policy){
 const labels=new Int32Array(width*height),queue=new Int32Array(width*height),sizes=[0];let label=0,largest=0;
 for(let start=0;start<labels.length;start++){
  if(labels[start]||data[start*4+3]<=policy.threshold)continue;
  label++;let head=0,tail=1;queue[0]=start;labels[start]=label;
  while(head<tail){const at=queue[head++],x=at%width,y=Math.floor(at/width);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=x+dx,b=y+dy;if(a<0||a>=width||b<0||b>=height)continue;const next=b*width+a;if(!labels[next]&&data[next*4+3]>policy.threshold){labels[next]=label;queue[tail++]=next;}}}
  sizes[label]=tail;if(tail>sizes[largest])largest=label;
 }
 if(!largest)throw Error('Empty title sprite');
 const keep=new Uint8Array(labels.length),expanded=new Uint8Array(labels.length);
 for(let i=0;i<keep.length;i++)if(labels[i]&&(policy.mode==='largest'?labels[i]===largest:sizes[labels[i]]>=sizes[largest]*policy.minFraction))keep[i]=1;
 for(let at=0;at<keep.length;at++)if(keep[at]){const x=at%width,y=Math.floor(at/width);for(let dy=-policy.fringe;dy<=policy.fringe;dy++)for(let dx=-policy.fringe;dx<=policy.fringe;dx++){const a=x+dx,b=y+dy;if(a>=0&&a<width&&b>=0&&b<height)expanded[b*width+a]=1;}}
 let removed=0;for(let i=0;i<expanded.length;i++)if(!expanded[i]&&data[i*4+3]){data[i*4+3]=0;removed++;}return removed;
}
