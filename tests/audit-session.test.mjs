import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { placementUnit } from '../scripts/placement-units.mjs';

test('placement grouping keeps the existing unit unless a specific valid override is supplied',()=>{
  assert.equal(placementUnit('home','footer',{}),'9459958473');
  const env = {ADSENSE_UNIT_CODEX_EARLY_BREAK:'1234567890'};
  assert.equal(placementUnit('codex','early-break',env),'1234567890');
  assert.equal(placementUnit('passport','early-break',env),'9459958473');
  assert.throws(()=>placementUnit('home','footer',{ADSENSE_UNIT_HOME_FOOTER:'invalid'}));
});
import { createNewLife, hydrateLife, stepYear, resolveDecision, setStoryPack } from '../site/js/sim-engine.js';
import { checkpoint, switchRun, restorePrompt, benchmarkRank, validateGameData, recordDailyResult,
  sharedFragment, sharedResult } from '../site/js/sim-session.js';
import { readArchive, saveArchive } from '../site/js/sim-shared.js';
import { setSimLocalePack, loadSimLocalePack, tSim } from '../site/js/sim-i18n.js';
import { clarityTag } from '../scripts/clarity.mjs';

const read = path => JSON.parse(fs.readFileSync('content/data/'+path+'.json','utf8'));
const en = read('story-locales/en'), pack = read('story-pack'), {countries} = read('world-countries');
setStoryPack(pack);
setSimLocalePack('en', en, en);
const memory = raw => ({getItem:()=>raw, setItem:(_, v)=>{raw=v;}});
const birth = () => createNewLife({countries, seedCode:'D1.20261217'});

test('empty, corrupt, stale and over-quota sessions never overwrite another checkpoint', () => {
  const corrupt = memory('{broken');
  assert(!saveArchive(readArchive(corrupt),corrupt));
  assert.equal(corrupt.getItem(),'{broken');
  const storage = memory(null), life = birth();
  assert(switchRun(readArchive(storage),life,-1,storage));
  const stale = readArchive(storage);
  life.age++;
  assert(checkpoint(life,{phase:'play',paused:true,speed:8},storage));
  const previous = storage.getItem();
  assert(!checkpoint(stale.activeLife,{phase:'birth'},storage));
  assert(!switchRun(stale, birth(), -1, storage));
  assert.equal(storage.getItem(),previous);
  const next = {...birth(),runId:'another'};
  assert(switchRun(readArchive(storage),next,-1,storage));
  const snapshot = readArchive(storage);
  assert.equal(snapshot.parkedLives[0].age,1);
  assert(!checkpoint(life,{phase:'play'},storage));
  storage.setItem = () => { throw Error('full'); };
  assert(!checkpoint(next,{phase:'play'},storage));
  assert.deepEqual(readArchive(storage),snapshot);
});

test('resume reconstructs actual effects and story branches, including old archives', () => {
  let resumed = birth();
  const live = birth(), storage = memory(null);
  assert(switchRun(readArchive(storage),resumed,-1,storage));
  const ages = new Set();
  while (!live.died) {
    const original = stepYear(live,'en'), pending = stepYear(resumed,'en');
    if (live.died) break;
    const {decision,pause} = pending;
    if (!decision && !pause) continue;
    assert(checkpoint(resumed,{phase:'play',decision,pause,paused:false,speed:1},storage));
    resumed = hydrateLife(readArchive(storage).activeLife);
    const restored = restorePrompt(resumed,null,'en');
    const legacy = {...resumed, checkpoint:undefined};
    assert.equal(restorePrompt(legacy,null,'en').decision?.id, original.decision?.id);
    assert.equal(restored.decision?.cardId,original.decision?.cardId);
    assert.deepEqual(restored.pause,original.pause);
    if (decision) {
      ages.add(live.age);
      const i = original.decision.options.findIndex(o=>!o.locked);
      assert(resolveDecision(live,original.decision,i,'en',false,'',countries).ok);
      assert(resolveDecision(resumed,restored.decision,i,'en',false,'',countries).ok);
      assert.deepEqual(resumed.pet,live.pet);
      assert.equal(resumed.education,live.education);
      assert.deepEqual(resumed.causalFlags,live.causalFlags);
      assert.deepEqual(resumed.storyQueue,live.storyQueue);
      assert.deepEqual(resumed.stats,live.stats);
    } else {
      assert.equal(restored.pause.age, live.age);
      live.askedPauses.push(live.age); resumed.askedPauses.push(live.age);
    }
  }
  assert(ages.has(9) && ages.has(15));
  assert.equal(resumed.age,live.age);
});

test('only the first unaided natural daily completion counts, including early death', () => {
  const archive = {}, life = birth();
  assert(!recordDailyResult(archive,life));
  life.died = true;
  assert(!recordDailyResult(archive,{...life,dailyAutoUsed:true}));
  assert(!recordDailyResult(archive,{...life,dailyPractice:true}));
  assert(recordDailyResult(archive,life));
  assert(!recordDailyResult(archive,{...life,age:90}));
  assert.equal(archive.dailyRecords[life.dailyDate].age,0);
});

test('ties, extremes and top values have finite percentile ranges', () => {
  assert.deepEqual(benchmarkRank(Array(60).fill(80),80), {low:0, high:100, midpoint:50, ties:60,total:60});
  assert.deepEqual(benchmarkRank([1,2,2,3],2),{low:25,high:75,midpoint:50,ties:2,total:4});
  assert.equal(benchmarkRank([1,2,3],4).midpoint,100);
  assert.equal(benchmarkRank([1,2,3],0).midpoint,0);
  assert.equal(benchmarkRank([NaN],2),null);
});

