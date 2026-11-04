import {seedNumber} from './seed.js';
export const AGES=[2,9,14,24,42,55,72];
export const THREADS={belong:{chapters:[1,4],effect:'familySupport'},wander:{chapters:[2,3],effect:'distantContact'},learn:{chapters:[2,4],effect:'mentor'},balance:{chapters:[3,5],effect:'sharedCare'},'a-voice-for-you':{chapters:[2],effect:'advocate'}};
export function availableThreads(life){return(life.carry||[]).filter(id=>THREADS[id]?.chapters.includes(life.chapter)&&!life.history.some(h=>h.thread===id));}
function initial(life){return{city:'home',education:'preschool',work:'none',memory:null,household:['precarious','settled','comfortable'][seedNumber(life)%3],relationships:{mother:2,friend:2,child:0},flags:[],goals:{care:0,explore:0,learn:0},energy:3,events:[],timeline:[{chapter:0,age:0,cause:'origin',id:'birth'}]};}
const put=(s,flag)=>{if(!s.flags.includes(flag))s.flags.push(flag);};
function applyThread(s,id,ch,revised=false){const effect=THREADS[id]?.effect;if(!effect)return;put(s,effect);if(effect==='advocate')s.relationships.mother++;if(effect==='familySupport'){if(ch<4)s.relationships.mother++;else s.relationships.child++;if(revised)s.goals.care++;}if(effect==='distantContact')s.relationships.friend++;if(effect==='mentor')s.goals.learn++;if(effect==='sharedCare')s.goals.care++;}
export function narrativeState(life){const s=initial(life);for(const h of life.history){const c=h.choice,ch=h.chapter;if(h.scene===1){const prior=s.energy,revised=life.seed[0]==='5';s.energy=Math.max(0,Math.min(3,s.energy+(revised&&c===1?0:c===2?1:-1)));if(revised&&s.energy>=2)s.fatigueActive=false;if(s.energy===0&&(!revised||prior>0&&!s.fatigueActive)){if(!revised||ch>=3&&ch<6)s.work='recovering';s.relationships.friend=Math.max(0,s.relationships.friend-1);s.events.push({chapter:ch,id:'exhaustion',cause:'choice'});put(s,'exhaustion:'+ch);if(revised)s.fatigueActive=true;}continue;}
 if(h.thread&&life.seed[0]==='5'){applyThread(s,h.thread,ch,true);s.timeline.push({chapter:ch,age:AGES[ch],cause:'choice',id:'thread:'+h.thread,choice:c,thread:h.thread});continue;}
 if(ch===0){s.memory=['voice','boat','light'][c];s.goals[['care','explore','learn'][c]]++;}
 if(ch===1){if(c===0||c===2){s.education='primary';put(s,'schoolAccess');s.goals.learn++;}if(c===0)s.relationships.mother--;if(c===1){s.education='home';s.work='family';s.goals.care++;}if(c===2)put(s,'communitySupport');}
 if(ch===2){if(c===0){s.education='vocational';s.work='family';s.goals.care++;s.relationships.mother++;}if(c===1){s.city='away';s.work='apprentice';s.goals.explore+=2;s.relationships.friend++;}if(c===2){s.education='secondary';s.goals.learn+=2;if(s.memory==='voice'&&s.flags.includes('schoolAccess'))put(s,'advocate');}}
 if(ch===3){if(c===0){s.city='home';s.work='local';s.goals.care++;}if(c===1){s.city='away';s.work='career';s.goals.explore+=2;s.relationships.friend--;}if(c===2){s.city='campus';s.education='higher';s.goals.learn+=2;if(life.seed[0]==='5')s.work='none';}if(seedNumber(life)%7===3&&(life.seed[0]!=='5'||c!==2&&['local','career'].includes(s.work))){s.work='paused';s.events.push({chapter:ch,id:'unexpectedClosure',cause:'luck'});put(s,'unexpectedClosure');}}
 if(ch===4){s.relationships.child=1;if(c===0){s.work='reducedHours';s.goals.care+=2;s.relationships.child++;}if(c===1){s.work='promotion';s.city='away';s.goals.explore+=2;s.relationships.child--;}if(c===2){s.goals.learn+=2;put(s,'childAccess');if(s.flags.includes('advocate'))put(s,'echoChain');}}
 if(ch===5){if(c===0){s.city='home';s.goals.care+=2;s.relationships.mother++;}if(c===1){s.city='away';s.goals.explore++;s.relationships.mother--;}if(c===2){s.goals.care++;s.goals.learn++;put(s,'sharedCare');}}
 if(ch===6){s.goals[['care','explore','learn'][c]]+=2;s.epitaph=['care','explore','learn'][c];}
 if(h.thread)applyThread(s,h.thread,ch);
 s.timeline.push({chapter:ch,age:AGES[ch],cause:'choice',id:'choice:'+ch,choice:c,...(h.thread?{thread:h.thread}:{})});}
 return s;
}
export function narrativeEnding(life){const state=narrativeState(life),scores=state.goals,max=Math.max(...Object.values(scores)),winning=Object.keys(scores).filter(k=>scores[k]===max),path=winning.length!==1?'balance':{care:'belong',explore:'wander',learn:'learn'}[winning[0]],rare=state.flags.includes('echoChain'),wish=['care','explore','learn'][life.wish],score=Math.max(1,Math.min(5,Math.ceil(scores[wish]/2)));
 return{id:life.country+':'+life.wish+':'+(rare?'echo':path),path,wish:life.wish,score,rare,thread:rare?'a-voice-for-you':path};
}
export function pendingFate(life){if((life.narrativeVersion!==2||!['4','5'].includes(life.seed[0]))||life.mode==='quick')return null;const state=narrativeState(life);return state.events.find(e=>e.chapter===life.chapter&&!life.seenEvents?.includes(e.chapter+':'+e.id))||null;}
