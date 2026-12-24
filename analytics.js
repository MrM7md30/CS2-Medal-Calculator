'use strict';

// Google Analytics on lvlcs2.com only, and only after the visitor picks "Allow" in the cookie banner.
// Until then no request goes to Google, not even a consent ping. app.js keeps the choice under lvl.panorama.consent
// ("all" or "min") and calls LVL_ANALYTICS whenever it changes.
(() => {
  const id = document.querySelector('meta[name="google-analytics-id"]')?.content;
  const live = location.origin === 'https://lvlcs2.com' && /^G-[A-Z0-9]{6,20}$/.test(id || '');
  const key = 'lvl.panorama.consent';
  const disable = 'ga-disable-' + id;
  let started = false;

  // Campaign attribution is kept without forwarding other parameters, the plan in a shared link, or the hash.
  const query = new URLSearchParams(location.search);
  const landing = new URL(/^\/([a-z]{2}\/)?calculator\//.test(location.pathname) ? '/calculator/' : '/', 'https://lvlcs2.com/');
  const source = query.get('utm_source');
  if (['steam', 'discord', 'x', 'twitter', 'youtube'].includes(source)) {
    landing.searchParams.set('utm_source', source);
    if (query.get('utm_medium') === 'social') landing.searchParams.set('utm_medium', 'social');
    const campaign = query.get('utm_campaign');
    if (/^[a-z0-9_]{1,32}$/.test(campaign || '')) landing.searchParams.set('utm_campaign', campaign);
  }
  let referrer = '';
  try {
    const url = new URL(document.referrer);
    if (/^https?:$/.test(url.protocol)) referrer = url.origin + '/';
  } catch { /* A direct visit. */ }

  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    window[disable] = false;
    if (started) return gtag('consent', 'update', { analytics_storage: 'granted' });
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_flags: 'SameSite=Lax;Secure',
      page_location: landing.href, page_referrer: referrer
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  function stop() {
    window[disable] = true;
    if (started) gtag('consent', 'update', { analytics_storage: 'denied' });
    try {
      for (const name of ['_ga', '_ga_' + id.slice(2)]) document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    } catch { /* Cookies may be blocked. */ }
  }

  function apply(choice) {
    if (!live) return;
    if (choice === 'all') start();
    else if (started || choice === 'min') stop();
  }

  globalThis.LVL_ANALYTICS = apply;
  const saved = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  // A choice made in another tab applies here too.
  window.addEventListener('storage', event => {
    if (event.storageArea && event.storageArea !== localStorage) return;
    if (event.key === key || event.key === null) apply(saved());
  });
  apply(saved());
})();
