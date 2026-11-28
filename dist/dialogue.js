export class DialogueTyper {
  constructor(config,{now=()=>performance.now(),instant=()=>false}={}){this.config=config;this.now=now;this.instant=instant;this.channels=new Map();}
  write(element,text,key='speech'){
    let entry=this.channels.get(key);if(!entry||entry.text!==text){entry={text,letters:Array.from(text),index:0,next:this.now(),element};this.channels.set(key,entry);}entry.element=element;
    element.classList.add('typed-dialogue');element.setAttribute('aria-label',text);element.tabIndex=0;element.setAttribute('role','button');element.setAttribute('aria-description','Reveal the complete dialogue');
    element.onclick=()=>this.finish(key);element.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();this.finish(key);}};
    if(this.instant())entry.index=entry.letters.length;this.paint(entry);return element;
  }
  paint(entry){entry.element.textContent=entry.letters.slice(0,entry.index).join('');entry.element.dataset.typing=String(entry.index<entry.letters.length);}
  tick(now=this.now()){
    for(const entry of this.channels.values()){
      if(entry.element.isConnected===false||entry.index>=entry.letters.length)continue;
      if(this.instant())entry.index=entry.letters.length;
      while(entry.index<entry.letters.length&&now>=entry.next){const letter=entry.letters[entry.index++];entry.next+=this.config.charMs+(/[.!?…]/.test(letter)?this.config.punctuationMs:/[,;:]/.test(letter)?this.config.commaMs:0);}
      this.paint(entry);
    }
  }
  finish(key){const entry=this.channels.get(key);if(entry){entry.index=entry.letters.length;this.paint(entry);}}
  clear(key){if(key)this.channels.delete(key);else this.channels.clear();}
}
