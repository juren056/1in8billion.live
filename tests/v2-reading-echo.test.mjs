import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newLife,advance,chooseWish,decide} from '../site/js/engine.js';
import {chapterFor,conditionalEcho,readingEchoes} from '../site/js/narrative-view.js';
const countries=JSON.parse(fs.readFileSync('content/data/featured-countries.json')).countries;
test('new reading pages retain unique callbacks and never repeat one already present in the paragraph',()=>{
 let found=0,kept=0;
 for(const locale of ['en','zh-cn'])for(const choice of [0,1,2]){
  const book=JSON.parse(fs.readFileSync('content/story/'+locale+'/chapters.json'));
  const life=newLife({countries,seed:42,mode:'full',country:'japan'});advance(life);chooseWish(life,0);
  for(let n=0;!life.completed&&n<100;n++){
   if(life.stage==='reader'){
    const ch=chapterFor(book,life),all=conditionalEcho(book,life).slice(-2),shown=readingEchoes(book,life,ch.passages);
    found+=all.length-shown.length;kept+=shown.length;
    assert(shown.every(e=>!ch.passages.some(p=>p.includes(e.text))));
    assert(shown.every(e=>all.includes(e)),'Do not invent a replacement reminder');
   }
   if(life.stage==='choice')decide(life,choice);else advance(life);
  }
 }
 assert(found>0,'Exercise an actual duplicate callback');assert(kept>0,'Retain distinct callbacks');
});
test('version 4 reader reminders preserve the previous replay presentation',()=>{
 for(const locale of ['en','zh-cn']){
  const book=JSON.parse(fs.readFileSync('content/story/'+locale+'/chapters.json'));
  const life=newLife({countries,seed:42,mode:'full',country:'bangladesh'});life.seed='4'+life.seed.slice(1);advance(life);chooseWish(life,0);
  for(let n=0;!life.completed&&n<100;n++){
   if(life.stage==='reader')assert.deepEqual(readingEchoes(book,life,chapterFor(book,life).passages),conditionalEcho(book,life).slice(-2));
   if(life.stage==='choice')decide(life,0);else advance(life);
  }
 }
});
