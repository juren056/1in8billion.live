import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createNewLife, hydrateLife, addBadge, serializeLifeSummary, stepYear, resolveDecision,
  makeRng, getDailyDateStr, getDailySeedCode, parseSeed, simulateDailyBenchmarks,
  emigrateProtagonist, createHeirLife, finishLife, setStoryPack
} from '../site/js/sim-engine.js';
import {buildBigDecisions,checkCond,buildMilestonePause,buildDecadeStrip,getShareCaption} from '../site/js/sim-events.js';
import {mergeSimulatorArchives} from '../site/js/collection-ui.js';
import {BADGES} from '../site/js/sim-data.js';
import {emptyProgress} from '../site/js/engine.js';
import {exportPassport,importPassport,mergePassports} from '../site/js/passport.js';
const {countries}=JSON.parse(fs.readFileSync('content/data/world-countries.json','utf8'));
const pack=JSON.parse(fs.readFileSync('content/data/story-pack.json','utf8'));setStoryPack(pack);
const birth=()=>createNewLife({countries,options:{seed:424242,forcedCountryId:'JPN'},locale:'en'});

test('legacy badge objects hydrate; new active saves retain all badges through JSON',()=>{
  const life=birth();addBadge(life,'scholar');
  const loaded=hydrateLife(JSON.parse(JSON.stringify(life)));addBadge(loaded,'border_crosser');
  assert.deepEqual(serializeLifeSummary(loaded).badges,['first_life','scholar','border_crosser']);
  loaded.badges={};delete loaded.arcs;delete loaded.causalFlags;hydrateLife(loaded);
  addBadge(loaded,'scholar');assert.deepEqual([...loaded.badges],['first_life','scholar']);
  loaded.badges={};assert.deepEqual(serializeLifeSummary(loaded).badges,[]);
  assert.equal(hydrateLife(null),null);
});

test('family/work branch RNG consumption cannot perturb same-year peers or mortality',()=>{
  const a=birth(),b=birth();a.age=b.age=18;
  const choice={id:'test-choice',title:'Choice',options:[{id:'a',label:'A',effect:l=>{l.mother.alive=false;}},{id:'b',label:'B',effect:l=>{l.spouse={name:'Partner',age:66,sex:'F',alive:true};l.focus='hobby';l.stats.netAssets=5000;}}]};
  resolveDecision(a,choice,0);resolveDecision(b,choice,1);
  for(let year=0;year<80&&!a.died&&!b.died;year++){
    a.stats.health=b.stats.health=65;a.smoker=b.smoker=false;
    const x=stepYear(a),y=stepYear(b);
    assert.equal(x.died,y.died,'mortality draws must be unaffected by family/work consumption');
    assert.deepEqual(a.peers,b.peers);assert.deepEqual(a.aroundYou,b.aroundYou);
  }
  assert(a.died&&b.died);
});

test('daily UTC seed ignores personal birthplace/risk settings and produces repeatable shadow runs',()=>{
  assert.equal(getDailyDateStr(new Date('2026-12-12T00:01:00Z')),'20261212');assert.equal(getDailySeedCode(new Date('2026-12-12T23:59:00Z')),'D1.20261212');
  assert.equal(parseSeed('D1.20260230'),null);
  const a=createNewLife({countries,seedCode:'D1.20261212',options:{forcedCountryId:'CHN',gentler:true,era:'future'}}),b=createNewLife({countries,seedCode:'D1.20261212'});
  assert.deepEqual(a,b);assert.equal(a.options.gentler,false);assert.equal(a.seedCode,'D1.20261212');assert.equal(a.peers.length,4);
  const bench=simulateDailyBenchmarks(countries,a.seedCode,'en',20);
  assert.equal(bench.runs,20);assert.equal(bench.ages.length,20);assert.equal(bench.assets.length,20);assert(bench.ages.every(Number.isFinite)&&bench.assets.every(Number.isFinite));
  assert.deepEqual(bench,simulateDailyBenchmarks(countries,a.seedCode,'en',20));
});

test('friend choice at twelve echoes in adulthood once, ahead of ordinary decisions',()=>{
  const life=birth();life.age=12;const first=buildBigDecisions(life,'en');
  const idx=pack.decisions.find(d=>d.id==='age12').options.findIndex(o=>o.fx==='friend12');resolveDecision(life,first,idx);
  assert(life.causalFlags.friend12);life.age=35;
  const echo=buildBigDecisions(life,'en');assert.equal(echo.id,'echo_friend_loan');assert.equal(echo.echoSource.age,12);
  resolveDecision(life,echo,0);resolveDecision(life,echo,0);
  assert.equal(life.causalHistory.length,1);assert.equal(life.causalHistory[0].triggerAge,35);assert.equal(life.friends[0].closeness,98);
  assert.equal(life.decisions.at(-1).optionId,'lend_friend');assert(!checkCond('!fx:friend12',life));assert(checkCond('!!fx:friend12',life));
});

