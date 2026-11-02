const targets=[...document.querySelectorAll('[data-content-ad]')];
async function start(){
 try{
  if(document.querySelector('[data-ad-view]'))(await import('./play-ads-layout.js')).preparePlayAds();
  const [module,response]=await Promise.all([import('./content-ads.js'),fetch('/api/ads/config',{cache:'no-store',signal:AbortSignal.timeout(5000)})]);
  const policy=response.ok?await response.json():null;
  if(!policy?.allowed){for(const target of targets){target.hidden=true;const zone=target.closest('[data-ad-view]');if(zone){zone.dataset.adUnavailable='true';zone.hidden=true;}}return;}
  // The shared SDK activates dashboard-managed Auto ads without waiting for scrolling.
  void module.startAutomaticAdvertising(targets[0].dataset.publisher,policy);
  const css=document.createElement('link');css.rel='stylesheet';css.href='/content-ads.css';
  css.onload=()=>{for(const target of targets)module.installAdvertising(target,policy);};
  css.onerror=()=>{for(const target of targets)target.hidden=true;};document.head.append(css);
 }catch{for(const target of targets)target.hidden=true;}
}
if(targets.length&&!location.search&&!location.hash&&navigator.globalPrivacyControl!==true)start();else for(const target of targets)target.hidden=true;
