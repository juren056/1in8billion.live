const targets=[...document.querySelectorAll('[data-content-ad]')];
async function start(targets){
 try{
  if(document.querySelector('[data-ad-view]'))(await import('./play-ads-layout.js')).preparePlayAds();
  const module=await import('./content-ads.js');
  for(const target of targets)if(!module.allowsAdPage(target))target.hidden=true;
  targets=targets.filter(target=>module.allowsAdPage(target));
  if(!targets.length)return;
  const response=await fetch('/api/ads/config',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  const policy=response.ok?await response.json():null;
  if(!policy?.allowed){for(const target of targets){target.hidden=true;const zone=target.closest('[data-ad-view]');if(zone){zone.dataset.adUnavailable='true';zone.hidden=true;}}return;}
  const css=document.createElement('link');css.rel='stylesheet';css.href='/content-ads.css';
  css.onload=()=>{for(const target of targets)target.isConnected&&module.installAdvertising(target,policy);};
  css.onerror=()=>{for(const target of targets)target.hidden=true;};document.head.append(css);
 }catch{for(const target of targets)target.hidden=true;}
}
if(targets.length&&navigator.globalPrivacyControl!==true)start(targets);else for(const target of targets)target.hidden=true;

// Same-document game/passport transitions retain the existing advertising policy.
document.addEventListener('page-content-ready',()=>{const current=[...document.querySelectorAll('[data-content-ad]')];if(current.length&&navigator.globalPrivacyControl!==true)start(current);else for(const target of current)target.hidden=true;});
