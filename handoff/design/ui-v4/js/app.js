// 「此生」v4 小说感与复玩原型（基于 A+C 混合定稿） · 单页应用（hash 路由）。示意数据，见 life.js。
// v4 调试参数：&mode=quick；&read=all 读页全部展开；&res=right 读页显示抉择后的结果；&notc=1 不弹章节标题卡
// 调试参数：?at=秒 冻结出生/结局时间线；?i=N 直接跳到第 N 张卡（自动按默认选择补齐前面）；?tab=people|mem|data；?soft=1
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const Q=new URLSearchParams(location.search),AT=Q.has('at')?+Q.get('at'):null;
const DESK=matchMedia('(min-width:900px)');
const soft=()=>document.documentElement.dataset.soft==='1'||matchMedia('(prefers-reduced-motion:reduce)').matches;
const cn=n=>{const d='〇一二三四五六七八九';if(n<10)return d[n];if(n<20)return'十'+(n%10?d[n%10]:'');return d[n/10|0]+'十'+(n%10?d[n%10]:'')};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, smooth=t=>t*t*(3-2*t), cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const COL={o:'#3CC8B0',l:'#9B8CFF',c:'#F4B942'}, TAGN={o:'出身',l:'运气',c:'选择'};
let toastT;function toast(t,cls=''){const el=$('#toast');el.className='toast on '+cls;el.textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>el.className='toast',cls==='echo'?3600:2400)}

/* ---------- 全局：地球、顶栏 ---------- */
const G=Globe($('#globe'),{target:[23.5,90.3],lon0:60,lat0:15,spin:.06,scale:DESK.matches?.36:.36});
const homePos=()=>{G.cx=DESK.matches?.7:.5;G.cy=DESK.matches?.54:.56};homePos();G.active=true;
function setSoft(v){document.documentElement.dataset.soft=v?'1':'0';$('#softBtn').setAttribute('aria-pressed',v);Snd.setSoft(v);renderCard&&S.screen==='play'&&renderCard(false)}
$('#softBtn').onclick=()=>{const v=!(document.documentElement.dataset.soft==='1');setSoft(v);toast(v?'柔和模式已开：动效减弱、无闪光、静音，敏感卡片先给内容提示':'柔和模式已关')};
$('#sndBtn').onclick=()=>{const on=Snd.toggle();$('#sndBtn').setAttribute('aria-pressed',on);toast(on?'声音已开':'声音已关')};
$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));

/* ---------- 状态与路由 ---------- */
const S={screen:null,idx:0,picks:[],marks:new Set(),mem:[],ended:false,newPP:false,mode:Q.get('mode')||'full',wish:Q.get('wish')||null,lineage:null,whatIf:null,prevPick:null};
const screens={home:{enter:homeEnter,leave:homeLeave},birth:{enter:birthEnter,leave:birthLeave},wish:{enter:wishEnter},play:{enter:playEnter},ending:{enter:endEnter,leave:endLeave},passport:{enter:ppEnter}};
function go(n){if(location.hash!=='#'+n)location.hash=n;else route()}
function route(){const n=(location.hash.slice(1)||'home');if(!screens[n])return;if(S.screen&&screens[S.screen].leave)screens[S.screen].leave();
 S.screen=n;document.body.className='s-'+n;$$('.screen').forEach(s=>s.classList.toggle('on',s.dataset.screen===n));
 const showGlobe=n==='home'||n==='birth';G.active=showGlobe;$('#globe').style.opacity=showGlobe?1:0;showGlobe?G.resume():G.pause();
 $('#ageChip').hidden=n!=='play';window.scrollTo(0,0);screens[n].enter();
 const h=$('#s-'+n+' h1, #s-'+n+' h2');}
addEventListener('hashchange',route);

/* ---------- 1 首页 ---------- */
const CITIES=[['库尔纳','孟加拉',22.8,89.6],['拉各斯','尼日利亚',6.5,3.4],['北方邦','印度',26.8,80.9],['金沙萨','刚果（金）',-4.3,15.3],['卡拉奇','巴基斯坦',24.9,67],['河南','中国',34.7,113.6],['亚的斯亚贝巴','埃塞俄比亚',9,38.7],['埼玉','日本',35.9,139.6],['圣保罗','巴西',-23.5,-46.6],['雅加达','印度尼西亚',-6.2,106.8]];
let slotI=0,slotT=0,bornT=0,born=0;
$('#slot').innerHTML=[...CITIES,CITIES[0]].map(c=>`<div>${c[0]}<small>${c[1]}</small></div>`).join('');
function slotTo(i,anim=true){const el=$('#slot');el.style.transition=anim?'':'none';el.style.transform=`translateY(${-i*1.25}em)`;const c=CITIES[i%CITIES.length];G.target=[c[2],c[3]]}
function homeEnter(){G.lock=false;G.zoom=0;homePos();$('#crib').classList.remove('on');slotI=0;slotTo(0,false);
 slotT=setInterval(()=>{slotI++;slotTo(slotI);Snd.tick();if(slotI===CITIES.length)setTimeout(()=>{slotI=0;slotTo(0,false)},560)},1800);
 bornT=setInterval(()=>{born+=4;$('#bornN').textContent=born.toLocaleString()},950)}
function homeLeave(){clearInterval(slotT);clearInterval(bornT)}
function startLife(daily){homeLeave();Snd.heartbeat();slotTo(CITIES.length);
 if(daily)toast('今日同命：你和 12,408 人从同一个摇篮出生（示意）');setTimeout(()=>go('birth'),soft()?150:700)}
$('#startBtn').onclick=()=>startLife(false);$('#dailyBtn').onclick=()=>startLife(true);

