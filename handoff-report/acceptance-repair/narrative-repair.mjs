import fs from 'node:fs';
import {newLife,advance,chooseWish,decide} from '../../site/js/engine.js';
import {narrativeState} from '../../site/js/narrative-state.js';
import {chapterFor,memoryVoice,threadText} from '../../site/js/narrative-view.js';
const countries=JSON.parse(fs.readFileSync('content/data/featured-countries.json')).countries,book=JSON.parse(fs.readFileSync('content/story/zh-cn/chapters.json'));
function start(mode='quick',carry=[]){let l=newLife({countries,seed:42,mode,country:'japan',carry});advance(l);chooseWish(l,0);return l;}
function act(l,c){while(l.stage!=='choice'&&!l.completed)advance(l);decide(l,c);advance(l);}
let home=start('full');for(let i=0;i<3;i++){act(home,0);act(home,2);}while(home.stage!=='reader')advance(home);
let thread=start('quick',['wander']);act(thread,0);act(thread,0);let before=narrativeState(thread);decide(thread,2,{thread:'wander'});let after=narrativeState(thread);
let exhausted=start('full'),fates=[];while(!exhausted.completed){if(exhausted.stage==='choice')decide(exhausted,0);else{if(exhausted.stage==='fate')fates.push(exhausted.chapter);advance(exhausted);}}
let infant=start('full');while(infant.stage!=='choice')advance(infant);decide(infant,0);advance(infant);
const out={stayHome:{chapter:home.chapter,state:narrativeState(home),passages:chapterFor(book,home).passages},thread:{label:threadText('wander',true),before,after,shownResult:book.revised.threadResults.wander},exhaustion:{chapters:fates},infant:{chapter:infant.chapter,scene:infant.scene,stage:infant.stage},memoryInJapan:memoryVoice(book,{...home,chapter:2},true)};
fs.writeFileSync('handoff-report/acceptance-repair/narrative-evidence.json',JSON.stringify(out,null,2));console.log(JSON.stringify({homeState:out.stayHome.state.city,threadLabel:out.thread.label,threadEducation:out.thread.after.education,threadAdvocate:out.thread.after.flags.includes('advocate'),fateChapters:fates,infant:out.infant,memory:out.memoryInJapan}));
