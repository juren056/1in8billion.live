// Evidence of authored text volume, never a substitute for reader timing.
import fs from 'node:fs';
import {newLife,advance,chooseWish,decide,interpolate} from '../../site/js/engine.js';
import {rememberIdentity} from '../../site/js/identity.js';
import {chapterFor,memoryVoice,conditionalEcho,readingEchoes,revisedFateText} from '../../site/js/narrative-view.js';
import {narrativeState,pendingFate} from '../../site/js/narrative-state.js';
import {activityKind} from '../../site/js/life-activities.js';
const countries=JSON.parse(fs.readFileSync('content/data/featured-countries.json')).countries;
const policies={home:[0,0,0,0,0,0,0],away:[1,1,1,1,1,1,1],learning:[2,2,2,2,2,2,2],mixed:[0,1,2,1,0,2,2]};
const report={seedVersion:5,scope:'Unique scene renders: authored titles/passages, all alternatives once per decision, the selected outcome with Full result reminders, actual fate interrupts and hooks. Excludes repeated interface, birth metadata, ending UI, rereads and user decision time. Whitespace words / CJK characters are text units, not elapsed minutes.',humanTiming:'pending',languages:{}};
for(const locale of ['en','zh-cn']){
 const book=JSON.parse(fs.readFileSync('content/story/'+locale+'/chapters.json')),zh=locale==='zh-cn',records=[];
 for(const c of countries)for(const mode of ['full','quick'])for(const seed of [11,42,2026])for(const [policy,picks]of Object.entries(policies)){
  const life=newLife({countries,mode,seed,country:c.slug}),parts=[];advance(life);chooseWish(life,1);
  let guard=0,duplicateEchoes=0,suppressedDuplicateEchoes=0;
  while(!life.completed&&guard++<100){
   let ctx=rememberIdentity(book,life,locale),state=narrativeState(life);if(state.city!=='home')ctx.city=state.city==='campus'?(zh?'校园附近':'near the campus'):life.country==='bangladesh'?(zh?'达卡':'Dhaka'):(zh?'另一座城':'another city');
   const ch=chapterFor(book,life),add=t=>{if(t)parts.push(interpolate(t,ctx));};
   if(life.stage==='title'){add(ch.title);add(ch.epigraph);}
   if(life.stage==='reader'){
    ch.passages.forEach(add);add(memoryVoice(book,life,zh));
    const candidates=conditionalEcho(book,life).slice(-2),shown=readingEchoes(book,life,ch.passages);suppressedDuplicateEchoes+=candidates.length-shown.length;for(const e of shown){if(ch.passages.some(p=>interpolate(p,ctx).includes(interpolate(e.text,ctx))))duplicateEchoes++;add(e.text);}
   }
   if(life.stage==='choice'){
    if(life.scene===0){add(ch.question);ch.options.forEach(add);if(mode==='quick'){add(ch.quick);conditionalEcho(book,life).slice(-1).forEach(e=>add(e.text));}}
    else add(book.revised.dayQuestion);
    decide(life,picks[life.chapter]);continue;
   }
   if(life.stage==='result'){
    const h=life.history.at(-1),r=book.revised;
    if(h.scene===1)add(h.choice===0?(activityKind(life)==='early'?r.dayResult[0]:activityKind(life)==='study'?r.studyDay:activityKind(life)==='retired'?r.elderDay:r.workDay):r.dayResult[h.choice]);
    else{add(book.chapterRules[h.chapter][mode==='quick'?'quickResults':'results'][h.choice]);if(mode==='quick')narrativeState(life).events.filter(e=>e.chapter===life.chapter).forEach(e=>add(revisedFateText(book,e,zh)));}
   }
   if(life.stage==='result'&&mode==='full'){add(memoryVoice(book,life,zh));conditionalEcho(book,life).slice(-2).forEach(e=>add(e.text));}
   if(life.stage==='fate')add(revisedFateText(book,pendingFate(life),zh));
   if(life.stage==='hook')add(ch.hook);
   advance(life);
  }
  if(!life.completed)throw Error('Unfinished sample');
  const text=parts.join('\n'),units=zh?(text.match(/[\p{Script=Han}]/gu)||[]).length:text.trim().split(/\s+/).length;
  records.push({country:c.slug,mode,seed,policy,units,duplicateEchoes,suppressedDuplicateEchoes});
 }
 const summaries={};for(const mode of ['full','quick']){const rows=records.filter(r=>r.mode===mode),n=rows.map(r=>r.units).sort((a,b)=>a-b);summaries[mode]={samples:n.length,min:n[0],median:(n[n.length/2-1]+n[n.length/2])/2,max:n.at(-1),duplicateEchoes:rows.reduce((n,r)=>n+r.duplicateEchoes,0),suppressedDuplicateEchoes:rows.reduce((n,r)=>n+r.suppressedDuplicateEchoes,0)};}
 report.languages[locale]={unit:zh?'Han characters':'whitespace-separated words',summaries,records};
}
fs.writeFileSync('handoff-report/checks/reading-volume-v5.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(Object.fromEntries(Object.entries(report.languages).map(([l,r])=>[l,r.summaries]))));