/* ---------- 2 出生揭晓：A 的太空→摇篮推进 + C 的三张命运牌 ---------- */
const ART={
 river:`<svg viewBox="0 0 100 80"><rect width="100" height="80" fill="#2E6B55"/><rect y="46" width="100" height="34" fill="#1E4E6A"/><path d="M0 52 Q25 46 50 54 T100 50" stroke="#9FD9E8" stroke-width="2" fill="none"/><path d="M0 62 Q25 58 50 64 T100 60" stroke="#9FD9E8" stroke-width="1.5" fill="none" opacity=".7"/><circle cx="74" cy="20" r="10" fill="#E2532F"/><path d="M10 46 l8-14 8 14z M30 46 l6-10 6 10z" fill="#8FBF5A"/></svg>`,
 family:`<svg viewBox="0 0 100 80"><rect width="100" height="80" fill="#E8D9BF"/>${[14,32,50,68,86].map((x,i)=>`<circle cx="${x}" cy="${i<2?30:44}" r="${i<2?9:6}" fill="${i===4?'#E2532F':'#6E604D'}"/><rect x="${x-(i<2?8:5)}" y="${i<2?42:52}" width="${i<2?16:10}" height="${i<2?26:16}" rx="4" fill="${i===4?'#E2532F':'#6E604D'}" opacity=".75"/>`).join('')}</svg>`,
 tier:`<svg viewBox="0 0 100 80"><rect width="100" height="80" fill="#1B1715"/>${[0,1,2,3,4].map(i=>`<rect x="${10+i*17}" y="${64-(i+1)*10}" width="12" height="${(i+1)*10}" rx="2" fill="${i===1?'#9B8CFF':'#4A4038'}"/>`).join('')}<text x="50" y="76" font-size="8" fill="#E8D9BF" text-anchor="middle" font-family="DM Mono">1 · 2 · 3 · 4 · 5</text></svg>`};
function backArt(seed){let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;let p='';for(let i=0;i<14;i++){const a=r()*6.28,b=a+1+r()*2;p+=`<line x1="${50+Math.cos(a)*40}" y1="${80+Math.sin(a)*60}" x2="${50+Math.cos(b)*40}" y2="${80+Math.sin(b)*60}"/>`}
 return `<svg viewBox="0 0 100 160"><g stroke="#F4B942" stroke-opacity=".35" stroke-width=".6">${p}</g><circle cx="50" cy="80" r="22" fill="none" stroke="#F4B942" stroke-opacity=".7"/><circle cx="50" cy="80" r="3" fill="#F4B942"/><rect x="5" y="5" width="90" height="150" rx="6" fill="none" stroke="#F4B942" stroke-opacity=".4"/></svg>`}
$('#fateDeck').innerHTML=LIFE.fate.map((f,i)=>`<div class="fate" data-attr="${f.attr}" aria-label="命运牌 ${f.t}：${f.a}，${f.b}"><div class="back">${backArt(7+i*31)}</div><div class="front"><div class="n"><span>${f.n}</span><span class="${'t-'+f.attr}" style="font-family:var(--f-mono);font-size:10px;color:${f.attr==='o'?'#0E6B5C':'#5B4BC9'}">${TAGN[f.attr]}</span></div><div class="art">${ART[f.art]}</div><div class="t">${f.t}</div><div class="a">${f.a}</div><div class="b">${f.b}</div></div></div>`).join('');
$('#nm').innerHTML=[...LIFE.name].map((c,i)=>`<span style="animation-delay:${i*45}ms">${c===' '?'&nbsp;':c}</span>`).join('');
let bRaf=0,bT0=0,bFired={},bFrom=null;const BEND=7.4;
let BT={lat:22.82,lon:89.55};
function birthRender(t){
 const sf=soft();if(sf&&t<4)t=4;
 const r=cl(t/1.4),z=smooth(cl((t-1.4)/2.4));
 G.lock=true;G.lon0=bFrom[0]+(BT.lon-bFrom[0])*ease(r);G.lat0=bFrom[1]+(BT.lat-bFrom[1])*ease(r);G.zoom=z;G.target=[BT.lat,BT.lon];G.cy=.5+(bFrom[2]-.5)*(1-ease(r));G.cx=.5+(bFrom[3]-.5)*(1-ease(r));
 const km=400000*Math.pow(1-z,4);$('#altV').textContent=km>=1?Math.round(km).toLocaleString()+' km':(t>3.8?'0.4 m':Math.round(km*1000)+' m');
 const st=z<.35?0:z<.7?1:z<.93?2:3;$$('#rail span').forEach((s,i)=>s.classList.toggle('on',i===(t>=3.8?3:st)));
 $('#coord').classList.toggle('on',t>1.3&&t<3.9);
 const fire=(k,at,fn)=>{if(t>=at&&!bFired[k]){bFired[k]=1;fn()}};
 fire('wh',1.4,()=>!sf&&Snd.whoosh());
 fire('fl',3.6,()=>{Snd.heartbeat();if(!sf){$('#flash').classList.remove('go');void $('#flash').offsetWidth;$('#flash').classList.add('go')}});
 $('#globe').style.opacity=t>3.9?.08:1;$('#crib').classList.toggle('on',t>3.9);$('#alt').style.opacity=t>3.9?0:1;
 const fs=$$('.fate');fs.forEach((f,i)=>{f.classList.toggle('dealt',t>=4.2+i*.12);const o=t>=4.8+i*.6;if(o&&!f.classList.contains('open'))Snd.flip();f.classList.toggle('open',o)});
 $('#birthName').classList.toggle('on',t>=6.6);$('#birthDock').classList.toggle('ready',t>=7.1);$('#skipBtn').hidden=t>=7.1;
}
function birthEnter(){bFired={};bFrom=[G.lon0%360,G.lat0,G.cy,G.cx];if(bFrom[0]>200)bFrom[0]-=360;$$('.fate').forEach(f=>f.classList.remove('open','dealt'));$('#birthName').classList.remove('on');
 if(AT!==null){bFired={wh:1,fl:1};birthRender(AT);return}
 bT0=performance.now();const loop=n=>{const t=(n-bT0)/1000;birthRender(t);if(t<BEND)bRaf=requestAnimationFrame(loop)};bRaf=requestAnimationFrame(loop)}
function birthLeave(){cancelAnimationFrame(bRaf)}
$('#skipBtn').onclick=()=>{cancelAnimationFrame(bRaf);bFired.wh=bFired.fl=1;birthRender(BEND)};
$('#liveBtn').onclick=()=>{if(S.lineage){toast('原型只写完了 Nusrat 的一生。正式版这里进入 Mehreen 的第一章「外婆的河」，并带着丝线「外婆的说情」');return}go('wish')};
/* ---------- 2b 人生愿望：出生时许一个愿，结局按它打分 ---------- */
function stars(n,of=5){return '★'.repeat(n)+'☆'.repeat(of-n)}
function wishEnter(){$('#wishes').innerHTML=LIFE.wishes.map(w=>`<button class="wish${S.wish===w.id?' on':''}" role="radio" aria-checked="${S.wish===w.id}" data-w="${w.id}"><span class="w-k">${w.k}${w.rare?' · 难':''}</span><span class="w-t">${w.t}</span><span class="w-d">${w.d}</span><span class="w-h"><span>${w.hint}</span><span class="w-lv" aria-label="难度 ${w.lv} / 5">难度 ${stars(w.lv)}</span></span></button>`).join('');
 $('#wishBtn').disabled=!S.wish;$$('.wish').forEach(b=>b.onclick=()=>{S.wish=b.dataset.w;Snd.chime();wishEnter()})}