test('heirs inherit once after unlock, retain lineage and earn generation badge',()=>{
  const parent=birth();parent.birthYear=1980;parent.age=60;parent.children=[{name:'Child',age:10,sex:'F',alive:true}];parent.stats.netAssets=9000;
  finishLife(parent,makeRng(3));
  const heir=createHeirLife({parentLife:parent,countries});assert.equal(heir.generation,2);assert.equal(heir.birthYear,2030);assert.equal(heir.familyLineId,parent.id);assert.equal(heir.name,'Child');
  assert.equal(heir.pendingInheritance.unlockAge,18);const amount=heir.pendingInheritance.amount;
  const control=hydrateLife(JSON.parse(JSON.stringify(heir)));control.pendingInheritance=null;
  heir.age=control.age=17;heir.stats.health=control.stats.health=100;stepYear(heir);stepYear(control);
  assert.equal(heir.stats.netAssets-control.stats.netAssets,amount);assert.equal(heir.pendingInheritance,null);
  assert.equal(heir.log.filter(e=>e.source==='Family Legacy').length,1);
  stepYear(heir);assert.equal(heir.log.filter(e=>e.source==='Family Legacy').length,1);
  const third=createHeirLife({parentLife:{...parent,generation:2,familyLineId:parent.id},countries});assert(third.badges.has('three_generations'));assert.equal(third.isDaily,false);
  assert.doesNotThrow(()=>JSON.stringify(third));
});

test('migration eligibility, deterministic destination and original birthplace survive serialization',()=>{
  const life=createNewLife({countries,options:{seed:12,forcedCountryId:'ETH'}});life.age=25;life.stats.knowledge=60;life.stats.netAssets=3000;
  assert(checkCond('canEmigrate',life));assert.equal(emigrateProtagonist(life,makeRng(2),countries),true);
  assert.equal(life.birthCountry.id,'ETH');assert(life.emigrated&&life.urban&&life.badges.has('border_crosser'));assert(countries.find(c=>c.id===life.rawCountryId).ppp>=28000);
  assert(!checkCond('canEmigrate',life));assert.equal(emigrateProtagonist(life,makeRng(2),countries),false);
  assert.equal(serializeLifeSummary(life).birthCountry.id,'ETH');
});

test('inheritance unlocked in a fatal year is included in the final estate',()=>{
  const life=birth();life.age=107;life.pendingInheritance={amount:1234,unlockAge:108,fromName:'Parent'};
  const before=life.stats.netAssets;stepYear(life);
  assert(life.died);assert.equal(life.stats.netAssets,before+1234);assert.equal(life.inheritance.estate,before+1234);assert.equal(life.pendingInheritance,null);
});

test('milestone peer snapshots, decade strips and new multilingual content are complete',()=>{
  const life=birth();life.age=30;life.peers[0].alive=false;life.peers[0].status={en:'Departed',zh:'离世',tw:'離世'};
  const pause=buildMilestonePause(life,null,'en');assert.equal(pause.peerSnap.length,2);assert(pause.peerSnap[0].includes('Departed'));
  life.statHistory=[{age:0,health:90,happy:90},{age:10,health:60,happy:60},{age:20,health:30,happy:30}];
  assert.equal(buildDecadeStrip(life),'🟩🟨🟧🟥');assert(getShareCaption('challenge',{strip:'🟩🟥',age:30},'en').includes('🟩🟥 (30 yrs)'));
  for(const d of pack.decisions.slice(-4)){for(const lang of ['en','zh','tw']){assert(d.title[lang]&&d.prompt[lang]);for(const o of d.options)assert(o.label[lang]&&o.hint[lang]);}assert(d.cite);}
  for(const id of ['border_crosser','three_generations'])assert(BADGES.find(b=>b.id===id).description.tw);
});

test('simulator archive merge and replace preserve first daily record and accept old backups',()=>{
  const record={age:80,netAssets:1234,happy:50,completedAt:1};const current={v:1,lives:[{id:'old',badges:['scholar']}],dailyRecords:{20261212:record}};
  const incoming={v:1,lives:[{id:'new',generation:3,badges:['three_generations']}],dailyRecords:{20261212:{...record,age:90},20261213:{...record}}};
  for(const replace of [false,true]){const next=mergeSimulatorArchives(current,JSON.parse(JSON.stringify(incoming)),replace);assert.equal(next.dailyRecords['20261212'].age,80);assert(next.dailyRecords['20261213']);assert.equal(next.lives.at(-1).generation,3);}
  assert.equal(mergeSimulatorArchives(current,{v:1,lives:[]},true).dailyRecords['20261212'].age,80);
  assert.throws(()=>mergeSimulatorArchives(current,{lives:[],dailyRecords:{'__bad':record}}));
});

test('all flags use ISO2 and missing country names are filled',()=>{
  for(const c of countries)assert.equal(c.flag,[...c.iso2].map(ch=>String.fromCodePoint(127397+ch.charCodeAt(0))).join(''));
  assert.equal(countries.find(c=>c.id==='ALB').name_zh,'阿尔巴尼亚');assert.equal(countries.find(c=>c.id==='SWZ').name_tw,'史瓦帝尼');
});

test('CS1 passport roundtrip retains daily records and old codes still merge',async()=>{
  const current=emptyProgress();current.dailyRecords={20261212:{age:80,netAssets:1000,happy:60,completedAt:123}};
  const roundtrip=await importPassport(await exportPassport(current,countries),countries);
  assert.deepEqual(roundtrip.dailyRecords,current.dailyRecords);
  const incoming=emptyProgress();incoming.dailyRecords={20261212:{age:90,netAssets:2000,happy:70,completedAt:456}};
  assert.equal(mergePassports(roundtrip,incoming,countries).dailyRecords['20261212'].age,80);
  const old=await importPassport(await exportPassport(emptyProgress(),countries),countries);
  assert.deepEqual(mergePassports(roundtrip,old,countries).dailyRecords,current.dailyRecords);
});
