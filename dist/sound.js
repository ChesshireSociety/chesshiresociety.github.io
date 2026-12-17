// Original procedural Foley. No downloaded recordings or game audio.
function note(ctx,out,time,hz,duration=.15,gain=.07,type='triangle',end=hz){
  const osc=ctx.createOscillator(),amp=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(hz,time);osc.frequency.exponentialRampToValueAtTime(Math.max(20,end),time+duration);amp.gain.setValueAtTime(.0001,time);amp.gain.exponentialRampToValueAtTime(gain,time+.006);amp.gain.exponentialRampToValueAtTime(.0001,time+duration);osc.connect(amp);amp.connect(out);osc.start(time);osc.stop(time+duration+.01);
}
function noise(ctx,out,time,duration,gain,cutoff=800){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(1-i/samples.length);
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();filter.type='lowpass';filter.frequency.value=cutoff;amp.gain.setValueAtTime(gain,time);amp.gain.exponentialRampToValueAtTime(.0001,time+duration);source.buffer=buffer;source.connect(filter);filter.connect(amp);amp.connect(out);source.start(time);source.stop(time+duration+.01);
}
export function scheduleEffect(ctx,out,kind,time=ctx.currentTime){
  switch(kind){
    case 'power':note(ctx,out,time,90,.16,.035,'sine',180);noise(ctx,out,time,.09,.04,800);break;
    case 'pickup':note(ctx,out,time,210,.055,.025,'triangle',150);break;
    case 'place':noise(ctx,out,time,.065,.07,700);note(ctx,out,time,145,.08,.025,'triangle',80);break;
    case 'boot':[262,330,392,523,659].forEach((f,i)=>note(ctx,out,time+i*.12,f,.28,.035,'sine'));note(ctx,out,time+.55,784,.4,.03,'sine');noise(ctx,out,time,.15,.025,1200);break;
    case 'step':noise(ctx,out,time,.065,.12,460);note(ctx,out,time,95,.065,.035,'sine',58);break;
    case 'trapdoor':noise(ctx,out,time,.5,.14,420);note(ctx,out,time,105,.42,.075,'sawtooth',32);for(let i=0;i<4;i++){noise(ctx,out,time+.06+i*.08,.14,.13,900);note(ctx,out,time+.07+i*.08,150-i*24,.17,.04,'triangle',35);}break;
    case 'dice':for(let i=0;i<7;i++){const at=time+i*.048;noise(ctx,out,at,.035,.12-i*.009,1700);note(ctx,out,at,560-i*42,.035,.035,'triangle',150);}break;
    case 'review-up':note(ctx,out,time,660,.12,.03,'sine');note(ctx,out,time+.08,880,.15,.026,'sine');break;
    case 'review-down':note(ctx,out,time,220,.12,.03,'triangle',185);note(ctx,out,time+.07,155,.15,.025,'triangle',120);break;
    case 'move':note(ctx,out,time,620,.065,.055,'triangle',230);noise(ctx,out,time,.045,.13,1200);break;
    case 'capture':noise(ctx,out,time,.12,.21,1200);note(ctx,out,time,170,.14,.09,'triangle',55);note(ctx,out,time+.07,410,.07,.045);break;
    case 'check':note(ctx,out,time,330,.25,.065);note(ctx,out,time+.14,466,.3,.05);break;
    case 'portal':note(ctx,out,time,140,.55,.045,'sine',1120);note(ctx,out,time+.15,880,.55,.04,'sine',180);break;
    case 'unlock':case 'victory':[392,494,587,784].forEach((f,i)=>note(ctx,out,time+i*.11,f,.55,.06,'sine'));noise(ctx,out,time,.2,.07,1800);break;
    case 'loss':[330,294,196].forEach((f,i)=>note(ctx,out,time+i*.18,f,.4,.05,'triangle'));break;
    case 'page':noise(ctx,out,time,.23,.08,2600);noise(ctx,out,time+.12,.12,.06,1800);break;
    case 'chest':noise(ctx,out,time,.3,.14,580);note(ctx,out,time,150,.2,.04,'triangle',95);break;
    case 'glass':[1047,1568].forEach((f,i)=>note(ctx,out,time+i*.025,f,.35,.035,'sine'));break;
    case 'lantern':noise(ctx,out,time,.12,.1,2400);note(ctx,out,time,210,.05,.025);break;
    case 'balance':note(ctx,out,time,740,.16,.04,'sine');note(ctx,out,time+.06,980,.19,.03,'sine');break;
    case 'fire':noise(ctx,out,time,.11,.025,1100);break;
    default:note(ctx,out,time,520,.055,.018,'triangle',390);
  }
}
export class CabinAudio {
  constructor(enabled=true){this.enabled=enabled;this.context=null;this.master=null;this.ambient=null;}
  arm(){if(!this.enabled)return;try{if(!this.context){this.context=new AudioContext();this.master=this.context.createGain();this.master.gain.value=.6;this.master.connect(this.context.destination);}if(this.context.state==='suspended')this.context.resume().catch(()=>{});if(!this.ambient)this.ambient=setInterval(()=>{if(this.enabled&&!document.hidden&&this.context.state==='running')scheduleEffect(this.context,this.master,'fire');},1500);}catch{}}
  setEnabled(value){this.enabled=value;if(value)this.arm();if(this.master){this.master.gain.cancelScheduledValues(this.context.currentTime);this.master.gain.setTargetAtTime(value ? .6 : 0,this.context.currentTime,.015);}if(!value){clearInterval(this.ambient);this.ambient=null;}}
  play(kind){if(!this.enabled)return;this.arm();if(this.context?.state==='running')scheduleEffect(this.context,this.master,kind);}
  note(f,d=.12){if(!this.enabled)return;this.arm();if(this.context?.state==='running')note(this.context,this.master,this.context.currentTime,f,d,.06);}
}