$('#wishBtn').onclick=()=>{S.idx=0;S.picks=[];S.marks=new Set();S.mem=[];S.ended=false;S.whatIf=null;go('play')};
$$('.mode button').forEach(b=>b.onclick=()=>{S.mode=b.dataset.mode;$$('.mode button').forEach(x=>x.setAttribute('aria-checked',x===b));toast(S.mode==='quick'?'速览：七张卡、一次关键抉择、没有章末停顿，约 3 分钟':'完整：七章，每章结尾有一句钩子，可随时存档，约 30 分钟')});

/* ---------- 3 人生进行中：C 的河流时间线 + 三拇指滑卡 + A 的关键长按 ---------- */
const DIRS=['left','up','right'],ARW={left:'←',up:'↑',right:'→'};
let dragging=null,holdT=0;
function curCard(){return LIFE.cards[S.idx]}
function playEnter(){if(S.skipEnter){S.skipEnter=false;renderCard(true);setTab('story');renderPanes();showTitle(curCard().ch);return}
 if(Q.has('i')&&!S.picks.length){const n=+Q.get('i');for(let k=0;k<n&&k<LIFE.cards.length;k++){const c=LIFE.cards[k];record(c,k===0?'left':c.opts.right?'right':'up')}S.idx=Math.min(n,LIFE.cards.length-1)}
 renderCard(true);setTab(Q.get('tab')||'story');renderPanes();if(!Q.has('notc')&&!Q.has('i'))showTitle(curCard().ch)}
function record(c,d){const o=c.opts[d];S.picks.push({age:c.age,card:c,d,o});if(o.mark)S.marks.add(o.mark);if(o.mem)S.mem.push(o.mem)}
function renderCard(first){const c=curCard();if(!c)return;const sf=soft();
 const rd=c.ch===LIFE.reader.ch&&c.key&&S.mode==='full';$('.stage').hidden=rd;$('#reader').hidden=!rd;$('#tp-story').classList.toggle('reading',rd);
 const html=(cc,cls)=>`<article class="card ${cls}" data-t="${cc.tag}" ${cls?'aria-hidden="true"':'tabindex="-1" aria-live="polite"'}>
  <div class="card-top"><span class="age">${cc.age}<small>岁 · 第 ${cc.ch} 章 ${LIFE.chapters[cc.ch-1]}</small></span><span class="tag ${cc.tag}">${TAGN[cc.tag]}</span></div>
  ${cc.key?'<div class="key">关键抉择 · 按住按钮确认</div>':''}
  ${sf&&cc.cw?`<div class="key" style="color:#6E604D">${cc.cw} · 可在设置里跳过</div>`:''}
  <h3>${cc.title}</h3><p class="tx">${cc.text}</p>${cc.echo&&S.marks.has(cc.echo.need)?'<span class="echo">回响 · 9 岁蹚水上学</span>':''}<span class="wm" aria-hidden="true">${cn(cc.age)}</span><p class="src">数据 · ${cc.src}</p>
  ${DIRS.filter(d=>cc.opts[d]).map(d=>`<span class="lbl ${d}">${cc.opts[d].l}</span>`).join('')}</article>`;
 const nx=LIFE.cards.slice(S.idx+1,S.idx+3);
 $('#stack').innerHTML=nx.map((n,i)=>html(n,'b'+(i+1))).reverse().join('')+html(c,(S.idx===0&&!S.picks.length)?'front nudge':'front');
 const ds=DIRS.filter(d=>c.opts[d]);
 $('#thumbs').style.gridTemplateColumns=`repeat(${ds.length},1fr)`;
 $('#thumbs').innerHTML=ds.map(d=>`<button class="thumb${c.key?' keyb':''}" data-d="${d}" aria-label="${c.key?'长按确认：':''}${c.opts[d].l}，${c.opts[d].fx}"><span class="ar">${ds.length===1?'继续':ARW[d]}</span><span class="lb">${c.opts[d].l}</span><span class="fx">${c.opts[d].fx}</span><i class="fill"></i></button>`).join('');
 $('#hint').textContent=c.key?'这是关键抉择：按住任一按钮 0.65 秒确认 · 键盘按住 ← ↑ →':(ds.length===1?'这是命运事件，你只能继续':'左右或向上滑卡，或点下方按钮 · 键盘 ← ↑ →');
 $$('.thumb').forEach(b=>bindThumb(b,c));bindDrag($('.card.front'),c);
 if(rd)renderReader(c,first);
 // 章节大字、进度、年龄
 $('#chapK').textContent=`第 ${c.ch} 章 · ${LIFE.chapters[c.ch-1]}`;$('#chapDots').innerHTML=LIFE.chapters.map((_,i)=>`<i class="${i+1<c.ch?'done':i+1===c.ch?'cur':''}"></i>`).join('');
 $('#ageChip').textContent=`${c.age} 岁`;
 const cz=LIFE.cause[S.idx+1]||LIFE.cause[S.idx];const cz0=LIFE.cause[S.idx];
 setCause(cz0);drawRiver();
 if(c.echo&&S.marks.has(c.echo.need)&&!first&&!rd){setTimeout(()=>{toast(c.echo.t,'echo');Snd.echo();$$('#river .n-school').forEach(n=>n.classList.add('glow'))},500)}
}
function setCause(z){const [o,l,c]=z;$('#cause .o').style.width=o+'%';$('#cause .l').style.width=l+'%';$('#cause .c').style.width=c+'%';$('#cO').textContent=o;$('#cL').textContent=l;$('#cC').textContent=c;$('#cause').setAttribute('aria-label',`三色因果：出身 ${o}%，运气 ${l}%，选择 ${c}%`)}
function bindThumb(b,c){const d=b.dataset.d;
 if(!c.key){b.onclick=()=>commit(d);return}
 const start=e=>{if(e.repeat)return;e.preventDefault&&e.preventDefault();b.classList.add('hold');Snd.heartbeat();const f=$('.card.front');f.classList.add('pending');f.style.transform=d==='up'?'translateY(-8px)':`translateX(${d==='left'?-8:8}px) rotate(${d==='left'?-1:1}deg)`;f.querySelectorAll('.lbl').forEach(l=>l.style.opacity=l.classList.contains(d)?1:0);holdT=setTimeout(()=>{Snd.chime();commit(d)},650)};
 const stop=()=>{if(b.classList.contains('hold')&&holdT){clearTimeout(holdT);holdT=0;b.classList.remove('hold');const f=$('.card.front');if(f){f.classList.remove('pending');f.style.transform='';f.querySelectorAll('.lbl').forEach(l=>l.style.opacity=0)}}};
 b.onpointerdown=start;b.onpointerup=stop;b.onpointerleave=stop;b.onpointercancel=stop;
 b.onkeydown=e=>{if(e.key===' '||e.key==='Enter')start(e)};b.onkeyup=e=>{if(e.key===' '||e.key==='Enter')stop()};
 b.onclick=e=>{if(e.detail===0)return;};}
