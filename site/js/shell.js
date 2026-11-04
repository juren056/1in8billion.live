const config=JSON.parse(document.querySelector('#page-config').textContent),root=document.documentElement;
try{root.dataset.soft=localStorage.getItem('cisheng:soft')==='1'||matchMedia('(prefers-reduced-motion:reduce)').matches?'1':'0';}catch{root.dataset.soft=matchMedia('(prefers-reduced-motion:reduce)').matches?'1':'0';}
const q=new URLSearchParams(location.search);if(q.get('edu')==='1')document.querySelector('[data-classroom]')?.removeAttribute('hidden');
let mode='full';try{mode=sessionStorage.getItem('cisheng:mode')||'full';}catch{}
function syncMode(){document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-checked',b.dataset.mode===mode?'true':'false'));}
syncMode();document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;try{sessionStorage.setItem('cisheng:mode',mode);}catch{}syncMode();}));
let soundPromise;function sound(){return soundPromise??=import(config.assets.sound).then(()=>{window.Snd.setSoft(root.dataset.soft==='1');window.Snd.unlock();window.Snd.music(root.dataset.page==='passport'?'passport':'lobby');window.Snd.onChange(syncAudio);return window.Snd;});}
async function firstGesture(){const s=await sound();s.play('ui');}
document.addEventListener('pointerdown',firstGesture,{once:true});document.addEventListener('keydown',firstGesture,{once:true});
function syncAudio(){for(const b of document.querySelectorAll('[data-audio]')){const k=b.dataset.audio,on=window.Snd?.state?.[k+'On']??true;b.setAttribute('aria-pressed',String(on));}}
document.querySelectorAll('[data-audio]').forEach(b=>b.addEventListener('click',async()=>{const s=await sound();const on=b.dataset.audio==='music'?s.toggleMusic():s.toggleSfx();b.setAttribute('aria-pressed',String(on));}));
let globe;if(root.dataset.page==='home')import(config.assets.globe).then(m=>{globe=m.createGlobe(document.querySelector('#globe'));if(root.dataset.soft==='1')globe.pause();});
document.querySelector('[data-soft]').addEventListener('click',()=>{const soft=root.dataset.soft!=='1';root.dataset.soft=soft?'1':'0';document.querySelector('[data-soft]').setAttribute('aria-pressed',String(soft));try{localStorage.setItem('cisheng:soft',root.dataset.soft);}catch{}window.Snd?.setSoft(soft);if(globe)soft?globe.pause():globe.resume();});
document.querySelector('[data-soft]').setAttribute('aria-pressed',String(root.dataset.soft==='1'));
if(root.dataset.page==='play'&&config.assets.game)import(config.assets.game).then(m=>m.mountGame(config));
if(['passport','codex'].includes(root.dataset.page)&&config.assets.collection)import(config.assets.collection).then(m=>m.mountCollection(config));
syncAudio();

if(root.dataset.page==='home'){try{const saved=JSON.parse(localStorage.getItem('cisheng.v1')||'null');if(saved?.v===1&&saved.current){const a=document.createElement('a');a.href=config.prefix+'/play/';a.className='pill';a.textContent=config.copy.resume;document.querySelector('#resume-link').append(a);}}catch{}}
