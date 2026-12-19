// The build prepends safeAnalyticsUrl. Keep page URLs and referrers free of queries.
(() => {
  if (!['1in8billion.live','www.1in8billion.live'].includes(location.hostname) ||
      navigator.globalPrivacyControl === true || window.gtag) return;
  const id = 'G-NKD2PNDL3P';
  const labels = new URL(window.safeAnalyticsUrl(location.href)).searchParams;
  const options = {page_location:location.origin+location.pathname, page_referrer:'', send_page_view:true};
  try { if (document.referrer) options.page_referrer = new URL(document.referrer).origin; } catch {}
  for (const key of ['source','medium','campaign','content','id']) {
    const value = labels.get('utm_' + key);
    if (value && /^[a-z][a-z0-9_-]{0,39}$/i.test(value)) options['campaign_' + (key === 'campaign' ? 'name' : key)] = value;
  }
  window.dataLayer ||= [];
  window.gtag = function(){ window.dataLayer.push(arguments); };
  window.gtag('js',new Date());
  window.gtag('config',id,options);
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(script);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('[data-be-born],.daily-home-link');
    if (!link || link.dataset.trackedStart) return;
    link.dataset.trackedStart = '1';
    try { window.gtag('event','start_click',{source:'home', daily:link.classList.contains('daily-home-link')}); } catch {}
    setTimeout(() => delete link.dataset.trackedStart, 1500);
  }, true);
})();