function bindDrag(el,c){if(!el)return;let x0,y0,dx=0,dy=0,id;
 el.onpointerdown=e=>{id=e.pointerId;el.setPointerCapture(id);x0=e.clientX;y0=e.clientY;dx=dy=0;el.classList.add('drag');el.classList.remove('nudge');dragging=el};
 el.onpointermove=e=>{if(dragging!==el)return;dx=e.clientX-x0;dy=e.clientY-y0;el.style.transform=`translate(${dx}px,${Math.min(dy,40)}px) rotate(${dx/18}deg)`;
  const d=dir(dx,dy,c);el.querySelectorAll('.lbl').forEach(l=>l.style.opacity=l.classList.contains(d)?cl(Math.max(Math.abs(dx),-dy)/90):0);$$('.thumb').forEach(t=>t.classList.toggle('hot',t.dataset.d===d))};
 el.onpointerup=el.onpointercancel=()=>{if(dragging!==el)return;dragging=null;el.classList.remove('drag');const d=dir(dx,dy,c);const far=Math.abs(dx)>90||dy<-90;
  if(far&&d&&!c.key)return commit(d);
  el.style.transform='';el.querySelectorAll('.lbl').forEach(l=>l.style.opacity=0);
  if(far&&d&&c.key){toast('关键抉择要按住下方按钮确认，不能一滑而过');$$('.thumb').forEach(t=>t.classList.toggle('hot',t.dataset.d===d))}else $$('.thumb').forEach(t=>t.classList.remove('hot'))}}
function dir(dx,dy,c){let d=null;if(-dy>Math.abs(dx)&&-dy>30)d='up';else if(dx<-30)d='left';else if(dx>30)d='right';if(d&&!c.opts[d]){d=c.opts.up&&Object.keys(c.opts).length===1?'up':null}return d}
let busy=false;
function commit(d){if(busy)return;const c=curCard();if(!c||!c.opts[d])return;busy=true;record(c,d);Snd.flip();
 if(!$('#reader').hidden){busy=false;return readerResult(c,d)}
 const el=$('.card.front'),W=innerWidth;el.classList.add('out');el.style.transform=d==='up'?`translate(0,-${innerHeight}px)`:`translate(${d==='left'?-W:W}px,40px) rotate(${d==='left'?-18:18}deg)`;el.style.opacity=0;
 const o=c.opts[d];if(c.ch===7){$('#epi').textContent=o.l;}
 setCause(LIFE.cause[S.idx+1]);Snd.river();
 setTimeout(()=>{busy=false;advance(c,d)},soft()?120:380)}
function advance(c,d){if(S.idx>=LIFE.cards.length-1){closeLife();return}
 const nx=LIFE.cards[S.idx+1],next=()=>{S.idx++;renderCard(false);renderPanes();if(nx.ch!==c.ch&&!Q.has('notc'))showTitle(nx.ch);$('.card.front')&&$('.card.front').focus({preventScroll:true})};
 if(nx.ch!==c.ch&&S.mode==='full'&&LIFE.hooks[c.ch])showHook(c.ch,d,next);else next()}
/* ---------- v4 小说层：章节标题卡、读页、章末钩子 ---------- */
const CNUM='一二三四五六七';
function typeIn(el,t,ms=42,done){el.textContent='';if(soft()||AT!==null){el.textContent=t;done&&done();return}let i=0;const step=()=>{el.textContent=t.slice(0,++i);if(i%3===0)Snd.tick&&0;if(i<t.length)el._t=setTimeout(step,'，。：”'.includes(t[i-1])?ms*6:ms);else done&&done()};clearTimeout(el._t);step()}
let tcT=0;function showTitle(ch){const o=$('#titleCard');$('#tcK').textContent=`第 ${CNUM[ch-1]} 章 · ${LIFE.chapters[ch-1]}`;$('#tcT').textContent=`「${LIFE.chTitles[ch-1]}」`;$('#tcS').textContent=LIFE.chAges[ch-1];$('#tcE').textContent='';
 o.hidden=false;o.classList.remove('out');void o.offsetWidth;o.classList.add('in');Snd.whoosh&&!soft()&&Snd.whoosh();setTimeout(()=>typeIn($('#tcE'),LIFE.chEpi[ch-1],60),soft()?0:700);
 const close=()=>{clearTimeout(tcT);o.classList.add('out');setTimeout(()=>{o.hidden=true;o.classList.remove('in','out')},soft()?60:500)};o.onclick=close;clearTimeout(tcT);if(!Q.has('holdtc'))tcT=setTimeout(close,soft()?900:3000)}
function hookText(ch,d){const h=LIFE.hooks[ch];return h.byPick?h.byPick[d]||h.byPick.right:h.t}
function showHook(ch,d,next){const o=$('#hookScr'),h=LIFE.hooks[ch];$('#hkK').textContent=`第${CNUM[ch-1]}章 完 ·「${LIFE.chTitles[ch-1]}」`;$('#hkType').textContent=`章末钩子 · ${h.type}`;
 const nx=ch+1;$('#hkNext').innerHTML=`下一章 · ${LIFE.chapters[nx-1]}「${LIFE.chTitles[nx-1]}」 →`;
 o.hidden=false;o.classList.remove('in');void o.offsetWidth;o.classList.add('in');Snd.heartbeat();setTimeout(()=>typeIn($('#hkT'),hookText(ch,d),48),soft()?0:600);
 $('#hkNext').onclick=()=>{o.hidden=true;o.classList.remove('in');next()};
 $('#hkSave').onclick=()=>toast('已存档在「'+LIFE.chTitles[ch]+'」之前。明天打开，会从这句话接着读（原型不保存）')}
