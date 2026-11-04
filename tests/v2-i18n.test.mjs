import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateCopy} from '../scripts/validate-i18n.mjs';
test('all eleven interface dictionaries are complete; nested missing keys, empty strings and shortened FAQ fail',()=>{
const en=JSON.parse(fs.readFileSync('content/i18n/en.json'));
for(const file of fs.readdirSync('content/i18n'))validateCopy(en,JSON.parse(fs.readFileSync('content/i18n/'+file)),file);
for(const mutate of [c=>delete c.nav.play,c=>c.steps.pop(),c=>c.fallback='',c=>delete c.ui['Endings']]){const c=structuredClone(en);mutate(c);assert.throws(()=>validateCopy(en,c,'invalid'));}
for(const file of fs.readdirSync('content/i18n').filter(f=>!['en.json','zh-cn.json'].includes(f))){const c=JSON.parse(fs.readFileSync('content/i18n/'+file));assert.notEqual(c.fallback,en.fallback);assert.notEqual(c.privacyText[0],en.privacyText[0]);assert.notEqual(c.termsText[0],en.termsText[0]);}
});
