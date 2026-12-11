import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createNewLife, hydrateLife, resolveDecision, stepYear, pickAutoOptionIndex,
  getDominantTrack, evalCheckChance, setStoryPack
} from '../site/js/sim-engine.js';
import {buildBigDecisions, locText} from '../site/js/sim-events.js';
import {setSimLocalePack, tSim, localizedCountryName, loadSimLocalePack} from '../site/js/sim-i18n.js';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const {countries} = read('content/data/world-countries.json');
const pack = read('content/data/story-pack.json');
const english = read('content/data/story-locales/en.json');
const birth = (seed = 42, locale = 'en') => createNewLife({countries, options:{seed, forcedCountryId:'JPN'}, locale});
const withCards = (ids, fn) => {
  setStoryPack({...pack, decisions:pack.decisions.filter(d => ids.includes(d.id))});
  try { return fn(); } finally {setStoryPack(pack);}
};
setStoryPack(pack);
setSimLocalePack('en', english, english);

test('age two director selects distinct urban affluent and rural household cards', () => {
  setStoryPack(pack);
    const urban = birth(), rural = birth();
    urban.age=rural.age=2;urban.urban=true;urban.quintile=5;rural.urban=false;rural.quintile=1;
    const a=buildBigDecisions(urban,'en'), b=buildBigDecisions(rural,'en');
    assert.equal(a.cardId,'age2_urban_affluent');assert.equal(b.cardId,'age2_rural_hearth');
    assert.equal(a.id,b.id,'age2 variants share one completion slot');
    resolveDecision(urban,a,0);assert.equal(buildBigDecisions(urban,'en'),null);
});

test('track points accumulate, clamp, survive old saves and unlock later storylets', () => {
  const life=birth();delete life.tracks;delete life.storyQueue;delete life.activeArcTag;hydrateLife(life);
  assert.deepEqual(Object.values(life.tracks),[0,0,0,0,0,0]);assert.deepEqual(life.storyQueue,[]);
  assert.equal(getDominantTrack(life),null);
  const choose=(id,tracks)=>resolveDecision(life,{id,title:id,options:[{id:'a',label:'A',tracks}]},0);
  choose('first',{academic:1});assert.equal(getDominantTrack(life),null);
  choose('second',{academic:2,risk:1});assert.equal(life.activeArcTag,'academic');
  assert.equal(life.tracks.academic,3);
  life.age=17;
  withCards(['track_academic_olympiad'],()=>assert.equal(buildBigDecisions(life,'en').track,'academic'));
  choose('clamp',{academic:100,risk:-10,invalid:40});
  assert.equal(life.tracks.academic,20);assert.equal(life.tracks.risk,0);assert(!('invalid' in life.tracks));
  assert.equal(hydrateLife(JSON.parse(JSON.stringify(life))).activeArcTag,'academic');
});

test('director weighting favors the dominant track without consuming supplied RNG',()=>{
  const cards=['academic','craft'].map(track=>({id:track,track,weight:10,title:{en:track},prompt:{en:track},options:[{id:'a',label:{en:'A'}}]}));
  setStoryPack({decisions:cards});
  try {
    let academic=0;
    for(let seed=1;seed<=300;seed++){
      const life=birth(seed);life.tracks.academic=4;
      const a=buildBigDecisions(life,'en',()=>{throw Error('external RNG consumed');});
      assert.deepEqual(a,buildBigDecisions(life,'en'));
      if(a.cardId==='academic')academic++;
    }
    assert(academic>180&&academic<260,`weighted academic draws: ${academic}/300`);
  } finally {setStoryPack(pack);}
});

