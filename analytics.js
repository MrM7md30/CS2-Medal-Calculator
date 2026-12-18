'use strict';

// No Google request, including a consent ping, until the visitor opts in.
(() => {
  const id = document.querySelector('meta[name="google-analytics-id"]')?.content;
  if (location.origin !== 'https://lvlcs2.com' || !/^G-[A-Z0-9]{6,20}$/.test(id)) return;

  const key = 'lvlcs2.analytics.' + id;
  const disable = 'ga-disable-' + id;
  const notice = document.getElementById('analyticsNotice');
  const options = document.getElementById('analyticsOptions');
  const allow = document.getElementById('analyticsAllow');
  const decline = document.getElementById('analyticsDecline');
  let started = false;

  // Keep campaign attribution without forwarding arbitrary parameters, paths or hashes.
  const query = new URLSearchParams(location.search);
  const landing = new URL('https://lvlcs2.com/');
  const source = query.get('utm_source');
  if (['steam', 'discord', 'x', 'twitter', 'youtube'].includes(source)) {
    landing.searchParams.set('utm_source', source);
    if (query.get('utm_medium') === 'social') landing.searchParams.set('utm_medium', 'social');
    if (query.get('utm_campaign') === 'launch_2027') landing.searchParams.set('utm_campaign', 'launch_2027');
  }
  let referrer = '';
  try {
    const url = new URL(document.referrer);
    if (/^https?:$/.test(url.protocol)) referrer = url.origin + '/';
  } catch { /* Direct visit. */ }

  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    window[disable] = false;
    if (started) {
      gtag('consent', 'update', {analytics_storage:'granted'});
      return;
    }
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied',
      analytics_storage:'granted'
    });
    gtag('js', new Date());
    gtag('config', id, {
      allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_domain:'none', cookie_flags:'SameSite=Lax;Secure',
      page_location:landing.href, page_referrer:referrer
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  function stop() {
    window[disable] = true;
    if (started) gtag('consent', 'update', {analytics_storage:'denied'});
    try {
      for (const name of ['_ga', '_ga_' + id.slice(2)]) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      }
    } catch { /* Cookies may be blocked. */ }
  }

  function show(open) {
    notice.hidden = !open;
    options.setAttribute('aria-expanded', String(open));
  }

  function apply(choice) {
    show(choice !== 'allow' && choice !== 'decline');
    allow.setAttribute('aria-pressed', String(choice === 'allow'));
    decline.setAttribute('aria-pressed', String(choice === 'decline'));
    if (choice === 'allow') start();
    else if (started || choice === 'decline') stop();
  }

  function choose(choice) {
    try { localStorage.setItem(key, choice); } catch { /* This page only. */ }
    apply(choice);
  }

  options.hidden = false;
  options.onclick = () => { show(true); notice.focus(); };
  allow.onclick = () => choose('allow');
  decline.onclick = () => choose('decline');
  window.addEventListener('storage', event => {
    if (event.storageArea && event.storageArea !== localStorage) return;
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Ask again on the next visit. */ }
  apply(saved);
})();
