export const titleIsDark=state=>!state.lamp;
export const titleAmbient=(state,cfg)=>state.lamp?cfg.ambientLamp:cfg.ambientDark;