test('stat and hobby locks reject manual execution and unlock at exact thresholds',()=>{
  withCards(['track_craft_commission','track_academic_grant'],()=>{
    const life=birth();life.age=24;life.tracks.craft=3;life.hobby.level=2;
    let d=buildBigDecisions(life,'en');assert(d.options[0].locked);assert.match(d.options[0].lockReason,/Lv.3/);
    hydrateLife(life);const before=JSON.stringify(life);assert.deepEqual(resolveDecision(life,d,0),{ok:false,locked:true});assert.equal(JSON.stringify(life),before);
    life.hobby.level=3;d=buildBigDecisions(life,'en');assert(!d.options[0].locked);assert(d.options[0].unlockedSpecial);
    life.storyQueue=[{id:'track_academic_grant',minAge:24,maxAge:27,sourceAge:17,sourceLabel:'Study'}];life.stats.knowledge=59;
    d=buildBigDecisions(life,'en');assert.equal(d.cardId,'track_academic_grant');assert(d.options[0].locked);
    life.stats.knowledge=60;d=buildBigDecisions(life,'en');assert(!d.options[0].locked);
  });
});

test('automatic selection falls back from locked choice to an available option',()=>{
  const life=birth();const d={id:'auto',title:'Auto',options:[{id:'locked',label:'Locked',locked:true,delta:{health:-99}},{id:'open',label:'Open',delta:{knowledge:3}}]};
  const result=resolveDecision(life,d,0,'en',true);assert(result.ok);assert.equal(life.decisions.at(-1).optionId,'open');
  assert.deepEqual(resolveDecision(life,d,0),{ok:false,alreadyResolved:true});
});

test('probability formula retains both stats, track, quintile and hobby weights and bounds',()=>{
  const life=birth();life.stats.knowledge=70;life.stats.social=60;life.tracks.academic=3;life.quintile=4;life.hobby.level=3;
  assert.equal(evalCheckChance({base:.3,stat:'knowledge',statWeight:.005,stat2:'social',stat2Weight:.004,track:'academic',trackWeight:.02,quintileWeight:.03,hobbyWeight:.02},life),.57);
  assert.equal(evalCheckChance({base:-10},life),.1);assert.equal(evalCheckChance({base:10},life),.95);assert.equal(evalCheckChance(null,life),1);
});

test('deterministic checks exercise success/failure deltas, tracks and sequel queues',()=>{
  const seen=new Set();
  for(let seed=1;seed<100&&seen.size<2;seed++){
    const a=birth(seed),b=birth(seed);a.age=b.age=20;
    const d={id:'branch',title:'Branch',options:[{id:'risk',label:'Try',check:{base:.5},delta:{knowledge:1},tracks:{academic:1},onSuccess:{delta:{knowledge:5},tracks:{academic:3},queue:[{id:'good',delayMin:4,delayMax:8}],text:'Success'},onFail:{delta:{knowledge:-2},tracks:{academic:2},queue:[{id:'retry',delayMin:2,delayMax:3}],text:'Failure'}}]};
    const initial=a.stats.knowledge;const result=resolveDecision(a,d,0),other=resolveDecision(b,d,0);
    assert.deepEqual(result,other);assert.deepEqual(a,b);const passed=result.checkResult.passed;seen.add(passed);
    assert.equal(a.stats.knowledge,Math.max(5,Math.min(100,initial+(passed?5:-2))));
    assert.equal(a.tracks.academic,passed?3:2);assert.equal(a.storyQueue[0].id,passed?'good':'retry');
    assert.equal(a.storyQueue[0].sourceAge,20);assert.equal(a.log.at(-1).kind,passed?'check-pass':'check-fail');
  }
  assert.equal(seen.size,2);
});

test('due sequels win over ordinary cards, record causal history once and expired queues clear',()=>{
  const life=birth();life.age=40;life.storyQueue=[{id:'track_craft_exhibit',minAge:34,maxAge:58,sourceAge:22,sourceLabel:'Commission',sourceDecisionId:'craft'}];
  const d=buildBigDecisions(life,'en');assert.equal(d.cardId,'track_craft_exhibit');assert.equal(d.echoSource.age,22);
  resolveDecision(life,d,0);resolveDecision(life,d,0);assert.equal(life.causalHistory.length,1);assert.equal(life.storyQueue.length,0);
  life.storyQueue=[{id:'expired',minAge:1,maxAge:39}];stepYear(life,'en');assert.equal(life.storyQueue.length,0);
});

