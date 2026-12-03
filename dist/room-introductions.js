import {conversationKey,nextResidentConversation} from './resident-conversations.js';
export function takeRoomIntroduction(sheets,state,character){
 const key=conversationKey(state,character),policy=sheets.roomIntroductions.find(r=>r.id===key&&r.room===state.room&&r.character===character.id);if(!policy)return null;
 const known=new Set(sheets.roomIntroductions.map(r=>r.id));state.seenIntroductions=[...new Set((Array.isArray(state.seenIntroductions)?state.seenIntroductions:[]).filter(id=>known.has(id)))];if(state.seenIntroductions.includes(key))return null;
 const text=nextResidentConversation(sheets,state,character,character.opening);state.seenIntroductions.push(key);return {key,name:character.name,text};
}
