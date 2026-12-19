import{contentAdsCopy}from'./content-ads-copy.js';
const key='1in8billion:advertising-choice:v1',c=contentAdsCopy(document.documentElement.dataset.siteLocale||document.documentElement.lang);
let sdk;
function loadSDK(publisher){
 if(!sdk)sdk=new Promise((resolve,reject)=>{
  const queue=window.adsbygoogle=window.adsbygoogle||[];queue.requestNonPersonalizedAds=1;
  const script=document.createElement('script');script.async=true;script.crossOrigin='anonymous';script.dataset.privacyTreatments='disablePersonalization';
  script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(publisher);script.onload=resolve;script.onerror=reject;document.head.append(script);
 });
 return sdk;
}
function storedChoice(){try{const value=JSON.parse(localStorage.getItem(key)||'null');return value&&['allow','deny'].includes(value.value)&&Number.isFinite(value.at)&&value.at<=Date.now()&&Date.now()-value.at<180*86400000?value.value:null;}catch{return null;}}
export function allowsAdPage(slot, url = new URL(location.href)) {
 if (url.hash) return false;
 if (!url.search) return true;
 if (!slot.hasAttribute('data-ad-game-entry')) return false;
 return [...url.searchParams].every(([name, value]) =>
  (name === 'autostart' && value === '1') || (name === 'country' && /^[A-Z]{3}$/.test(value)));
}
// Record placement-level diagnostics only. No ad contents, URL or click tracking.
function placementMetrics(slot, allowed) {
 const placement=slot.closest('[data-ad-placement]')?.dataset.adPlacement;
 const surface=document.documentElement.dataset.page;
 const sent=new Set();
 return stage=>{
  if(!['early-break','content-break','footer'].includes(placement) ||
     !['home','play','passport','codex','about','alternatives'].includes(surface) ||
     sent.has(stage) || !allowed())return;
  sent.add(stage);
  try{window.gtag?.('event','slot_'+stage,{placement,surface});}catch{}
 };
}
function measureView(ad,report){
 if(!('IntersectionObserver' in window))return;
 let timer,inView=false;
 const update=()=>{
  clearTimeout(timer);
  if(inView&&document.visibilityState==='visible')timer=setTimeout(()=>{
   if(ad.isConnected&&ad.dataset.adStatus==='filled'&&document.visibilityState==='visible')report('viewable');
   observer.disconnect();
   document.removeEventListener('visibilitychange',update);
  },1000);
 };
 const observer=new IntersectionObserver(entries=>{
  inView=entries.at(-1)?.intersectionRatio>=0.5;
  update();
 },{threshold:[0,0.5]});
 observer.observe(ad);
 document.addEventListener('visibilitychange',update);
}
export function installAdvertising(slot,policy){
 if(slot.dataset.adsInstalled)return;
 slot.dataset.adsInstalled='1';
 const zone=slot.closest('[data-ad-view]');let visible=false,loading=false,ready=false,submitted=false,failed=false;
 slot.setAttribute('aria-label',c.label);
 const active=()=>{if(!zone)return true;const view=document.querySelector('#view-'+zone.dataset.adView+'.active');return !zone.hidden&&!!view&&(zone.dataset.adView!=='life'||view.dataset.panel==='story')&&!document.querySelector('dialog[open],.modal:not([hidden])');};
 const denied=()=>storedChoice()==='deny';
 const report=placementMetrics(slot,()=>policy?.allowed&&allowsAdPage(slot)&&!denied()&&navigator.globalPrivacyControl!==true);
 // Reserve only eligible, between-section slots. If a request finishes empty in view,
 // wait until this divider scrolls away before moving the next section upward.
 const divider=slot.closest('[data-ad-placement="early-break"],[data-ad-placement="content-break"]');
 function release(){
  if(divider)delete divider.dataset.adReserved;
 }
 function unavailable(){
  failed=true;
  slot.hidden=true;
  if(!divider?.hasAttribute('data-ad-reserved'))return;
  const collapse=new IntersectionObserver(entries=>{
   if(entries.at(-1)?.isIntersecting)return;
   collapse.disconnect();
   release();
  });
  collapse.observe(divider);
 }
 function sync(){
  if(!policy?.allowed||!allowsAdPage(slot)||navigator.globalPrivacyControl===true){release();slot.hidden=true;if(zone){zone.dataset.adUnavailable='true';zone.hidden=true;}return;}
  if(denied()){release();slot.hidden=true;return;}
  if(failed)return;
  if(divider)divider.dataset.adReserved='1';
  slot.hidden=false;if(!active()||!visible||document.visibilityState!=='visible'||submitted)return;
  report('eligible');
  if(!loading){loading=true;loadSDK(slot.dataset.publisher).then(()=>{ready=true;sync();}).catch(()=>{report('error');unavailable();});}
  if(!ready)return;submitted=true;
  // Create a unit only at submission time; an earlier offscreen unit cannot consume this push.
  const label=document.createElement('p');label.className='content-ad-label';label.textContent=c.label;
  const ad=document.createElement('ins');ad.className='adsbygoogle';ad.style.display='block';ad.dataset.adClient=slot.dataset.publisher;ad.dataset.adSlot=slot.dataset.slot;ad.dataset.restrictDataProcessing='1';slot.replaceChildren(label,ad);
  const status=new MutationObserver(()=>{
   const state=ad.dataset.adStatus;
   if(state!=='filled'&&state!=='unfilled')return;
   status.disconnect();
   report(state);
   if(state==='unfilled')unavailable();
   else measureView(ad,report);
  });
  status.observe(ad,{attributes:true,attributeFilter:['data-ad-status']});
  try{
   window.adsbygoogle.requestNonPersonalizedAds=1;
   window.adsbygoogle.push({});
   report('requested');
  }catch{status.disconnect();report('error');unavailable();}
 }
 // Request the between-sections unit shortly before it enters the viewport.
 const rootMargin=slot.hasAttribute('data-ad-prefetch')?'0px 0px 560px 0px':'0px';
 const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync();},{rootMargin,threshold:.1});
 observer.observe(slot);
 document.addEventListener('visibilitychange',sync);document.addEventListener('advertising:context',sync);sync();
}
