import {execFileSync} from 'node:child_process';
// A content/template commit date, never the build clock. CSS-only changes do not
// change content dates. Shared templates can legitimately give pages one date.
// Omit when Git history is unavailable.
export function pageSources(row,locale){return ['site/templates/page.mjs','site/templates/content.mjs','content/i18n/'+locale+'.json','handoff/seo/meta-copy.csv',...(['home','play','about','codex','passport'].includes(row.page)?['content/data/featured-countries.json']:[]),...(['play','codex','passport'].includes(row.page)?['site/js/'+(row.page==='play'?'game':'collection')+'.js','content/story/en/chapters.json',...(locale==='zh-cn'?['content/story/zh-cn/chapters.json']:[])]:[])];}
export function sourceLastmod(files,git=execFileSync){try{const value=git('git',['log','-1','--format=%cI','--',...files],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();return /^\d{4}-\d{2}-\d{2}T/.test(value)&&!Number.isNaN(Date.parse(value))?value:null;}catch{return null;}}
