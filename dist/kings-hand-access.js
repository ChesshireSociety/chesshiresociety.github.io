export function kingsHandCode(state,value,config){if(String(value).trim().toLowerCase()!==config.customCode.toLowerCase())return false;state.kingsHandUnlocked=true;state.kingsHandCodeVersion=config.customCodeVersion;return true;}
export const hasKingsHandAccess=(state,config)=>state.kingsHandUnlocked===true&&state.kingsHandCodeVersion===config.customCodeVersion;
