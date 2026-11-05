// Mark text by its authored source, never by the script of its characters.
export function contentLanguages(host,{stage,uiLang,storyLang}){host.lang=uiLang;const mark=(selector,lang)=>host.querySelectorAll(selector).forEach(n=>n.lang=lang);
 if(stage==='birth'){mark('[data-birth-name],.fate:nth-child(2) strong,.fate:nth-child(3) strong',storyLang);mark('.birth-caption,.t,.b,.where,.muted,.kicker',uiLang);}
 if(stage==='wish')mark('.wish-sub,.w-t,.w-d',storyLang);
 mark('.memory-voice>p,.echo[data-echo]>p,.memrow>p,#tp-mem>p,#tp-people .person b',storyLang);
 if(['reader','choice','result','fate'].includes(stage)){mark('.reader,.choice-card,.choice-options .lb,.chapline>span:first-child',storyLang);mark('[data-warning],.result-card .kicker,.fate-card .kicker,.fate-card h2,.choice-card details summary,.hint,.hold-note,.thumb .ar',uiLang);}
 if(stage==='title')mark('.tc-t,.tc-e,.tc-s',storyLang);
 if(stage==='hook'){mark('.hk-t',storyLang);mark('.hk-k,.hk-type',uiLang);}
 if(stage==='ending')mark('.wr-t,.ending-decisions',storyLang);
 mark('button[data-action],.tabs,[data-save],.wish-review,.end-h,.epi,.thread,.relay,.end-history>summary',uiLang);
 // Wish action titles are authored story text, even while they are buttons.
 if(stage==='wish')mark('[data-wish-index]',storyLang);
}
