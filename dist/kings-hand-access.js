// Access belongs to this setup visit and is never restored from a saved game.
const authorizedVisits=new WeakSet();
export function resetKingsHandAccess(state){if(!state)return;authorizedVisits.delete(state);delete state.kingsHandUnlocked;delete state.kingsHandCodeVersion;}
export function kingsHandCode(state,value,config){if(!state||String(value).trim().toLowerCase()!==config.customCode.toLowerCase())return false;authorizedVisits.add(state);delete state.kingsHandUnlocked;delete state.kingsHandCodeVersion;return true;}
export const hasKingsHandAccess=state=>!!state&&authorizedVisits.has(state);
