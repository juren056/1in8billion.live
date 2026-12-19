import {execFileSync} from 'node:child_process';
// A content/template commit date, never the build clock. CSS-only changes do not
// change content dates. Shared templates can legitimately give pages one date.
// Omit when Git history is unavailable.
export function pageSources({page}, locale) {
  const files = ['site/templates/page.mjs','site/templates/content.mjs','content/i18n/'+locale+'.json','handoff/seo/meta-copy.csv'];
  if (['home','play','about','codex','passport'].includes(page)) files.push('content/data/world-countries.json');
  if (['home','play','codex','passport'].includes(page)) files.push('content/data/story-locales/'+locale+'.json');
  if (page === 'home') files.push('site/templates/home-copy.mjs','site/js/home-ui.js');
  if (page === 'about') files.push('site/templates/about-guide.mjs','content/data/about-guides.json');
  if (page === 'play') files.push('site/js/sim-ui.js','site/js/sim-engine.js','site/js/sim-events.js','content/data/story-pack.json');
  if (['codex','passport'].includes(page)) files.push('site/js/collection-ui.js');
  return files;
}
export function sourceLastmod(files,git=execFileSync){try{const value=git('git',['log','-1','--format=%cI','--',...files],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();return /^\d{4}-\d{2}-\d{2}T/.test(value)&&!Number.isNaN(Date.parse(value))?value:null;}catch{return null;}}
