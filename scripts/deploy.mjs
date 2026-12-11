import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const cli=fileURLToPath(new URL('deploy-production.mjs',import.meta.url));
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const dirty=execFileSync('git',['status','--porcelain','--untracked-files=no'],{cwd:root,encoding:'utf8'}).trim();
if(dirty)throw Error('Commit source changes before releasing');
try{for(const phase of ['prepare','upload','activate'])execFileSync(process.execPath,[cli,phase,...phase==='prepare'?[revision]:[]],{cwd:root,stdio:'inherit'});}
finally{const config=new URL('../wrangler.production.tmp.jsonc',import.meta.url);if(fs.existsSync(config))fs.unlinkSync(config);}
