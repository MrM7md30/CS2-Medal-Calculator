'use strict';

// Google Analytics on lvlcs2.com only, and only after the visitor picks "Allow" in the cookie banner.
// Until then no request goes to Google, not even a consent ping. app.js keeps the choice under lvl.panorama.consent
// ("all" or "min") and calls LVL_ANALYTICS whenever it changes.
(() => {
  const id = document.querySelector('meta[name="google-analytics-id"]')?.content;
  const live = location.origin === 'https://lvlcs2.com' && /^G-[A-Z0-9]{6,20}$/.test(id || '');
  const key = 'lvl.panorama.consent';
  const disable = 'ga-disable-' + id;
  let started = false, over = false;                  // over: the address names a player now (address() in app.js), so nothing more is counted on this page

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
    if (over) return;                                 // allowed while a profile is open: the next page is the first one counted
    window[disable] = false;
    if (started) return gtag('consent', 'update', { analytics_storage: 'granted' });
    started = true;
    window.dataLayer = window.dataLayer || [];
    // Google starts with these, or not at all: what stands only in 'config' is passed over, and it would send the whole address.
    const settings = {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_flags: 'SameSite=Lax;Secure',
      page_location: landing.href, page_referrer: referrer
    };
    gtag('set', settings);
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', id, settings);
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
      // Until 3.26.0 they were set for the whole domain, so both kinds go.
      for (const name of ['_ga', '_ga_' + id.slice(2)]) for (const where of ['', '; Domain=lvlcs2.com']) document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + where;
    } catch { /* Cookies may be blocked. */ }
  }

  function apply(choice) {
    if (!live) return;
    if (choice === 'over') window[disable] = over = true;
    else if (choice === 'all') start();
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
