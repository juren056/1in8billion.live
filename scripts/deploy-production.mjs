import {ensureIndexNowBaseline,submitIndexNowChanges} from './indexnow-core.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const cli='C:/Users/lenovo/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';
const out='handoff-report/checks',base=out+'/release-production-'+execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()+'',config='wrangler.production.tmp.jsonc';
fs.mkdirSync(out,{recursive:true});
const run=(args,json=true)=>{const value=execFileSync(process.execPath,[cli,...args],{encoding:'utf8',maxBuffer:20*1024*1024,env:{...process.env,WRANGLER_SEND_METRICS:'false'}});return json?JSON.parse(value):value;};
const write=(suffix,value)=>fs.writeFileSync(base+'-'+suffix+'.json',JSON.stringify(value,null,2));
const read=suffix=>JSON.parse(fs.readFileSync(base+'-'+suffix+'.json'));
const bindings=id=>run(['versions','view',id,'--name','1in8billion-live','--json']).resources.bindings.sort((a,b)=>a.name.localeCompare(b.name));
const deployments=()=>run(['deployments','list','--name','1in8billion-live','--json']).sort((a,b)=>Date.parse(a.created_on)-Date.parse(b.created_on));
const phase=process.argv[2];
if(phase==='prepare'){
 const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert.equal(revision,process.argv[3],'Expected explicitly checked source revision');
 const current=deployments().at(-1);assert.equal(current.versions.length,1);assert.equal(current.versions[0].percentage,100);
 const versions=run(['versions','list','--name','1in8billion-live','--json']).sort((a,b)=>Date.parse(a.metadata.created_on)-Date.parse(b.metadata.created_on));
 assert.equal(versions.at(-1).id,current.versions[0].version_id,'A newer unactivated version exists; review before upload');
 const before=bindings(current.versions[0].version_id);assert.equal(before.find(b=>b.name==='ORDERS')?.type,'d1');
 write('before',{revision,deployment:current,bindings:before});
 const cfg=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));delete cfg.d1_databases;cfg.unsafe={bindings:[{name:'ORDERS',type:'inherit'}]};
 fs.writeFileSync(config,JSON.stringify(cfg,null,2));console.log(JSON.stringify({revision,activeVersion:current.versions[0].version_id,bindings:before.length,config:'preserve existing ORDERS binding'}));
}else if(phase==='upload'){
 const before=read('before');assert.equal(deployments().at(-1).id,before.deployment.id,'Production changed since prepare');
 const output=run(['versions','upload','-c',config,'--keep-vars','--strict','--tag','production-'+before.revision.slice(0,7),'--message','Owner-authorized production release '+before.revision.slice(0,7)+'; preserve existing bindings'],false);
 fs.writeFileSync(base+'-upload.log',output);
 const version=output.match(/Worker Version ID:\s*([a-f0-9-]{36})/)?.[1]||output.match(/Version ID:\s*([a-f0-9-]{36})/)?.[1];assert(version,'No uploaded version ID');
 const after=bindings(version);assert.deepEqual(after,before.bindings,'Bindings changed; do not activate');write('upload',{version,bindings:after});console.log(JSON.stringify({version,bindingsUnchanged:true,buildOutput:output.slice(-2300)}));
}else if(phase==='activate'){
 const before=read('before'),upload=read('upload');assert.equal(deployments().at(-1).id,before.deployment.id,'Production changed before activation');assert.deepEqual(bindings(upload.version),before.bindings);
 await ensureIndexNowBaseline();
 const output=run(['versions','deploy',upload.version+'@100','-c',config,'--message','Owner-approved tested production release '+before.revision.slice(0,7),'--yes'],false);fs.writeFileSync(base+'-activate.log',output);
 const current=deployments().at(-1);assert.equal(current.versions[0].version_id,upload.version);assert.equal(current.versions[0].percentage,100);write('after',current);console.log(JSON.stringify(current));
 await submitIndexNowChanges(before.revision);
}else if(phase==='cleanup'){
 // Only remove this task's literal temporary file; the repository config is unchanged.
 if(fs.existsSync(config))fs.unlinkSync(config);
 console.log('Removed temporary release config');
}else throw Error('Expected prepare, upload, activate or cleanup');
