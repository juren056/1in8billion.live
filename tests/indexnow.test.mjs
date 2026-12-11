import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {changes,fingerprint,deliver,locked} from '../scripts/indexnow-core.mjs';
test('IndexNow detects additions, edits, deletion and rollback, ignoring CRLF',()=>{
 assert.equal(fingerprint('a\r\nb'),fingerprint('a\nb'));
 assert.deepEqual(changes({a:'1',b:'2',c:'old'},{a:'1',b:'3',d:'4'}),['b','c','d']);
 assert.deepEqual(changes({a:'new'},{a:'old'}),['a']);
});
test('accepted and pending receipts deduplicate identical runs; docs-only deployments never POST',async()=>{
 for(const status of [200,202]){let calls=0;const send=async urls=>{calls++;assert.deepEqual(urls,['b','c']);return {status,body:''};};
 const first=await deliver({schema:1,accepted:{a:'1',b:'2'}},{revision:'new',pages:{a:'1',c:'3'}},send);
 const second=await deliver(first.state,{revision:'docs',pages:{a:'1',c:'3'}},send);
 assert.equal(calls,1);assert.equal(second.receipt.submitted,0);}
});
test('failed submissions preserve state and remain retryable',async()=>{
 const state={schema:1,accepted:{a:'1'}};
 await assert.rejects(deliver(state,{revision:'x',pages:{a:'2'}},async()=>({status:429,body:''})));
 assert.deepEqual(state.accepted,{a:'1'});
 const retry=await deliver(state,{revision:'x',pages:{a:'2'}},async()=>({status:200,body:''}));assert.equal(retry.receipt.submitted,1);
});
test('lock rejects concurrent notifications and releases after failure',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'indexnow-test-')),file=path.join(dir,'state');
 try{await locked(file,async()=>{await assert.rejects(locked(file,async()=>{}),{code:'EEXIST'});});
 await assert.rejects(locked(file,async()=>{throw Error('failure');}));assert(!fs.existsSync(file+'.lock'));}
 finally{fs.rmSync(dir,{recursive:true});}
});