test('shared result carries at most three public story choices and no player text', () => {
  const life = birth();
  assert.equal(sharedFragment(life,pack),'');
  life.died=true;
  life.decisions=pack.decisions.map(card=>({id:card.storeId||card.id,optionId:card.options[0].id, chosenLabel:'PRIVATE'}));
  const hash = sharedFragment(life, pack);
  assert(!hash.includes('PRIVATE'));
  assert.equal(sharedResult(hash,pack).choices.length,3);
  assert.equal(sharedResult('#result=123,5',pack),null);
  assert.equal(sharedResult('#result=55,3,1,bad-data',pack),null);
});

test('required packs reject recoverable HTTP failures, missing data and incomplete dictionaries', async t => {
  validateGameData(countries,pack);
  assert.throws(()=>validateGameData(countries.slice(1),pack));
  assert.throws(()=>validateGameData(countries,{...pack,decisions:pack.decisions.slice(0,1)}));
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return {ok:url!='/bad', json:async()=>url==='/ok'?en:{locale:'fr',ui:en.ui,data:en.data,decisions:{age2:{}}}};
  });
  await loadSimLocalePack({locale:'fr',assets:{storyLocale:'/partial',storyLocaleFallback:'/ok'}});
  assert.equal(tSim('ui.birthSummary'),en.ui.birthSummary);
  await assert.rejects(loadSimLocalePack({locale:'en',assets:{storyLocale:'/bad',storyLocaleFallback:'/bad'}}));
  assert.deepEqual(calls,['/partial','/ok','/bad']);
});

test('only named guide and pair landings report a topic, with no raw URL or game data', () => {
  const source = fs.readFileSync('dist/analytics-config.js','utf8');
  function measure(path, gpc = false) {
    const location = new URL(path, 'https://1in8billion.live');
    let action;
    const ctx = vm.createContext({URL, location, navigator:{globalPrivacyControl:gpc}, document:{
      createElement:()=>({}), head:{append(){}}, addEventListener(){},
      getElementById:()=>({addEventListener(type,cb){ if (type==='click') action=cb; }})
    }});
    ctx.window=ctx;
    vm.runInContext(source,ctx);
    const home = new URL('../', location);
    for (const href of [home + 'play/?country=JPN&seed=PRIVATE',home + 'passport/',home + '#life-pace',
        home + '#PRIVATE','/about/#method','https://example.org/play/']) {
      action?.({target:{closest:()=>new URL(href,location)}});
    }
    return JSON.parse(JSON.stringify((ctx.dataLayer||[]).filter(a=>a[0]==='event').map(a=>[a[1],a[2]])));
  }
  const targets = new Set(JSON.parse(fs.readFileSync('content/redirects.json')).redirects
    .map(r=>r.to).filter(to=>to.includes('/about/#')));
  assert.equal(targets.size,86);
  for (const target of targets) {
    const topic = target.split('#')[1];
    assert.deepEqual(measure(target),[
      ['about_topic_open',{topic}], ['about_topic_action',{topic,destination:'play'}],
      ['about_topic_action',{topic,destination:'passport'}], ['about_topic_action',{topic,destination:'pace'}]
    ]);
  }
  for (const path of ['/about/','/about/#quick-play?note=PRIVATE','/play/#quick-play','/about/#result=PRIVATE']) {
    assert.deepEqual(measure(path),[]);
  }
  assert.deepEqual(measure('/about/#guides',true),[]);
});

test('measurement retains safe campaign labels and strips referrer paths, seeds and fragments',()=>{
  const run=(query,gpc=false)=>{
    const location=new URL('https://1in8billion.live/play/'+query);
    const ctx=vm.createContext({URL,location,navigator:{globalPrivacyControl:gpc},document:{
      createElement:()=>({}),head:{append(){}},addEventListener(){},referrer:'https://example.com/private?note=SECRET'
    }});
    ctx.window=ctx;
    vm.runInContext(fs.readFileSync('dist/analytics-config.js','utf8'),ctx);
    return ctx.dataLayer?.find(args=>args[0]==='config')?.[2];
  };
  const cfg=run('?seed=D1.20261218&utm_source=v2ex&utm_medium=community&utm_campaign=launch_oct&utm_content=S3.123.5.n4.b#result=70,12345');
  assert.equal(cfg.page_location,'https://1in8billion.live/play/');
  assert.equal(cfg.page_referrer,'https://example.com');
  assert.equal(cfg.campaign_source,'v2ex');
  assert.equal(cfg.campaign_name,'launch_oct');
  assert.equal(cfg.campaign_medium,'community');
  assert(!/SECRET|S3\.|D1\.|12345|private/.test(JSON.stringify(cfg)));
  assert.equal(run('?utm_source=x&utm_source=y').campaign_source,undefined);
  assert.equal(run('',true),undefined);
});

test('recording stays off for game, passport, queries, fragments and GPC',()=>{
  const code=clarityTag('z10y02dkut').replace(/^<script[^>]*>|<\/script>$/g,'');
  for (const [page,suffix,gpc] of [['play',''],['passport',''],['home','?seed=SECRET'],['home','#result=5,6'],['home','',true]]) {
    const ctx=vm.createContext({location:new URL('https://1in8billion.live/'+suffix),navigator:{globalPrivacyControl:gpc},document:{documentElement:{dataset:{page}}}});
    ctx.window=ctx;
    vm.runInContext(code,ctx);
    assert.equal(ctx.clarity,undefined);
  }
});