test('debt and burnout crises require their exact numeric eligibility boundaries',()=>{
  for(const id of ['crisis_debt','crisis_burnout'])withCards([id],()=>{
    const card=pack.decisions.find(d=>d.id===id);const life=birth();life.age=card.minAge;
    for(const [k,v]of Object.entries(card.statMax||{}))life.stats[k]=v;
    const d=buildBigDecisions(life,'en');assert.equal(d.cardId,id);assert(d.crisis);
    for(const [k,v]of Object.entries(card.statMax||{})){life.stats[k]=v+1;assert.equal(buildBigDecisions(life,'en'),null);life.stats[k]=v;}
    life.age=card.minAge-1;assert.equal(buildBigDecisions(life,'en'),null);
  });
});

test('all eleven locale packs complete full lives without missing keys or placeholders',()=>{
  let reference;
  for(const locale of ['en','zh-cn','zh-tw','ja','ko','es','pt-br','fr','de','ru','th']){
    const dict=read(`content/data/story-locales/${locale}.json`);setSimLocalePack(locale,dict,english);
    const life=birth(1234,locale);
    for(let guard=0;guard<115&&!life.died;guard++){
      const result=stepYear(life,locale,countries[0]);
      if(result.decision)resolveDecision(life,result.decision,pickAutoOptionIndex(result.decision),locale,true,'',countries);
    }
    assert(life.died,locale);assert(life.grain);assert(life.log.length>20);
    const numeric={age:life.age,stats:life.stats,tracks:life.tracks,choices:life.decisions.map(d=>[d.id,d.optionId,d.checkResult])};
    if(reference)assert.deepEqual(numeric,reference,`${locale}: translation must not change gameplay`);else reference=numeric;
    const texts=[...life.log.map(x=>x.text),locText(life.grain,locale),...life.peers.map(p=>locText(p.status,locale)),life.funeralText];
    for(const text of texts){assert.equal(typeof text,'string');assert(!/undefined|\b(?:ui|data)\.[a-zA-Z]|\{(?:v\d+|name|country|hobby|friend|spouse)\}/.test(text),`${locale}: ${text}`);}
    if(locale!=='en')assert.notEqual(tSim('ui.checkChance',{pct:50}),english.ui.checkChance.replace('{pct}',50));
    assert(localizedCountryName(countries[0],locale));
  }
  setSimLocalePack('en',english,english);
});

test('all extracted source and story message keys resolve in every locale',()=>{
  const keys=new Set();
  const walk=obj=>{if(!obj||typeof obj!=='object')return;if(obj.i18nKey)keys.add(obj.i18nKey);for(const value of Object.values(obj))if(value&&typeof value==='object')walk(value);};
  walk(pack);
  for(const file of ['sim-ui','sim-data','sim-events','sim-engine','sim-art','sim-charts','home-ui','collection-ui']){
    const source=fs.readFileSync(`site/js/${file}.js`,'utf8');
    for(const m of source.matchAll(/(?:i18nKey:\s*|tSim\()'((?:ui|data)\.[^']+)'/g))if(!/[._]$/.test(m[1]))keys.add(m[1]);
  }
  assert(keys.size>400);
  for(const locale of ['en','zh-cn','zh-tw','ja','ko','es','pt-br','fr','de','ru','th']){
    const dict=read(`content/data/story-locales/${locale}.json`);
    for(const key of keys){const value=key.split('.').reduce((value,part)=>value?.[part],dict);assert.equal(typeof value,'string',`${locale}: ${key}`);assert(value.trim());}
  }
});

test('locale network failure falls back to English without blocking initialization',async()=>{
  const original=globalThis.fetch;const calls=[];
  globalThis.fetch=async url=>{calls.push(url);if(url==='/missing-ja')throw Error('offline');return {ok:true,json:async()=>english};};
  try {await loadSimLocalePack({locale:'ja',assets:{storyLocale:'/missing-ja',storyLocaleFallback:'/english'}});assert.equal(tSim('ui.bigDecision'),english.ui.bigDecision);assert.deepEqual(calls,['/missing-ja','/english']);}
  finally {globalThis.fetch=original;setSimLocalePack('en',english,english);}
});