function renderReader(c,first){const R=LIFE.reader,el=$('#reader'),memV=S.mem[0]||'外婆的声音';
 const ps=R.paras.filter(p=>(!p.echo||S.marks.has(p.echo))&&(!p.v||p.v===memV));
 const wi=S.whatIf?`<p class="rd-wi">如果当时 · 上一次你选了「${S.whatIf}」。这一次呢？</p>`:'';
 el.innerHTML=`<div class="rd-page">${wi}<p class="rd-k">第${CNUM[R.ch-1]}章 · ${LIFE.chapters[R.ch-1]} · ${c.age} 岁</p><h3 class="rd-h">「${LIFE.chTitles[R.ch-1]}」</h3>
  ${ps.map(p=>p.echo?`<p class="rd-p rd-echo"><span>${p.k}</span>${p.t}</p>`:p.v?`<p class="rd-p rd-voice"><span>记忆的声音 · ${p.v}</span>${p.t}</p>`:`<p class="rd-p${p.last?' rd-last':''}">${p.t}</p>`).join('')}
  <p class="rd-src">数据锚 · ${c.src} · ${c.cw||''}</p><div id="rdRes"></div></div>`;
 const all=Q.get('read')==='all'||soft()||AT!==null;const nodes=$$('#reader .rd-p');
 $('#hint').textContent='读完再选 · 这是关键抉择：按住按钮 0.65 秒确认';
 if(all){nodes.forEach(n=>n.classList.add('in'))}else{let k=0;$('#thumbs').classList.add('wait');nodes.forEach(n=>n.classList.add('pend'));const show=()=>{if(k>=nodes.length){$('#thumbs').classList.remove('wait');return}const n=nodes[k++];n.classList.remove('pend');void n.offsetWidth;n.classList.add('in');if(n.classList.contains('rd-echo')){Snd.echo();toast('回响：9 岁蹚过的那条河，现在亮了','echo')}el.scrollTo({top:el.scrollHeight,behavior:'smooth'});setTimeout(show,n.textContent.length*26+500)};setTimeout(show,first?3200:600);el.onclick=()=>{nodes.forEach(n=>{n.classList.remove('pend');n.classList.add('in')});k=nodes.length;$('#thumbs').classList.remove('wait');el.scrollTo({top:el.scrollHeight})}}
 if(Q.get('res')&&first){const d=Q.get('res');record(c,d);readerResult(c,d,true)}}
function readerResult(c,d,instant){const R=LIFE.reader,box=$('#rdRes'),el=$('#reader');$('#thumbs').innerHTML='';$('#hint').textContent='';
 const lines=[{t:R.picks[d],pick:1},...R.result[d].map(x=>typeof x==='string'?{t:x}:x)];
 box.innerHTML=`<p class="rd-sep">· · ·</p>`+lines.map(x=>`<p class="rd-p${x.pick?' rd-pick':''}${x.glow?' rd-glow':''}">${x.glow?'<span>微光时刻</span>':''}${x.t}</p>`).join('')+`<button class="rd-next" id="rdNext">合上这一章</button>`;
 const nodes=[...box.querySelectorAll('.rd-p')];
 setCause(LIFE.cause[S.idx+1]);Snd.chime();renderPanes();
 const fin=()=>{$('#rdNext').classList.add('in');el.scrollTo({top:el.scrollHeight,behavior:instant?'auto':'smooth'})};
 if(instant||soft()){nodes.forEach(n=>n.classList.add('in'));fin()}else{let k=0;nodes.forEach(n=>n.classList.add('pend'));const show=()=>{if(k>=nodes.length)return fin();const n=nodes[k++];n.classList.remove('pend');void n.offsetWidth;n.classList.add('in');if(n.classList.contains('rd-glow'))Snd.star();el.scrollTo({top:el.scrollHeight,behavior:'smooth'});setTimeout(show,n.textContent.length*24+500)};show()}
 $('#rdNext').onclick=()=>{$('#tp-story').classList.remove('reading');advance(c,d)}}
function closeLife(){S.ended=true;toast('合上这一生');if(!soft()){$('#flash').classList.remove('go');void $('#flash').offsetWidth;$('#flash').classList.add('go')}setTimeout(()=>go('ending'),soft()?200:700)}
addEventListener('keydown',e=>{if(S.screen!=='play'||e.repeat)return;const m={ArrowLeft:'left',ArrowUp:'up',ArrowRight:'right'}[e.key];if(!m)return;const c=curCard();let d=c.opts[m]?m:(Object.keys(c.opts).length===1?Object.keys(c.opts)[0]:null);if(!d)return;e.preventDefault();
 const b=$(`.thumb[data-d="${d}"]`);if(c.key){b.focus();b.onkeydown({key:'Enter',repeat:false});const up=ev=>{if(ev.key===e.key){b.onkeyup({key:'Enter'});removeEventListener('keyup',up)}};addEventListener('keyup',up)}else commit(d)});
