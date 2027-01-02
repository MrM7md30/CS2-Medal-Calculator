/* LVL CS2 · XP by game mode. The upper half says what stands on the page and works in Node too: tools/build-pages.cjs writes it into the page of every
   language, so a search engine reads the whole table. In the browser only the figures move, and the texts are written again when the language changes.
   Every figure comes from the calculator's engine and its usual match. */
(() => {
  'use strict';
  const node = typeof module === 'object' && module.exports, C = node ? require('../engine/calculator.js') : globalThis.MedalCalc, { ROUNDS, MODES, matchOf } = node ? require('../engine/typical.js') : globalThis.MedalTypical;
  const CHECKED = '2026-12-20', SOURCE = ['CS2 Central', 'https://cs2central.gg/blog/cs2-xp-system-guide/'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Premier and Competitive have the same rules, the same XP and the same length, so they share a row.
  const ROWS = MODES.filter(m => m.key !== 'competitive').map(m => { const match = matchOf(m.key), xp = C.averageXP(match); return { key: m.key, name: m.name, factor: m.factor, cap: m.cap, xp, minutes: match.minutes, speed: xp / match.minutes }; }).sort((a, b) => b.speed - a.speed);
  const TOP = ROWS[0].speed * C.RATES[0], usual = matchOf('competitive');
  // Matches from level to level in a new week, and what a 10–13 loss gives before the multiplier.
  const level = (() => { let had = 0, n = 0; while (had < C.LEVEL) { had += C.nextXP(usual, had); n++; } return n; })(), lost = C.baseXP({ ...usual, value: 10 });

  function figures(T) {
    const whole = new Intl.NumberFormat(T.locale, { useGrouping: 'always', maximumFractionDigits: 0 }), one = new Intl.NumberFormat(T.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), free = new Intl.NumberFormat(T.locale, { maximumFractionDigits: 3 });
    const minutes = new Intl.NumberFormat(T.locale, { style: 'unit', unit: 'minute', unitDisplay: 'long' });
    return { n: v => whole.format(v), speed: v => one.format(v), times: v => free.format(v) + '×', minutes: v => minutes.format(v) };
  }
  // A text with its figures: *so* is set in bold, and what stands in braces is filled in.
  const fill = (text, vars = {}) => esc(text).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\{(\w+)\}/g, (_, k) => vars[k]);
  const num = v => '<span class="num">' + v + '</span>';
  const modeName = (T, key) => T.modes[key] || MODES.find(m => m.key === key).name;

  function main(T, way = '/') {
    const F = figures(T), day = new Intl.DateTimeFormat(T.locale, { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(CHECKED + 'T00:00:00Z'));
    const ends = C.STAGES.map(end => fill(T.upTo, { n: num(F.n(end)) })).concat(esc(T.after));
    const head = '<tr>' + [T.colMode, T.colPays, T.colLength, T.colMatch, T.colSpeed].map(c => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr>';
    const row = (m, i) => '<tr data-key="' + m.key + '"' + (i ? '' : ' class="top-pay"') + '><th scope="row" class="c-name"><span><svg aria-hidden="true"><use href="#m-' + m.key + '"/></svg><b>' + esc(m.key === 'premier' ? modeName(T, 'premier') + ' · ' + modeName(T, 'competitive') : modeName(T, m.key)) + '</b>' + (i ? '' : '<b class="tag">' + esc(T.best) + '</b>') + '</span></th>'
      + '<td class="c-rule">' + fill(T.rules[m.key], { x: F.n(m.factor < 1 ? 1 / m.factor : m.factor), c: F.n(m.cap || 0) }) + '</td><td class="c-min">' + F.minutes(m.minutes) + '</td>'
      + '<td class="c-one"><b>+' + F.n(m.xp * C.RATES[0]) + '</b></td><td class="c-speed"><span><i style="--part:' + (m.speed * C.RATES[0] / TOP).toFixed(3) + '"></i><b data-unit="' + esc(T.perMinute) + '">' + F.speed(m.speed * C.RATES[0]) + '</b></span></td></tr>';
    const asks = [[T.q1, T.a1, { n: F.n(lost) }], [T.q2, T.a2, { n: F.n(C.LEVEL), m: level, r: ROUNDS }], [T.q3, T.a3, { r: F.times(C.RATES[0]) }], [T.q4, T.a4]];
    return `
  <section class="intro-pay">
    <h1>${esc(T.h1)}</h1>
    <p>${fill(T.lead, { x: F.n(ROWS[0].factor), d: F.n(1 / MODES.find(m => m.key === 'deathmatch').factor), c: F.n(MODES.find(m => m.key === 'deathmatch').cap) })}</p>
  </section>
  <section class="rate">
    <div class="rate-ask"><h2 id="rateAsk">${esc(T.rateAsk)}</h2><p>${esc(T.rateHint)}</p></div>
    <div class="four" id="four" role="radiogroup" aria-labelledby="rateAsk">
${C.RATES.map((r, i) => '      <button type="button" role="radio" aria-checked="' + !i + '" tabindex="' + (i ? -1 : 0) + '"' + (i === 3 ? ' class="over-cap"' : '') + '><b>' + F.times(r) + '</b><i></i><small>' + ends[i] + '</small></button>').join('\n')}
      <p class="own-week" id="here" hidden><span></span></p>
    </div>
  </section>
  <section class="pays">
    <table>
      <thead>${head}</thead>
      <tbody id="modes">
${ROWS.map((m, i) => '        ' + row(m, i)).join('\n')}
      </tbody>
    </table>
    <p class="method">${fill(T.method, { r: ROUNDS, d: day, source: '<a href="' + SOURCE[1] + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + SOURCE[0] + '</a>' }).replace(/\.\.$/, '.')}</p>
  </section>
  <section class="asks">
${asks.map(([q, a, vars]) => '    <div><h3>' + esc(q) + '</h3><p>' + fill(a, vars) + '</p></div>').join('\n')}
  </section>
  <section class="toown">
    <div>
      <div><h2>${esc(T.ownTitle)}</h2><p>${esc(T.ownText)}</p><a class="btn gold" href="${way}calculator/#calculator"><span>${esc(T.ownGo)}</span></a></div>
      <picture><source type="image/avif" srcset="/assets/medal-2027-3.avif"><img src="/assets/medal-2027-3.webp" alt="" width="512" height="384" loading="lazy"></picture>
    </div>
  </section>
`;
  }
  if (node) { module.exports = { main, ROWS, level, lost }; return; }

  /* ---------- the page in the browser ---------- */
  const $ = id => document.getElementById(id), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const I18N = globalThis.LVL_I18N, LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'];
  const read = k => { try { return JSON.parse(localStorage.getItem('lvl.panorama.' + k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem('lvl.panorama.' + k, JSON.stringify(v)); } catch { /* storage blocked: it lasts for this visit */ } };
  let T, F, lang = globalThis.LVL_LANG, written = document.querySelector('main').dataset.lang, stage = 0, shown = C.RATES[0], run = 0;

  // The stage of the week: the same match at another multiplier. The figures run to it, the bars follow by themselves.
  function put(rate) {
    shown = rate;
    for (const [i, tr] of [...$('modes').rows].entries()) { tr.querySelector('.c-one b').textContent = '+' + F.n(ROWS[i].xp * rate); tr.querySelector('.c-speed b').textContent = F.speed(ROWS[i].speed * rate); }
  }
  function choose(i, still) {
    const from = shown, to = C.RATES[i]; stage = i; cancelAnimationFrame(run);
    document.body.classList.toggle('spent', i === 3);
    for (const [j, b] of [...$('four').querySelectorAll('button')].entries()) { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }
    for (const [j, tr] of [...$('modes').rows].entries()) tr.querySelector('.c-speed i').style.setProperty('--part', (ROWS[j].speed * to / TOP).toFixed(3));
    if (still || calm.matches || document.hidden || from === to) return put(to);
    const start = performance.now();
    (function step(t) { const k = Math.min(1, Math.max(0, t - start) / 420); put(k < 1 ? from + (to - from) * (1 - (1 - k) ** 4) : to); if (k < 1) run = requestAnimationFrame(step); })(start);
  }
  // Where the visitor's own week stands. The calculator keeps it as `weekly` (app.js); one of a week that is over says nothing.
  function mine() {
    const own = read('weekly'), xp = own?.w === C.matchWeek().id && Number.isInteger(own.xp) && own.xp >= 0 && own.xp < 1e6 ? own.xp : null, here = $('here');
    here.hidden = xp === null; if (xp === null) return null;
    // It stands in the cell of its stage. Its words go to the side with room for them, and where neither has it only the figure is left.
    const at = C.weeklyProgress(xp).stage, from = [0, ...C.STAGES][at], to = C.STAGES[at] ?? C.WEEK_CAP + 4000, share = Math.min(1, (xp - from) / (to - from)), words = here.firstChild;
    words.innerHTML = fill(T.here, { n: num(F.n(xp)) }); here.style.gridColumn = at + 1 + ' / ' + (at + 2); here.style.left = share * 100 + '%';
    const room = $('four').getBoundingClientRect(), cell = $('four').querySelectorAll('button')[at].getBoundingClientRect(), x = cell.left + cell.width * share, need = words.getBoundingClientRect().width + 11, right = x + need <= room.right, left = x - need >= room.left;
    here.classList.toggle('turn', !right && (left || at > 1)); if (!right && !left) words.innerHTML = num(F.n(xp)) + ' XP';
    return at;
  }

  /* ---------- language, theme and cookies, as on the first page ---------- */
  const code = () => lang === 'pt' ? 'pt-BR' : lang;
  function applyLanguage() {
    T = { ...I18N[lang], ...globalThis.LVL_XP[lang] }; F = figures(T);
    root.lang = code(); root.dir = 'ltr'; document.title = T.title;
    if (written !== lang) { document.querySelector('main').innerHTML = main(T, LVL_PAGE(lang)); written = lang; }
    for (const el of $$('[data-t]')) el.textContent = T[el.dataset.t];
    for (const el of $$('[data-l]')) el.setAttribute('aria-label', T[el.dataset.l]);
    for (const a of $$('[data-home]')) a.href = LVL_PAGE(lang);
    for (const a of $$('[data-calc]')) a.href = LVL_PAGE(lang, 'calculator/') + '#' + a.dataset.calc;
    for (const a of $$('[data-legal]')) a.href = LVL_PAGE(lang, a.dataset.legal);
    $('langNow').textContent = T.code;
    $('langList').innerHTML = LANGS.map(k => '<li role="option" id="lang-' + k + '" data-lang="' + k + '" aria-selected="' + (k === lang) + '"><b dir="ltr">' + I18N[k].code + '</b><span lang="' + k + '" dir="' + I18N[k].dir + '">' + I18N[k].name + '</span></li>').join('');
    nameTheme(); choose(stage, true); mine();
  }
  let at = 0;
  function mark() { [...$('langList').children].forEach((li, i) => li.classList.toggle('at', i === at)); $('langList').setAttribute('aria-activedescendant', 'lang-' + LANGS[at]); }
  function openLang(on) {
    const list = $('langList'); if (list.hidden === !on) return;
    list.hidden = !on; $('langBtn').setAttribute('aria-expanded', on);
    if (on) { at = LANGS.indexOf(lang); mark(); list.focus(); }
  }
  function pickLang(k) {
    lang = k; openLang(false);
    query.delete('lang'); history.replaceState(null, '', LVL_PAGE(k, 'xp/') + (query.toString() ? '?' + query : '') + location.hash);
    const saved = read('state');                     // the calculator keeps the language with its plans, and before there are any the key of the first site does
    if (saved?.prefs) write('state', { ...saved, prefs: { ...saved.prefs, lang: k } });
    else try { localStorage.setItem('medal.2026.lang', k); } catch { /* storage blocked: the links carry it */ }
    applyLanguage(); $('langBtn').focus({ preventScroll: true });
  }
  $('langBtn').onclick = () => openLang($('langList').hidden);
  $('langList').onclick = e => { const li = e.target.closest('li'); if (li) pickLang(li.dataset.lang); };
  $('langList').onkeydown = e => {
    const by = { ArrowDown: 2, ArrowUp: -2, ArrowRight: 1, ArrowLeft: -1, Home: -at, End: LANGS.length - 1 - at }[e.key];
    if (by !== undefined) { e.preventDefault(); at = (at + by + LANGS.length) % LANGS.length; mark(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickLang(LANGS[at]); }
    if (e.key === 'Escape') { openLang(false); $('langBtn').focus(); }
    if (e.key === 'Tab') openLang(false);
  };
  addEventListener('pointerdown', e => { if (!e.target.closest('#lang')) openLang(false); });

  const isLight = () => root.dataset.theme === 'light';
  function nameTheme() { const name = isLight() ? T.toDark : T.toLight; $('theme').setAttribute('aria-label', name); $('theme').title = name; }
  function setTheme(light) { root.dataset.theme = light ? 'light' : 'dark'; document.querySelector('meta[name="theme-color"]').content = light ? '#F9F6EF' : '#0B0E14'; nameTheme(); }
  let shifting = false;
  $('theme').onclick = e => {
    if (shifting) return;
    const light = !isLight(), r = $('theme').getBoundingClientRect(); write('theme', light ? 'light' : 'dark');
    if (calm.matches || !document.startViewTransition) return setTheme(light);
    const x = e.detail ? e.clientX : r.left + r.width / 2, y = e.detail ? e.clientY : r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    shifting = true; root.classList.add('shifting');
    const move = document.startViewTransition(() => setTheme(light));
    move.ready.then(() => root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 650, easing: 'cubic-bezier(.5, 0, .15, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    move.finished.catch(() => {}).then(() => { shifting = false; root.classList.remove('shifting'); });
  };
  // The question about cookies waits until the page has been scrolled. Until it is answered, nothing is measured.
  let answered = !!read('consent'), soon = 0;
  const ask = on => { $('cookie').hidden = !on; root.style.setProperty('--card', on ? $('cookie').offsetHeight + 18 + 'px' : '0px'); };
  addEventListener('scroll', () => { if (!answered && !soon && scrollY > innerHeight * .4) soon = setTimeout(() => { if (!answered) ask(true); }, 1200); }, { passive: true });
  for (const b of $$('[data-consent]')) b.onclick = () => {
    write('consent', b.dataset.consent); globalThis.LVL_ANALYTICS?.(b.dataset.consent); answered = true; root.style.setProperty('--card', '0px');
    $('cookie').classList.add('bye'); setTimeout(() => { $('cookie').hidden = true; $('cookie').classList.remove('bye'); }, 300);
  };
  $('cookieAgain').onclick = () => { ask(true); $('cookie').querySelector('button').focus(); };

  /* ---------- start ---------- */
  const stageOf = b => [...$('four').querySelectorAll('button')].indexOf(b);
  document.querySelector('main').addEventListener('click', e => { const b = e.target.closest('#four button'); if (b) choose(stageOf(b)); });
  document.querySelector('main').addEventListener('keydown', e => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -3, End: 3 }[e.key], b = e.target.closest('#four button'); if (!by || !b) return;
    e.preventDefault(); const i = Math.min(3, Math.max(0, stageOf(b) + by)); choose(i); $('four').querySelectorAll('button')[i].focus();
  });
  applyLanguage(); choose(mine() ?? 0, true);
  let sized = 0; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(mine, 60); });                // once the new widths stand
  document.fonts.addEventListener('loadingdone', () => mine());
  const fonts = Promise.all([lang === 'ru' ? '40px LVL' : '400 14px Kufi', '40px LVL'].map(f => document.fonts.load(f, lang === 'ar' ? 'Aa0ب' : 'Aa0')));
  Promise.race([fonts, new Promise(r => setTimeout(r, 500))]).catch(() => {}).then(() => { root.classList.remove('wait'); mine(); });
  // Back from the calculator, where the week has gone on or the language or theme may have changed.
  addEventListener('pageshow', e => { if (!e.persisted) return; if ((read('theme') || 'dark') !== root.dataset.theme || (read('state')?.prefs?.lang || lang) !== lang) location.reload(); else mine(); });
  addEventListener('focus', mine);
})();
