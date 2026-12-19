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
  // A topic landing can also come from a bookmark. Never count it as proof of a 301.
  if (location.pathname.endsWith('/about/')) {
    const topics = ['guides','quick-play','speed-controls','auto-mode','replay-links',
      'japan-vs-united-states','south-korea-vs-japan','india-vs-united-states',
      'china-vs-united-states','taiwan-vs-japan','nigeria-vs-united-states'];
    const topic = topics.find(key => location.hash === '#' + key);
    if (topic) {
      const measure = () => {
        const section = document.getElementById(topic);
        if (!section) return;
        try { window.gtag('event','about_topic_open',{topic}); } catch {}
        section.addEventListener('click', event => {
          const link = event.target.closest?.('a[href]');
          if (!link || link.origin !== location.origin) return;
          const home = location.pathname.slice(0, -'about/'.length);
          const destination = link.pathname === home + 'play/' ? 'play'
            : link.pathname === home + 'passport/' ? 'passport'
            : link.pathname === home && link.hash === '#life-pace' ? 'pace' : null;
          if (!destination) return;
          try { window.gtag('event','about_topic_action',{topic,destination}); } catch {}
        });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', measure, {once:true});
      else measure();
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest?.('[data-be-born],.daily-home-link');
    if (!link || link.dataset.trackedStart) return;
    link.dataset.trackedStart = '1';
    try { window.gtag('event','start_click',{source:'home', daily:link.classList.contains('daily-home-link')}); } catch {}
    setTimeout(() => delete link.dataset.trackedStart, 1500);
  }, true);
})();