// 河流：每一年一段，颜色 = 那一段由什么决定；节点 = 每张卡；弯折方向来自你的选择
function riverPts(h,w,upto){const pts=[];let bend=0;const picks=S.picks;for(let y=0;y<=63;y++){const p=picks.find(q=>q.age===y);if(p)bend+=(p.d==='left'?-1:p.d==='right'?1:0)*.18;const yy=16+y/63*(h-32);const xx=w/2+Math.sin(y/7+1)*w*.22+bend*w*.5*Math.sin(y/20);pts.push([cl(xx,6,w-6),yy])}return pts}
function drawRiver(){const sv=$('#river'),w=sv.clientWidth||40,h=sv.clientHeight||500;sv.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const c=curCard(),age=c?c.age:63,pts=riverPts(h,w),wide=w>120;
 const segCol=y=>{let t='o';for(const p of S.picks){if(p.age<=y)t=p.card.tag}return COL[t]};
 let s=`<path d="M${pts.map(p=>p.join(',')).join(' L')}" fill="none" stroke="#ffffff1c" stroke-width="2" stroke-dasharray="2 5"/>`;
 for(let y=0;y<age;y++){s+=`<line x1="${pts[y][0]}" y1="${pts[y][1]}" x2="${pts[y+1][0]}" y2="${pts[y+1][1]}" stroke="${segCol(y)}" stroke-width="${wide?4:3}" stroke-linecap="round"/>`}
 S.picks.forEach(p=>{const q=pts[p.age];s+=`<circle class="n-${p.o.mark||''}" cx="${q[0]}" cy="${q[1]}" r="${p.card.key?6:4.5}" fill="#04060D" stroke="${COL[p.card.tag]}" stroke-width="2.5"><title>${p.age} 岁 ${p.o.s}</title></circle>`;
  if(wide)s+=`<text x="${q[0]+12}" y="${q[1]+4}" fill="#C9C3B6" font-size="12" font-family="Noto Sans CJK SC">${p.age} 岁 · ${p.o.s}</text>`});
 const q=pts[age];s+=`<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="#fff"><animate attributeName="r" values="6;10;6" dur="1.8s" repeatCount="indefinite"/></circle><circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="#04060D"/>`;
 if(wide)s+=`<text x="${q[0]+14}" y="${q[1]+4}" fill="#fff" font-size="13" font-weight="600" font-family="Noto Sans CJK SC">${age} 岁 · 现在</text><text x="${pts[63][0]+12}" y="${pts[63][1]}" fill="#9AA3B5" font-size="11" font-family="DM Mono">63</text>`;
 sv.innerHTML=s+`<style>.glow{filter:drop-shadow(0 0 6px #9B8CFF);stroke:#9B8CFF}</style>`}
