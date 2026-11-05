import {narrativeState} from './narrative-state.js';
export function chapterPlace(life,chapter,home,copy){if(!['4','5'].includes(life.seed[0]))return home;const state=narrativeState({...life,history:life.history.filter(h=>h.chapter<=chapter)});return state.city==='home'?home:state.city==='campus'?copy.gameUI['near the campus']:copy.gameUI['another city'];}
export function endingMotto(life,book){if(life.presentation!==2)return null;const last=life.history.findLast(h=>h.chapter===6&&h.scene===0);return last?book.chapters[6].options[last.choice]:null;}
export function selectMusic(life,key){if(life.stage==='birth')return 'countdown';if(life.stage==='ending')return 'ending';return life.stage==='choice'&&key?'crisis':'life';}
