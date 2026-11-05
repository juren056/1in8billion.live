export function birthRitual(host,globe,{soft,labels,sound,effect='stars',effectLabel=''}){let timers=[],frame=0,done=false;const name=host.querySelector('[data-birth-name]'),deck=host.querySelector('.fate-deck'),advance=host.querySelector('[data-action=advance]'),caption=host.querySelector('[data-birth-caption]'),place=host.querySelector('[data-birth-place]');const cards=[...deck.children];host.dataset.birthEffect=effect;const screen=host.querySelector('#s-birth');let moments;
 if(!soft&&effect==='moments'){moments=document.createElement('div');moments.className='birth-moments';moments.setAttribute('aria-hidden','true');for(const file of ['reflection-child-bike.avif','reflection-departure-station.avif','reflection-memory-photos.avif']){const image=document.createElement('img');image.src='/public-assets/photography/'+file;image.alt='';image.width=960;image.height=600;image.decoding='async';image.onerror=()=>image.hidden=true;moments.append(image);}screen.append(moments);}
 const tag=document.createElement('span');tag.className='birth-effect-label';tag.textContent=effectLabel;caption.before(tag);
 function revealCard(c){c.classList.add('revealed');sound('flip');}

 function finish(){if(done)return;done=true;timers.forEach(clearTimeout);cancelAnimationFrame(frame);host.classList.remove('birth-preparing','birth-zooming');moments?.remove();host.classList.add('birth-complete');deck.classList.add('revealed');deck.removeAttribute('aria-hidden');for(const c of cards)c.classList.add('revealed');name.removeAttribute('aria-hidden');place.removeAttribute('aria-hidden');place.classList.add('revealed');advance.disabled=false;const skip=host.querySelector('[data-action=skip]'),focused=skip===document.activeElement;skip.hidden=true;if(focused)advance.focus({preventScroll:true});host.querySelector('.birth-dock')?.classList.add('ready');caption.textContent=labels[3];if(globe){globe.zoom=0;globe.draw();}}
 function at(ms,fn){timers.push(setTimeout(()=>{if(!done)fn();},ms));}
 if(soft){finish();return{finish,stop:()=>globe?.pause()};}
 host.classList.add('birth-preparing');host.classList.remove('birth-complete');name.setAttribute('aria-hidden','true');place.setAttribute('aria-hidden','true');place.classList.remove('revealed');deck.setAttribute('aria-hidden','true');advance.disabled=true;caption.textContent=labels[0];
 const deal=()=>{host.classList.add('birth-dealing');deck.removeAttribute('aria-hidden');};
 if(effect==='cards'){
  globe?.pause();deal();cards.forEach(c=>c.classList.add('dealt'));caption.textContent=labels[1];
  at(1600,()=>{host.classList.add('birth-shuffled');sound('whoosh');});
  cards.forEach((c,i)=>at(2400+i*650,()=>revealCard(c)));
  at(3800,()=>{caption.textContent=labels[2];place.removeAttribute('aria-hidden');place.classList.add('revealed');});
  at(4800,()=>{name.removeAttribute('aria-hidden');host.classList.remove('birth-preparing');});at(5600,finish);
 }else{
  if(effect==='moments'){globe?.pause();moments.children[0].classList.add('on');at(1500,()=>{moments.children[0].classList.remove('on');moments.children[1].classList.add('on');sound('page');});at(3000,()=>{moments.children[1].classList.remove('on');moments.children[2].classList.add('on');sound('page');});at(4400,()=>moments.classList.add('leaving'));}
  at(1400,()=>{caption.textContent=labels[1];place.removeAttribute('aria-hidden');place.classList.add('revealed');host.classList.add('birth-zooming');if(effect==='stars'&&globe){globe.lock=true;const started=performance.now(),lon=globe.lon0,lat=globe.lat0,target=globe.target||[lat,lon],delta=((target[1]-lon+540)%360)-180;const zoom=t=>{if(done)return;const p=Math.min(1,(t-started)/2400),ease=1-(1-p)**3;globe.lon0=lon+delta*ease;globe.lat0=lat+(target[0]-lat)*ease;globe.zoom=.34*ease;if(p<1)frame=requestAnimationFrame(zoom);};frame=requestAnimationFrame(zoom);}sound('whoosh');});
  at(3800,()=>{caption.textContent=labels[2];sound('heartbeat');});at(4200,deal);cards.forEach((c,i)=>at(4800+i*600,()=>revealCard(c)));at(6600,()=>{name.removeAttribute('aria-hidden');host.classList.remove('birth-preparing');});at(7100,finish);
 }

 return{finish,stop(){done=true;moments?.remove();tag.remove();timers.forEach(clearTimeout);cancelAnimationFrame(frame);globe?.pause();host.classList.remove('birth-preparing','birth-zooming','birth-dealing','birth-complete');}};
}
export function animatePoster(draw,{soft,onComplete}){let frame=0,done=false,start=performance.now();const finish=()=>{done=true;cancelAnimationFrame(frame);draw(4800);onComplete?.();};if(soft){finish();return{finish,stop:()=>{}};}const tick=now=>{if(done)return;const t=now-start;draw(t);if(t<4800)frame=requestAnimationFrame(tick);else finish();};frame=requestAnimationFrame(tick);return{finish,stop(){done=true;cancelAnimationFrame(frame);}};}