// 四个 Tab
function setTab(t){$$('.tabs [role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));
 const desk=DESK.matches;['story','people','mem','data'].forEach(k=>{$('#tp-'+k).hidden=desk?(k==='story'?false:k!==(t==='story'?'mem':t)):k!==t})}
$$('.tabs [role=tab]').forEach(b=>b.onclick=()=>{setTab(b.dataset.tab);Snd.tick()});
DESK.addEventListener('change',()=>{if(S.screen==='play'){setTab($('.tabs [aria-selected=true]').dataset.tab);drawRiver()}});
function renderPanes(){
 $('#tp-people').innerHTML='<h4>人物 · 会随人生出现</h4>'+LIFE.people.map((p,i)=>`<div class="person" style="${i>=5&&S.idx<4?'opacity:.35':''}"><span class="av">${p.n[0]}</span><div><b>${p.n}</b><span class="bn" lang="bn">${p.bn}</span><p>${i>=5&&S.idx<4?'尚未相遇':p.r}</p></div></div>`).join('');
 $('#tp-mem').innerHTML='<h4>记忆与抉择 · 这一生到目前</h4>'+`<div class="memrow"><span class="y">0</span><span class="dt" style="background:${COL.o}"></span><p>出生在库尔纳<small>出身 · 收入档位 2/5</small></p></div>`+S.picks.map(p=>`<div class="memrow"><span class="y">${p.age}</span><span class="dt" style="background:${COL[p.card.tag]}"></span><p>${p.o.l}<small>${p.card.title} · ${TAGN[p.card.tag]}${p.card.key?' · 关键抉择':''}</small></p></div>`).join('')+(S.picks.length?'':'<p style="color:var(--c-mut);font-size:14px">还没有记忆。滑出第一张卡。</p>');
 $('#tp-data').innerHTML='<h4>数据 · 每张卡背后的来源</h4><div class="datarow">三色因果条<small>出身 = 出生时已定（地点、家庭、档位）；运气 = 随机事件；选择 = 你按下的按钮。每年按主导因素计入一格。</small></div>'+LIFE.cards.slice(0,S.idx+1).map(c=>`<div class="datarow">${c.age} 岁 · ${c.title}<small>${c.src}</small></div>`).join('')+'<div class="datarow">本原型全部为示意数据<small>正式版每张卡链接到原始数据表与年份</small></div>'}

/* ---------- 4 结局：A 的星座 → C 的 9:16 生成海报 ---------- */
let eRaf=0;
function hashS(s){let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function endEnter(){const cv=$('#posterCv'),r=cv.getBoundingClientRect(),dpr=2;cv.width=r.width*dpr;cv.height=r.height*dpr;
 if(!S.picks.length)LIFE.cards.forEach((c,k)=>record(c,k===0?'left':c.opts.right?'right':'up'));
 const last=S.picks[S.picks.length-1];$('#epi').textContent=last.o.l;renderEndingV4();
 $('#endStats').innerHTML=[['63 年','比孟加拉女性预期寿命约少 11 年'],[S.picks.length+' 次抉择','其中 2 次关键长按'],[S.marks.has('school')&&S.marks.has('stay')?'1 次回响':'0 次回响','9 岁上学 → 14 岁外婆说情'],['31%','同命玩家也让女儿读完中学（示意）']].map(x=>`<li><b>${x[0]}</b>${x[1]}</li>`).join('');
 const P=posterModel(cv.width,cv.height);
 if(AT!==null){drawPoster(cv,P,AT);return}
 const t0=performance.now(),loop=n=>{let t=(n-t0)/1000;if(soft())t=t*0+6;drawPoster(cv,P,t);if(t<5.2)eRaf=requestAnimationFrame(loop)};eRaf=requestAnimationFrame(loop)}
function endLeave(){cancelAnimationFrame(eRaf)}
function posterModel(W,H){let s=hashS(LIFE.code+S.picks.map(p=>p.d).join(''));const rnd=()=>(s^=s<<13,s^=s>>>17,s^=s<<5,(s>>>0)/4294967296);
 const keys=new Map(S.picks.map(p=>[p.age,p]));let bend=0;const stars=[];
 for(let y=0;y<=63;y++){const p=keys.get(y);if(p)bend+=(p.d==='left'?-1:p.d==='right'?1:0)*.07;
  const a=y*.42,rad=(14+y*4.1)*W/680;const cx=W/2+Math.cos(a)*rad+ (rnd()-.5)*6,cy=H*.4+Math.sin(a)*rad+(rnd()-.5)*6;
  const ry=H*.07+y/63*H*.58,rx=W*(.5+Math.sin(y/9)*.2+bend);
  const tag=p?p.card.tag:null;stars.push({c:[cx,cy],r:[cl(rx,W*.12,W*.88),ry],tag,key:p&&p.card.key,y,tw:rnd()})}
 return{W,H,stars}}
function drawPoster(cv,P,t){const c=cv.getContext('2d'),{W,H,stars}=P;c.clearRect(0,0,W,H);
 const appear=cl(t/2.2),m=ease(cl((t-2.6)/1.4)),txt=cl((t-4)/.8);
 // 海报底：孟加拉绿 + 红日（国旗意象），随变形淡入
 c.globalAlpha=m;const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0D3B2E');g.addColorStop(1,'#06140F');c.fillStyle=g;c.fillRect(0,0,W,H);
 c.fillStyle='#E2532F';c.globalAlpha=m*.85;c.beginPath();c.arc(W*.6,H*.2,W*.17,0,7);c.fill();c.globalAlpha=1;
 // 星座连线（关键事件之间）→ 变成河
 const pos=s=>[s.c[0]+(s.r[0]-s.c[0])*m,s.c[1]+(s.r[1]-s.c[1])*m];
 const shown=Math.floor(appear*64);
 c.lineWidth=W/150;c.strokeStyle=`rgba(244,234,218,${.25+.55*m})`;c.beginPath();
 stars.slice(0,shown).forEach((s,i)=>{const p=pos(s);if(m>0||s.tag){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}});
 if(m>0)c.stroke();else{c.strokeStyle='rgba(244,185,66,.35)';c.beginPath();stars.slice(0,shown).filter(s=>s.tag).forEach((s,i)=>{i?c.lineTo(...s.c):c.moveTo(...s.c)});c.stroke()}
 stars.slice(0,shown).forEach(s=>{const p=pos(s);const big=s.tag?(s.key?W/38:W/55):W/140;const col=s.tag?COL[s.tag]:'#F4EADA';
  c.fillStyle=col;c.globalAlpha=s.tag?1:.55+.45*Math.sin(t*3+s.tw*20);c.beginPath();c.arc(p[0],p[1],big,0,7);c.fill();
  if(s.tag==='l'){c.strokeStyle=COL.l;c.lineWidth=W/300;c.beginPath();c.arc(p[0],p[1],big*2.2,0,7);c.stroke()}
  if(s.key){c.globalAlpha=.3;c.beginPath();c.arc(p[0],p[1],big*2.6,0,7);c.fill()}c.globalAlpha=1});
 if(txt<=0)return;c.globalAlpha=txt;
 const f=(sz,fam,wt='400')=>`${wt} ${sz*W/300}px ${fam}`;c.fillStyle='#F4EADA';c.textBaseline='alphabetic';
 c.font=f(10,'DM Mono');c.fillText('此生 · No.'+LIFE.code,W*.07,H*.045);c.textAlign='right';c.fillText('1in8billion.live',W*.93,H*.045);c.textAlign='left';
 c.font=f(108,'Instrument Serif');c.fillText('63',W*.06,H*.725);const w63=c.measureText('63').width;c.font=f(14,'Noto Serif CJK SC');c.fillText('年 · 一生',W*.06+w63+W*.02,H*.715);
 const z=LIFE.cause[8],bx=W*.07,bw=W*.86,by=H*.745;let x=bx;[['o',z[0]],['l',z[1]],['c',z[2]]].forEach(([k,v])=>{c.fillStyle=COL[k];c.fillRect(x,by,bw*v/100-2,H*.009);x+=bw*v/100});
 c.font=f(9,'DM Mono');c.fillStyle='#C9D6CF';c.fillText(`出身 ${z[0]}%   运气 ${z[1]}%   选择 ${z[2]}%`,bx,by+H*.03);
 c.fillStyle='#F4EADA';c.font=f(22,'Instrument Serif');c.fillText(LIFE.name,bx,H*.82);c.font=f(10,'Noto Sans CJK SC');c.fillStyle='#C9D6CF';c.fillText('孟加拉 · 库尔纳 → 达卡 → 库尔纳 · '+LIFE.span,bx,H*.85);
 c.fillStyle='#F4B942';c.font=f(12.5,'Noto Serif CJK SC','600');wrap(c,$('#epi').textContent,bx,H*.892,bw,H*.03);
 c.fillStyle='#ffffff99';c.font=f(8.5,'DM Mono');c.fillText('你会活成谁？同一个开局挑战 → 1in8billion.live/s/'+LIFE.code,bx,H*.972);
 c.globalAlpha=1;$('#poster').classList.toggle('done',txt>=1);$('.end-txt').classList.toggle('on',t>4.2);$('#endK').textContent=t<2.6?`${shown} 颗星 · 每一年一颗`:'星座正在变成你的海报';if(txt>=1)$('#endK').textContent='海报已生成 · 示意数据';
 if(!drawPoster.st&&t>0&&t<2.2&&Math.random()<.2)Snd.star()}
function wrap(c,t,x,y,w,lh){let line='';for(const ch of t){if(c.measureText(line+ch).width>w&&!'，。”、；：！？'.includes(ch)){c.fillText(line,x,y);line=ch;y+=lh}else line+=ch}c.fillText(line,x,y)}
$('#copyBtn').onclick=()=>{const u='1in8billion.live/s/'+LIFE.code;try{navigator.clipboard&&navigator.clipboard.writeText(u)}catch(e){}toast('已复制 '+u+' · 朋友会从同一个摇篮出生（原型不会发送）')};
$('#shareBtn').onclick=()=>toast('海报已保存到相册（原型演示，不会上传或发布）');
$$('.fmt button').forEach(b=>b.onclick=()=>{$$('.fmt button').forEach(x=>x.classList.toggle('on',x===b));toast('原型只做了 9:16，其他格式为示意')});
$('#toPP').onclick=()=>{S.newPP=true;$('#ppCount').textContent='3';go('passport')};

/* ---------- v4 结局：愿望评分、稀有结局、丝线、如果当时、下一生 ---------- */
function wishScore(){const w=LIFE.wishes.find(x=>x.id===(S.wish||'next')),m=S.marks;const R=[];let n=1;
 if(w.id==='next'){if(m.has('school')){n++;R.push(['做到了','9 岁你蹚水上学，女儿后来也走了同一条路'])}if(m.has('stay')){n++;R.push(['做到了','14 岁你没有被安排，外婆替你说了话'])}if(m.has('daughter')){n++;R.push(['做到了','侨汇断了，你仍让 Ayesha 读完了中学'])}R.push(['没做到','母亲最后几年，你没能每天在她身边'])}
 else if(w.id==='far'){if(m.has('school'))n++,R.push(['做到了','你读完了书']);if(S.picks.some(p=>p.card.sub==='ASHULIA'))n++,R.push(['做到了','你去了达卡']);R.push(['没做到','你最后还是回到了那条河边'])}
 else{if(m.has('shop'))n+=2,R.push(['做到了','裁缝铺的收入撑起了一间砖房']);R.push(['没做到','气旋那年的屋顶，你一直记得'])}
 return{w,n:Math.min(n,5),R}}
function renderEndingV4(){const sc=wishScore(),E=LIFE.ending;
 $('#wishR').innerHTML=`<p class="ch-k">人生愿望 · ${sc.w.k}</p><p class="wr-t">${sc.w.t}</p><p class="wr-s" aria-label="评分 ${sc.n} / 5">${stars(sc.n)} <small>${['','几乎没碰到','走了一小段','走了一半','差一点','完整达成'][sc.n]}</small></p><ul class="wr-l">${sc.R.map(r=>`<li class="${r[0]==='做到了'?'ok':'no'}"><b>${r[0]}</b>${r[1]}</li>`).join('')}</ul>`;
 const rare=E.rare&&S.marks.has('school')&&S.marks.has('stay')&&S.marks.has('daughter');
 $('#endCode').innerHTML=`<p class="ch-k">${rare?'稀有结局':'结局'} · 图鉴 ${E.codex.endings[0]}/${E.codex.endings[1]}</p><b>「${rare?E.code:'风来了就重建'}」</b><small>${rare?'触发条件：'+E.cond:'还有 11 个结局等你'}</small><a class="codex-link" href="codex.html?from=ending&c=BGD${rare?'&open=bell':''}">查看图鉴 · 11 个剪影 →</a>`;
 $('#threadCard').innerHTML=`<p class="ch-k">解锁丝线 · ${E.thread.got}/${E.thread.all}</p><b>${E.thread.n}</b><small>${E.thread.d}</small>`;
 const p14=S.picks.find(p=>p.age===14);$('#wiD').textContent=p14?'上一次：'+p14.o.l:'';
 $('#nextLives').innerHTML=LIFE.nextLives.map(l=>`<button class="nl" data-nl="${l.id}"><span class="nl-k">${l.k}</span><span class="nl-n">${l.n}<small>${l.where}</small></span><span class="nl-d">${l.d}</span></button>`).join('');
 $$('.nl').forEach(b=>b.onclick=()=>nextLife(b.dataset.nl))}
$('#whatIfBtn').onclick=()=>{const k=LIFE.cards.findIndex(c=>c.age===14),p14=S.picks.find(p=>p.age===14);S.whatIf=p14?p14.o.l:null;
 const keep=S.picks.slice(0,k);S.picks=[];S.marks=new Set();S.mem=[];keep.forEach(p=>record(p.card,p.d));S.idx=k;S.ended=false;toast('如果当时：回到 14 岁那个晚上。前面的人生不变');
 S.skipEnter=true;go('play')};
function nextLife(id){const l=LIFE.nextLives.find(x=>x.id===id);if(id==='rand'){S.lineage=null;go('home');return}
 if(id==='stranger'){toast('正式版：你会作为 Asha Gurung 出生在博卡拉；她父亲的工棚里，有一张 Tanvir 的合影');return}
 S.lineage=l;BT={lat:l.lat,lon:l.lon};$('#coord').textContent=`${l.lat}°N ${l.lon}°E · 达卡`;$('#bWhere').textContent=l.where+' · 季风初 · 05:12';
 $('#nm').innerHTML=[...l.n].map((c,i)=>`<span style="animation-delay:${i*45}ms">${c===' '?'&nbsp;':c}</span>`).join('');$('#nm').setAttribute('aria-label',l.n);
 $('#bNative').innerHTML=`<span lang="bn">${l.bn}</span> · 你是 Nusrat 的外孙女 · 继承丝线「外婆的说情」 <span class="sample">示意数据</span>`;
 $$('.fate').forEach((f,i)=>{f.querySelector('.a').textContent=l.fate[i].a;f.querySelector('.b').textContent=l.fate[i].b});
 $('#liveBtn').textContent='展 开 她 的 一 生';go('birth')}

/* ---------- 5 护照夹（B）：一生一页，盖章 ---------- */
function stampHTML(st,i,anim){const sh=['round','rect','oct'][i%3],rot=((i*37)%17)-8;return `<div class="stamp ${sh} ${st[3]}${anim?' slam':''}" style="--rot:${rot}deg;${anim?`animation-delay:${300+i*140}ms`:''}"><b>${st[0]}</b><span>${st[1]}</span><small>${st[2]}</small></div>`}
function ppEnter(){if(!S.picks.length)LIFE.cards.forEach(c=>record(c,c.opts.right?'right':'up'));
 const mine=[['0','BORN','KHULNA','o'],...S.picks.map(p=>[String(p.age),p.o.s,p.card.sub,p.card.tag])];
 const anim=S.newPP&&!soft()&&AT===null;
 const page=(name,place,years,cc,st,isNew,an)=>`<article class="pp${isNew?' new':''}" aria-label="${name} 的护照页"><div class="pp-top"><span>PASSPORT · 此生</span><span>${cc}</span></div>
  ${isNew?'<div class="seal" aria-label="火漆：新收录">封</div>':''}<div class="pp-name">${name}</div><div class="pp-place">${place} · ${years} 年 · ${st.length} 枚章</div>
  <div class="pp-grid">${st.map((s,i)=>stampHTML(s,i,an)).join('')}</div><div class="mrz">P&lt;${cc}&lt;${name.toUpperCase().replace(/\s+/g,'&lt;&lt;')}&lt;&lt;&lt;&lt;${years}&lt;&lt;&lt;</div></article>`;
 $('#shelf').innerHTML=page(LIFE.name,'孟加拉 · 库尔纳',63,'BGD',mine,true,anim)+LIFE.others.map(o=>page(o.name,o.place,o.years,o.cc,o.stamps,false,false)).join('');
 $('#ppStamps').textContent=mine.length+LIFE.others.reduce((a,o)=>a+o.stamps.length,0);
 if(anim){mine.forEach((_,i)=>setTimeout(()=>Snd.stamp(),300+i*140));S.newPP=false}}
$('#againBtn').onclick=()=>go('home');$('#ppChallenge').onclick=()=>toast('同命挑战链接已复制：1in8billion.live/s/K7Q2（原型不会发送）');

if(Q.get('soft')==='1')setSoft(true);
route();
