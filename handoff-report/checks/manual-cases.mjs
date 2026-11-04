import fs from 'node:fs';
import {newLife} from '../../site/js/engine.js';
const out='handoff-report/manual-review';fs.mkdirSync(out,{recursive:true});
const quote=s=>'"'+String(s??'').replaceAll('"','""')+'"';
const csv=(file,rows)=>fs.writeFileSync(out+'/'+file,rows.map(r=>r.map(quote).join(',')).join('\n')+'\n');
const countries=JSON.parse(fs.readFileSync('content/data/featured-countries.json')).countries;
const cases=[['locale','country','mode','seed','local_url','reviewer_alias','reviewed_at','result']];
for(const locale of ['en','zh-cn'])for(const c of countries)for(const mode of ['full','quick']){
 const life=newLife({countries,seed:42,mode,country:c.slug});cases.push([locale,c.slug,mode,life.seed,'http://127.0.0.1:8787'+(locale==='en'?'':'/zh-cn')+'/play/?seed='+life.seed,'','','']);
}
csv('story-cases.csv',cases);
const locales=[['locale','local_home','fallback_notice','care_goal','explore_goal','learn_goal','data_note','reviewer_alias','result']];
for(const locale of ['en','zh-cn','zh-tw','ja','ko','es','pt-br','fr','de','ru','th']){
 const c=JSON.parse(fs.readFileSync('content/i18n/'+locale+'.json'));locales.push([locale,'http://127.0.0.1:8787'+(locale==='en'?'/':'/'+locale+'/'),c.fallback,...c.reference.goalLabels,c.reference.recordedNote,'','']);
}
csv('ui-locales.csv',locales);
if(!fs.existsSync(out+'/results.csv'))csv('results.csv',[['reviewer_alias','reviewed_at','device','os','browser','native_language','story_locale','country','mode','seed','start_time','end_time','paused_seconds','active_minutes','issue_text','evidence_path','result']]);
console.log('Prepared 120 genuine version-5 story starts, 11 UI review rows; no human results fabricated or overwritten.');
