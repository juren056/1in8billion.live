import {installEntry} from './entry.js';
import {watchDockSpace} from './dock-space.js';
import {isLegacyReplay} from './seed.js';
import {readProgress,saveProgress} from './engine.js';
const config=JSON.parse(document.querySelector('#page-config').textContent),root=document.documentElement;
let settings=readProgress().settings;const reduced=matchMedia('(prefers-reduced-motion:reduce)');const classroom=new URLSearchParams(location.search).get('edu')==='1';root.dataset.soft=classroom||settings.soft||reduced.matches?'1':'0';
function setSetting(key,value){const p=readProgress();p.settings[key]=value;saveProgress(p);}
if(isLegacyReplay(location.hash))document.querySelector('[data-legacy-replay]')?.removeAttribute('hidden');
const q=new URLSearchParams(location.search);if(q.get('edu')==='1')document.querySelector('[data-classroom]')?.removeAttribute('hidden');
let mode=settings.mode==='quick'?'quick':'full';
function syncMode(){document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-checked',b.dataset.mode===mode?'true':'false'));}
syncMode();document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;setSetting('mode',mode);syncMode();}));
let soundPromise;function sound(){return soundPromise??=import(config.assets.sound).then(()=>{window.Snd.setSoft(root.dataset.soft==='1');/* The unchanged engine also names a cue unlock; notify its internal gesture listener after deferred import. This runs only from the real first-gesture handler. */if(!window.Snd.state.unlocked&&navigator.userActivation?.hasBeenActive)document.dispatchEvent(new Event('touchend'));window.Snd.music(root.dataset.page==='passport'?'passport':'lobby');window.Snd.onChange(syncAudio);syncAudio();document.dispatchEvent(new Event('audio-ready'));return window.Snd;});}
window.ThisOneLifeAudio={ready:sound};
async function firstGesture(){const s=await sound();s.play('ui');}
document.addEventListener('pointerdown',firstGesture,{once:true});document.addEventListener('keydown',firstGesture,{once:true});
function syncAudio(){let state=window.Snd?.state;try{state??=JSON.parse(localStorage.getItem('cisheng:audio-v2')||'null');}catch{}
 const soft=root.dataset.soft==='1',copy=config.copy.controlState,states=[];
 for(const b of document.querySelectorAll('[data-audio]')){const k=b.dataset.audio,on=state?.[k+'On']??true,volume=state?.[k]??(k==='music'?.5:.8),status=!on?'off':soft||state?.on===false||volume===0?'muted':'on';states.push(status);b.setAttribute('aria-pressed',String(on));b.dataset.state=status;b.querySelector('[data-audio-state]').textContent=copy[status];b.setAttribute('aria-label',config.copy[k==='music'?'music':'sound']+': '+copy[status]);}
 for(const input of document.querySelectorAll('[data-volume]'))input.value=Math.round((state?.[input.dataset.volume]??(input.dataset.volume==='music'?.5:.8))*100);
 const status=states.includes('on')?'on':states.every(s=>s==='off')?'off':'muted',summary=document.querySelector('.volume-tools>summary');summary.dataset.state=status;summary.querySelector('[data-sound-state]').textContent=copy[status];summary.setAttribute('aria-label',config.copy.reference.sound+': '+copy[status]+' · '+config.copy.music+' / '+config.copy.sound);
 const button=document.querySelector('button[data-soft]');button.dataset.state=soft?'on':'off';button.setAttribute('aria-pressed',String(soft));button.querySelector('[data-soft-state]').textContent=copy[soft?'on':'off'];button.setAttribute('aria-label',config.copy.soft+': '+copy[soft?'on':'off']);document.querySelector('[data-soft-note]').hidden=!soft;
}
document.querySelectorAll('[data-audio]').forEach(b=>b.addEventListener('click',async()=>{const s=await sound();const on=b.dataset.audio==='music'?s.toggleMusic():s.toggleSfx();b.setAttribute('aria-pressed',String(on));}));
let globe;function syncLobby(){const home=root.dataset.page==='home',canvas=document.querySelector('#globe');if(canvas)canvas.hidden=!home;if(globe){if(home&&root.dataset.soft!=='1')globe.resume();else globe.pause();}}document.addEventListener('page-content-ready',syncLobby);function highlightCity(){const slot=document.querySelector('[data-city-slot]'),item=slot?.children[Number(slot.dataset.index||0)];if(globe&&item){globe.target=[Number(item.dataset.lat),Number(item.dataset.lon)];globe.lon0=globe.target[1];globe.lat0=globe.target[0];globe.draw();}}if(root.dataset.page==='home')import(config.assets.globe).then(m=>{globe=m.createGlobe(document.querySelector('#globe'));const place=(draw=true)=>{globe.cx=innerWidth>=900?.7:.5;globe.cy=innerWidth>=900?.54:.56;if(draw)globe.draw();};place(false);highlightCity();addEventListener('resize',place);syncLobby();});
document.querySelector('button[data-soft]').addEventListener('click',()=>{const soft=root.dataset.soft!=='1'||reduced.matches;root.dataset.soft=soft?'1':'0';document.querySelector('button[data-soft]').setAttribute('aria-pressed',String(soft));setSetting('soft',soft);window.Snd?.setSoft(soft);syncAudio();syncLobby();});
document.querySelector('button[data-soft]').setAttribute('aria-pressed',String(root.dataset.soft==='1'));
async function mountSurface(){const play=root.dataset.page==='play',collection=['passport','codex'].includes(root.dataset.page);if(!play&&!collection)return;const host=document.querySelector(play?'#game':'#collection');host.setAttribute('aria-busy','true');document.querySelectorAll(play?'#game button':'#collection button,#passport-transfer button').forEach(b=>b.disabled=true);try{const module=await import(play?config.assets.game:config.assets.collection);await(play?module.mountGame(config):module.mountCollection(config));}catch{const message=document.createElement('p');message.setAttribute('role','alert');message.textContent=config.copy.ux.moduleError;const retry=document.createElement('button');retry.className='cta';retry.dataset.retryModule='';retry.textContent=config.copy.ux.retry;retry.onclick=()=>location.reload();host.replaceChildren(message,retry);}finally{host.removeAttribute('aria-busy');}}mountSurface();
document.querySelectorAll('[data-volume]').forEach(input=>input.addEventListener('input',async()=>{const snd=await sound();snd.setVolume(input.dataset.volume,Number(input.value)/100);}));
reduced.addEventListener('change',()=>{root.dataset.soft=reduced.matches||readProgress().settings.soft?'1':'0';window.Snd?.setSoft(root.dataset.soft==='1');syncAudio();document.querySelector('button[data-soft]').setAttribute('aria-pressed',String(root.dataset.soft==='1'));syncLobby();});
syncAudio();

