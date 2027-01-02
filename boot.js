// The first thing all pages run, before anything is drawn: the right address, language, fonts and theme, and a page that shows once, filled in.
(() => {
  const root = document.documentElement, query = new URLSearchParams(location.search);
  const kept = key => { try { return localStorage.getItem(key); } catch { return null; } };                       // storage may be blocked
  const keptJSON = key => { try { return JSON.parse(kept(key)); } catch { return null; } };

  // A link put together with a slash too many, or with the name of the file, opens this same page. The address is set right before anything reads
  // it: a browser takes what follows two slashes for another site, and refuses to write such an address again.
  const tidy = location.pathname.replace(/\/{2,}/g, '/').replace(/\/index\.html$/, '/');
  if (tidy !== location.pathname && location.protocol !== 'file:') history.replaceState(history.state, '', tidy + location.search + location.hash);

  // The short link to a profile, /p/<SteamID64>, is this same page (server/worker.mjs). My Stats opens the profile, and the address becomes the usual
  // one before anything can count the visit, so whose profile it was is not written down. Once it is counted, app.js brings the short link back
  // (`address()`) and leaves a mark with it: a visitor who reloads a profile they opened here themselves is not the guest of a friend's link.
  globalThis.LVL_LINK = /^\/p\/(7656119\d{10})\/?$/.exec(location.pathname)?.[1] || null;
  globalThis.LVL_GUEST = !!globalThis.LVL_LINK && history.state?.profile !== 'own';
  if (globalThis.LVL_LINK) history.replaceState(null, '', '/calculator/' + (query.has('lang') ? '?lang=' + encodeURIComponent(query.get('lang')) : '') + '#stats');

  const LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'], written = LANGS.find(l => l === root.dataset.lang);       // written: the language this page is a page of its own for (/ar/)

  // Until version 3.2 the calculator lived at the address of the home page. Old links to a plan, a season or one of its tabs still open it.
  const moves = root.dataset.page === 'home' && (query.has('want') || query.has('season') || ['#calculator', '#tracker', '#profile'].includes(location.hash));
  if (moves) location.replace((written ? '/' + written : '') + '/calculator/' + location.search + location.hash);

  // The language of the page itself, of the address, of the visitor's plans, of the earlier site, then of the browser. All pages take it from here.
  const asked = [written, query.get('lang'), (keptJSON('lvl.panorama.state')?.prefs || keptJSON('lvl.panorama.prefs'))?.lang, kept('medal.2026.lang'), ...(navigator.languages || [navigator.language])];
  const lang = asked.map(v => String(v || '').toLowerCase().split('-')[0]).find(v => LANGS.includes(v)) || 'en';
  const speak = l => { root.lang = l === 'pt' ? 'pt-BR' : l; root.dir = 'ltr'; };
  globalThis.LVL_LANG = lang; speak(lang);
  // Each language has pages of its own (tools/build-pages.cjs): /ar/ and /ar/calculator/. English is at / and /calculator/.
  globalThis.LVL_PAGE = (l, folder = '') => (l === 'en' ? '/' : '/' + l + '/') + folder;
  // A visitor who reads the English page in another language sees the address of that language. Every address in the pages starts at the root, so nothing is loaded again.
  if (!written && !moves && lang !== 'en' && location.protocol !== 'file:') {
    root.dataset.lang = lang; query.delete('lang');
    history.replaceState(null, '', LVL_PAGE(lang, { home: '', xp: 'xp/' }[root.dataset.page] ?? 'calculator/') + (query.toString() ? '?' + query : '') + location.hash);
  }

  // Nothing is pulled off the page by its picture or link. Marked text and fields keep what the browser does.
  addEventListener('dragstart', e => { if (e.target.nodeType === 1 && !e.target.matches('input, textarea')) e.preventDefault(); });

  // Holds the page back until its script has filled it in. Meanwhile the header stands there with a line that runs (style.css). If one of the
  // site's own files does not arrive or fails, the page opens as it was written (an ad blocker may well stop analytics.js, and nothing
  // waits for that one). The timer is the last way out.
  root.classList.add('wait');
  const open = () => { if (root.classList.contains('wait')) { speak(written || 'en'); root.classList.remove('wait'); } };
  addEventListener('error', e => { const file = e.target?.localName === 'script' ? e.target.src : e.error ? e.filename : ''; if (file && file.startsWith(location.origin) && !file.includes('/analytics.js')) open(); }, true);
  setTimeout(open, 20000);

  // The letters this language needs are asked for now, not when the first text is set. Russian uses the fonts of the device.
  const here = document.currentScript?.src;
  if (here) for (const font of ['LVL-Black.ttf', 'LVL-Medium.ttf', ...(lang === 'ru' ? [] : ['Kufi-latin.woff2']), ...(lang === 'ar' ? ['Kufi-arabic.woff2'] : [])]) {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'font', type: 'font/' + font.split('.')[1], crossOrigin: '', href: new URL('assets/' + font, here).href }));
  }

  // Every page names itself as the canonical one, without the plan in its address. That stands in the file, so search engines need no script for it. The English page read in another language names the page of that language.
  const main = document.querySelector('link[rel=canonical]'), own = [...document.querySelectorAll('link[hreflang]')].find(l => l.hreflang.split('-')[0] === lang);
  if (!written && lang !== 'en' && main && own) main.href = own.href;

  // The profile a visitor calls their own (My Stats): its picture leads there from the header of every page. Every value is checked before use.
  globalThis.LVL_ME = {
    check(me) { return me && /^7656119\d{10}$/.test(me.id) && typeof me.name === 'string' ? { id: me.id, name: [...me.name].slice(0, 32).join(''), avatar: /^\/api\/picture\/avatar\/[0-9a-f]{40}\.jpg$/.test(me.avatar) ? me.avatar : null } : null; },
    get() { return this.check(keptJSON('lvl.panorama.me')); },
    draw() {
      const me = this.get(); root.classList.toggle('has-me', !!me);
      for (const el of document.querySelectorAll('[data-me]')) { const img = el.querySelector('img'), face = me?.avatar || ''; el.title = me ? me.name : ''; el.querySelector('b').textContent = me ? [...me.name.trim() || '?'][0] : ''; img.hidden = !face; if (face && img.getAttribute('src') !== face) { img.onerror = () => { img.hidden = true; }; img.src = face; } }
    }
  };
  addEventListener('DOMContentLoaded', () => LVL_ME.draw());

  // A part of the page that opens or closes moves to its new height, and what comes into view follows it. `set` shows it whole or short.
  // Closing keeps the whole until the height is gone. Pressed again half way, it turns round from where it is.
  const moving = new WeakMap(), tall = el => parseFloat(getComputedStyle(el).height) || 0;
  globalThis.LVL_FOLD = (el, on, set, fresh = []) => {
    const from = tall(el); moving.get(el)?.cancel();
    set(on); const to = tall(el), way = Math.abs(to - from), done = () => { moving.delete(el); el.classList.remove('folding', 'shut'); if (!on) set(false); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || way < 1) return done();
    if (!on) set(true);
    el.classList.add('folding'); el.classList.toggle('shut', !on);
    const run = el.animate({ height: [from + 'px', to + 'px'] }, { duration: Math.min(420, 220 + way * .4), easing: 'cubic-bezier(.3, .9, .3, 1)' });
    moving.set(el, run); run.onfinish = done;
    if (on) fresh.forEach((x, i) => x.animate({ opacity: [0, 1], transform: ['translateY(-8px)', 'none'] }, { duration: 260, delay: 50 + Math.min(i, 12) * 28, easing: 'ease-out', fill: 'backwards' }));
  };
  LVL_FOLD.busy = el => moving.has(el);
  addEventListener('click', e => {
    const box = e.target.closest?.('summary')?.parentElement; if (!box?.matches('[data-fold]')) return;
    e.preventDefault(); LVL_FOLD(box, !box.open || box.classList.contains('shut'), v => { box.open = v; }, [...box.children].slice(1));
  });

  // A theme chosen on the earlier site counts; without a choice the page is dark.
  const light = (keptJSON('lvl.panorama.theme') || kept('medal.2026.theme')) === 'light';
  root.dataset.theme = light ? 'light' : 'dark';
  if (light) { document.querySelector('meta[name="theme-color"]').content = '#F9F6EF'; document.querySelector('meta[name="color-scheme"]').content = 'light'; }
})();
