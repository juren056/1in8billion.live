import {wholePercentages} from './percentages.js';
// Presentation from the supplied ui-v4 prototype. The engine remains the source
// of truth: this module moves existing controls without replacing their actions.
import {ART,backArt,objectArt} from './reference-art.js';
import {lifeYear} from './identity.js';
import {AGES} from './narrative-state.js';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const node=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n;};
let resizeBound=false;
function fitSwipe(card){const scrollable=card.scrollHeight>card.clientHeight+2;card.dataset.scrollable=String(scrollable);card.style.touchAction=scrollable?'pan-y':'none';}
export function referenceView(host,{life,ch,context,config,nodes,state,readCount,isKey,memories=[],country,wishPresentation}){
 if(!resizeBound){window.addEventListener('resize',()=>{const card=document.querySelector('#game .choice-card');if(card)fitSwipe(card);});resizeBound=true;}
 const zh=config.locale==='zh-cn',label=(a,b)=>config.copy.gameUI[b]??config.copy.ui[b]??(zh?a:b),stage=life.stage;
 document.body.dataset.scene=stage;
 const ageLabel=document.querySelector('[data-current-age]');if(ageLabel){ageLabel.hidden=!['reader','choice','result','fate'].includes(stage);const age=AGES[life.chapter];ageLabel.textContent=new Intl.NumberFormat(document.documentElement.lang,{style:'unit',unit:'year',unitDisplay:'long'}).format(age);}
 const status=host.querySelector('[data-save]');status?.classList.add('visually-hidden');
 const wrap=node('section','screen on');wrap.id=['reader','choice','result','fate'].includes(stage)?'s-play':'s-'+stage;
 while(host.firstChild)wrap.append(host.firstChild);host.append(wrap);
 const uiLang=document.documentElement.lang;
 wrap.querySelectorAll('[data-save],.hold-note,.echo>b,.end-h,.epi,.wish-review,.ending-code,.thread,.relay>h3,.relay>p').forEach(n=>n.lang=uiLang);
 if(stage==='birth'){
  wrap.prepend(node('div','crib on','<div></div>'));wrap.querySelector('.crib').setAttribute('aria-hidden','true');
  const deck=wrap.querySelector('.fate-deck');
  [...deck.children].forEach((card,i)=>{card.classList.add('fate');const small=card.querySelector('small'),strong=card.querySelector('strong'),p=card.querySelector('p');const front=node('div','front',`<div class="n">0${i+1}</div><div class="art" aria-hidden="true">${i===2?objectArt(life.relay?.fromCountry||life.country):ART[['river','family'][i]]}</div>`);small.className='t';strong.className='a';p.className='b';front.append(small,strong,p);card.replaceChildren(node('div','back',backArt(7+i*31)),front);});
  const name=wrap.querySelector('[data-birth-name]'),place=wrap.querySelector('[data-birth-place]'),nameBlock=node('div','birth-name');name.classList.add('nm');place.classList.add('where');nameBlock.append(place,name);deck.after(nameBlock);
  const dock=node('div','dock birth-dock');dock.append(wrap.querySelector('[data-action=advance]'),wrap.querySelector('[data-action=skip]'));dock.lastChild.className='ghost';wrap.append(dock);
  wrap.querySelector('.birth-camera').setAttribute('aria-hidden','true');
  wrap.querySelectorAll(':scope > .kicker,:scope > .muted').forEach(n=>n.classList.add('visually-hidden'));
  return;
 }
 if(stage==='wish'){
  const options=wrap.querySelector('.wish-options');options.className='wishes';const heading=wrap.querySelector('h2');heading.className='wish-h';const sub=heading.nextElementSibling;sub.className='wish-sub';
  options.setAttribute('role','radiogroup');options.setAttribute('aria-label',heading.textContent);
  const confirm=node('button','cta',esc(config.copy.continue));confirm.lang=uiLang;confirm.disabled=true;confirm.dataset.wishConfirm='';heading.lang=uiLang;sub.lang=zh?'zh-CN':'en';
  [...options.children].forEach((b,i)=>{const title=b.textContent;b.className='wish';b.removeAttribute('data-action');b.dataset.wishIndex=i;b.setAttribute('role','radio');b.setAttribute('aria-checked','false');b.innerHTML=`<span class="w-k">0${i+1}</span><span class="w-t">${esc(title)}</span><span class="w-d">${esc(wishPresentation.descriptions[i])}</span>`;b.onclick=()=>{[...options.children].forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',String(x===b));});confirm.disabled=false;confirm.dataset.action='wish-'+i;};});
  const content=node('div','wish-wrap');[...wrap.children].filter(n=>n!==status).forEach(n=>content.append(n));wrap.prepend(content);const dock=node('div','dock wish-dock');dock.append(confirm);wrap.append(dock);return;
 }
 if(stage==='title'){
  wrap.querySelectorAll('.chapter-track,.life-facts,.causal-river,.story-progress').forEach(n=>n.remove());
  const title=wrap.querySelector('.chapter-title');title.className='ov title-card in';title.querySelector('.kicker').className='tc-k';title.querySelector('h2').className='tc-t';title.querySelector('.epigraph').className='tc-e';title.querySelector('.muted').className='tc-s';title.querySelector('.tc-t').after(title.querySelector('.tc-s'));title.querySelector('button').className='tc-tap';title.querySelector('button').textContent=config.copy.reference.tap;return;
 }
 if(stage==='hook'){
  wrap.querySelectorAll('.chapter-track,.life-facts,.causal-river,.story-progress').forEach(n=>n.remove());
  const hook=wrap.querySelector('.chapter-title');hook.className='ov hook in';const inner=node('div','hk-in'),k=hook.querySelector('.kicker'),h=hook.querySelector('h2'),p=hook.querySelector('.muted');k.className='hk-k';h.className='hk-t';p.className='hk-type';inner.append(k,h,p);const dock=node('div','dock hk-dock');dock.append(hook.querySelector('button'),hook.querySelector('a'));dock.lastChild.className='ghost';hook.replaceChildren(inner,dock);return;
 }
 if(stage==='ending'){
  wrap.querySelectorAll('.chapter-track,.life-facts,.causal-river,.story-progress').forEach(n=>n.remove());
  const layout=wrap.querySelector('.ending-layout');layout.className='end-wrap';layout.querySelector('.life-poster').className='poster-col';const poster=layout.querySelector('canvas'),frame=node('div','poster');poster.before(frame);frame.append(poster);const copy=layout.querySelector('.ending-copy');copy.className='end-txt on';const heading=copy.querySelector('h2'),ending=heading.textContent;heading.className='end-h';const years=new Intl.NumberFormat(document.documentElement.lang,{style:'unit',unit:'year',unitDisplay:'long'}).format(AGES.at(-1));heading.innerHTML='<span lang="'+(zh?'zh-CN':'en')+'">'+esc(context.name)+'</span><br>'+esc(new Intl.DisplayNames([document.documentElement.lang],{type:'region'}).of(country.iso2))+' · '+esc(years);copy.querySelector('.kicker').textContent=lifeYear(life)+'–'+(lifeYear(life)+AGES.at(-1));copy.querySelector('.epigraph').className='epi';copy.querySelector('.epi').textContent=ending;
  layout.querySelector('.poster-col').prepend(node('p','kicker center',esc(years)));layout.querySelector('.poster-col').append(node('div','fmt',`<button type="button" data-poster-format="portrait" aria-pressed="true">9:16</button><button type="button" data-poster-format="square" aria-pressed="false">1:1</button><span>PNG</span>`));
  const wish=node('div','wishr'),review=copy.querySelector('.wish-review');const score=copy.querySelector('.wish-score'),wishTitle=copy.querySelector('.epi').nextElementSibling;wishTitle.className='wr-t';score.className='wr-s';wish.append(wishTitle,score);if(review)wish.append(review);copy.querySelector('.epi').after(wish);
  const challenge=node('a','poster-challenge',esc(config.copy.sharing)+' →');challenge.href=config.prefix+'/play/?seed='+encodeURIComponent(life.seed)+(life.presentation===2?'&edition=2':'');layout.querySelector('.poster-col').append(challenge);
  const endCounts={origin:0,luck:0,choice:0};nodes.forEach(n=>endCounts[n.cause]++);const endPercent=wholePercentages(endCounts),summary=node('p','cause-summary',Object.entries(endPercent).map(([key,value])=>`<span>${esc(config.copy.causeLabels[key])} <b>${value}</b>%</span>`).join(''));summary.lang=uiLang;layout.querySelector('.poster-col').append(summary);
  const thread=copy.querySelector('p.echo');if(thread){const unlock=node('div','unlock');const code=node('div','ending-code',`<p class="ch-k">${esc(config.copy.ui.Endings||config.copy.nav.codex)}</p><b>${esc(ending)}</b>`);thread.className='thread';unlock.append(code,thread);wish.after(unlock);}
  const actions=copy.querySelector('.end-actions'),rewind=actions.querySelector('[data-action=rewind]'),whatif=node('div','whatif');rewind.className='wi-btn';whatif.append(rewind);copy.querySelector('.relay').before(whatif);
  const dock=node('div','dock end-dock');dock.append(actions.querySelector('[data-action=poster]'),actions.querySelector('a[href$="/passport/"]'));dock.lastChild.className='ghost';wrap.append(dock);copy.querySelector('.relay').classList.add('nextlife');
  const history=copy.querySelector('.ending-decisions'),details=node('details','end-history',`<summary>${esc(config.copy.reference.memories)}</summary>`);details.append(history);copy.querySelector('.relay').after(details);const reflection=wish.nextElementSibling.nextElementSibling;if(reflection?.tagName==='P')details.after(reflection);copy.append(actions);return;
 }
 if(!['reader','choice','result','fate'].includes(stage))return;
 const top=wrap.querySelector('.chapter-track'),facts=wrap.querySelector('.life-facts');top?.remove();facts?.remove();wrap.querySelector('.causal-river')?.remove();wrap.querySelector('.story-progress')?.remove();
 const counts={origin:0,luck:0,choice:0};nodes.forEach(n=>counts[n.cause]++);const percentages=wholePercentages(counts),total=Math.max(1,nodes.length),colors={origin:'#3CC8B0',luck:'#9B8CFF',choice:'#F4B942'};
 const cause=node('div','cause',`<div class="cause-bar">${Object.entries(counts).map(([k,v])=>`<i style="width:${percentages[k]}%;background:${colors[k]}"></i>`).join('')}</div><div class="cause-lg">${Object.entries(counts).map(([k,v])=>`<span style="color:${colors[k]}">${esc(config.copy.causeLabels[k])} <b>${percentages[k]}</b>%</span>`).join('')}</div>`);cause.lang=uiLang;cause.setAttribute('role','img');cause.setAttribute('aria-label',Object.values(config.copy.causeLabels).join(' / '));
 const line=node('div','chapline',`<span>${esc(ch.stage)} · ${esc(ch.ages)}</span><span class="dots" role="img" aria-label="${life.chapter+1} / 7">${Array.from({length:7},(_,i)=>`<i class="${i<=life.chapter?'on':''}"></i>`).join('')}</span>`);
 // Same year-based river as the prototype. The faint unfilled continuation is
 // a chapter guide; coloured marks belong exclusively to recorded events.
 const guide=Array.from({length:AGES.at(-1)+1},(_,year)=>{const bend=nodes.filter(n=>(n.age??0)<=year&&n.choice!==undefined).reduce((v,n)=>v+((n.choice??1)-1)*.18,0);return{x:Math.max(6,Math.min(94,50+Math.sin(year/7+1)*22+bend*50*Math.sin(year/20))),y:16+year/AGES.at(-1)*968};});
 const points=nodes.map(n=>({...guide[Math.max(0,Math.min(AGES.at(-1),Math.round(n.age??0)))],n}));const river=node('div','river',`<svg viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true"><path d="${guide.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ')}" fill="none" stroke="#FFFFFF14" stroke-width="1.5"/>${points.map((p,i)=>`${i?`<path d="M${points[i-1].x} ${points[i-1].y} Q50 ${(p.y+points[i-1].y)/2} ${p.x} ${p.y}" fill="none" stroke="${colors[p.n.cause]}" stroke-width="1.5"/>`:''}<circle data-age="${p.n.age??0}" cx="${p.x}" cy="${p.y}" r="3" fill="${colors[p.n.cause]}"/>`).join('')}</svg>`);
 const panel=node('div','panel'),story=node('div','tabpane');story.id='tp-story';story.setAttribute('role','tabpanel');
 const article=wrap.querySelector('article');if(article){
  if(stage==='choice'){
   const buttons=article.querySelector('.choice-options');buttons.className='choice-options thumbs';[...buttons.children].forEach((b,i)=>{b.classList.add('th');b.querySelector('.choice-n').textContent=['←','↑','→'][i];b.querySelector('.choice-n').className='ar';b.querySelector('span:not(.ar)').className='lb';});
   const hint=article.querySelector('.hold-note');hint.classList.add('hint');const stack=node('div','stack'),space=node('div','stage');article.className='choice-card card';article.dataset.swipe='';let drag;
   article.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,summary'))return;drag={x:e.clientX,y:e.clientY};});
   article.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(article.dataset.scrollable==='true'&&Math.abs(dy)>Math.abs(dx))return;article.style.transform=`translate(${dx}px,${Math.min(20,dy)}px) rotate(${dx/22}deg)`;});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])article.addEventListener(event,()=>{drag=null;article.style.transform='';});
   article.addEventListener('toggle',()=>fitSwipe(article),true);requestAnimationFrame(()=>{if(article.isConnected)fitSwipe(article);});
   stack.append(node('div','card b2'),node('div','card b1'),article);space.append(stack);story.append(space,buttons,hint);
  }else{
   article.className+=' reader';article.classList.remove('paper');const page=node('div','rd-page');[...article.children].forEach(n=>page.append(n));article.append(page);page.querySelector('h2')?.classList.add('rd-h');page.querySelector('.kicker')?.classList.add('rd-k');page.querySelectorAll(':scope > p:not(.kicker)').forEach(n=>n.classList.add('rd-p','in'));page.querySelectorAll('.echo').forEach(n=>n.classList.add('rd-echo'));page.querySelectorAll('button').forEach(n=>n.className='rd-next in');story.append(article);
   if(stage==='reader'&&!article.hasAttribute('data-warning')){
    const thumbs=node('div','thumbs choice-options');ch.options.forEach((option,i)=>{const b=node('button','thumb choice',`<span class="ar">${['←','↑','→'][i]}${isKey?' · '+esc(config.copy.hold):''}</span><span class="lb">${esc(option)}</span><i class="fill"></i>`);b.disabled=readCount<ch.passages.length;b.dataset.readerChoice=i;const choose=()=>host.dispatchEvent(new CustomEvent('reader-choice',{detail:i}));if(!isKey)b.onclick=choose;else{b.classList.add('key-choice');b.dataset.hold='true';let hold;const cancel=()=>{if(hold)window.Snd?.play('holdCancel');clearTimeout(hold);hold=null;b.classList.remove('holding');};const begin=e=>{if(e.type==='keydown'&&!['Enter',' '].includes(e.key)||e.repeat||hold)return;e.preventDefault();b.classList.add('holding');window.Snd?.play('holdStart');hold=setTimeout(()=>{hold=null;choose();},650);};b.onpointerdown=begin;b.onkeydown=begin;['pointerup','pointerleave','pointercancel','keyup','blur'].forEach(name=>b.addEventListener(name,cancel));}thumbs.append(b);});story.append(thumbs,node('p','hint',isKey?config.copy.gameUI['Read on']+' · '+config.copy.hold:config.copy.gameUI['Enter this choice']));
   }
  }
 }
 const people=node('div','tabpane reference-facts',`<h4>${esc(config.copy.ui.People||label('人物','People'))}</h4>${[[context.mother,label('母亲','Mother')],[context.friend,label('熟悉的人','A familiar person')]].map(([name,role])=>`<div class="person"><span class="av" aria-hidden="true">${esc([...name][0])}</span><div><b>${esc(name)}</b><p>${esc(role)}</p></div></div>`).join('')}`);people.id='tp-people';
 const mem=node('div','tabpane reference-facts',`<h4>${esc(config.copy.reference.memories)}</h4><p>${esc(context.object)}</p>${memories.map((m,i)=>`<div class="memrow"><span class="y">${[2,9,14,24,42,55,72][i]}</span><span class="dt" style="background:var(--c-choice)"></span><p>${esc(m)}</p></div>`).join('')}`);mem.id='tp-mem';
 const data=node('div','tabpane reference-facts');data.id='tp-data';data.lang=uiLang;if(facts)data.append(facts);if(country)data.append(node('div','datarow',`${esc(config.copy.causeLabels.origin)} · ${country.worldShare.value}%<small>UN DESA · WPP 2024 · ${country.worldShare.year}</small>`));data.append(node('p','',esc(config.copy.reference.recordedNote)));
 const tabs=node('nav','tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',config.copy.navigation);const names=[config.copy.reference.story,config.copy.ui.People,config.copy.reference.memories,config.copy.reference.data];[story,people,mem,data].forEach((p,i)=>{p.hidden=i!==0;const b=node('button','',esc(names[i]||config.copy.nav.about));b.id='tab-'+p.id;b.setAttribute('role','tab');b.setAttribute('aria-controls',p.id);b.setAttribute('aria-selected',String(i===0));b.tabIndex=i===0?0:-1;p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);b.onclick=()=>{[story,people,mem,data].forEach((x,j)=>x.hidden=j!==i);[...tabs.children].forEach((x,j)=>{x.setAttribute('aria-selected',String(j===i));x.tabIndex=j===i?0:-1;});};b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const list=[...tabs.children],next=e.key==='Home'?0:e.key==='End'?3:(i+(e.key==='ArrowRight'?1:3))%4;list[next].click();list[next].focus();};tabs.append(b);panel.append(p);});
 wrap.prepend(cause,river,line,panel,tabs);
 tabs.lang=uiLang;people.lang=uiLang;mem.querySelector('h4').lang=uiLang;
 wrap.querySelectorAll('.hint,.thumb .ar').forEach(n=>n.lang=uiLang);
}