if(root.dataset.page==='home'){try{const saved=JSON.parse(localStorage.getItem('cisheng.v1')||'null');if(saved?.v===1&&saved.current){const a=document.createElement('a');a.href=config.prefix+'/play/';a.className='pill';a.textContent=config.copy.resume;document.querySelector('#resume-link').append(a);}}catch{}}

document.addEventListener('keydown',e=>{if(e.target.getAttribute('role')!=='radio'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const group=[...e.target.closest('[role=radiogroup]').querySelectorAll('[role=radio]')],i=group.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?group.length-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+group.length)%group.length;group[next].focus();group[next].click();});

document.querySelectorAll('[data-passport-count]').forEach(n=>{const count=readProgress().lives.length;n.textContent=count;n.parentElement.setAttribute('aria-label',config.copy.nav.passport+' '+count);});
const slot=document.querySelector('[data-city-slot]');if(slot){let index=0;const tick=()=>{if(document.hidden||root.dataset.page!=='home'||root.dataset.soft==='1')return;index=(index+1)%slot.children.length;slot.dataset.index=index;highlightCity();slot.style.transform=`translateY(${-index*1.25}em)`;};setInterval(tick,1800);}

// Keep the localized fallback notice outside the clipped SEO heading and make
// room for its real wrapped height without changing the two authored locales.
let fallbackObserver;function watchFallback(){fallbackObserver?.disconnect();const fallback=document.querySelector('.fallback-status:not([hidden])');if(fallback){const size=()=>root.style.setProperty('--fallback-h',fallback.getBoundingClientRect().height+'px');fallbackObserver=new ResizeObserver(size);fallbackObserver.observe(fallback);size();}else root.style.removeProperty('--fallback-h');}watchFallback();document.addEventListener('page-content-ready',watchFallback);

document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;for(const d of document.querySelectorAll('.languages[open]')){d.open=false;d.querySelector('summary').focus();}});
document.addEventListener('click',e=>{for(const d of document.querySelectorAll('.languages[open]'))if(!d.contains(e.target))d.open=false;});

installEntry(config,sound,()=>{document.querySelector('#globe')?.setAttribute('hidden','');globe?.pause();});
watchDockSpace();
