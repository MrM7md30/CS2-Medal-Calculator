/* The Premier medal under the comparison of the modes: its shape in 3D in the colour of the rating, with a bar for every 25 wins, and when the
   season ends. A bar completed while the visitor looks on is drawn with a quiet ring, which the button beside the medal turns off. The figures come from the visitor's own account as far as it shows them, and can be corrected by hand. The picture is there at once;
   the 3D shape is fetched when the panel is on screen and the page has nothing else to do. */
globalThis.LvlPremier = {
  create(from) {
    'use strict';
    const { $, ui, told, linked, sound } = from;
    const E = globalThis.MedalPremier, S = E.SEASON, folder = 'premier/season-' + S.number, { esc, digits, paint } = ui;
    const box = $('coin'), host = $('coinGL'), img = $('coinImg'), voice = $('coinSound'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    let stage = null, shown = '', had = null, key = '', near = false, seen = false, chime = null, loud = false;

    function draw(s) {
      const tier = s.tier ?? 0, full = [tier, s.bars, s.part].join('|'); if (!stage || full === shown) return;
      // The same colour stays as it stands and only its lines grow. Another colour turns the medal round.
      const same = shown.startsWith(tier + '|'); shown = full;
      loud = had !== null && s.bars > had && seen && sound() && navigator.userActivation?.isActive !== false; had = s.bars; if (loud) chime.wake();
      stage.show({ same, color: E.COLORS[tier], gold: tier === E.COLORS.length - 1, bars: s.bars, part: s.part }).then(() => box.classList.add('live'), e => { console.info('The Premier medal stays a picture:', e.message); stage = false; host.replaceChildren(); });
    }
    async function build() {
      if (stage !== null) return; stage = false;
      try {
        await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/medals/coin.js' + new URL(document.querySelector('script[src*="app.js"]').src).search; s.onload = ok; s.onerror = () => no(new Error('its script did not arrive')); document.head.append(s); });
        chime = globalThis.LvlCoin.chime();
        stage = globalThis.LvlStage.create(host, { own: globalThis.LvlCoin.painter(kind => '/assets/' + folder + '.' + kind, { still: calm.matches, seen: () => seen, line: () => { if (loud) chime.line(); }, struck: i => { if (loud) chime.struck(i); } }), still: calm.matches, sharp: true, lost: () => { stage?.run?.(false); stage = false; box.classList.remove('live'); host.replaceChildren(); } });
        stage.run(near); draw(state());
      } catch (e) { stage = false; console.info('The Premier medal stays a picture:', e.message); }
    }
    const state = () => E.standing(told(), ui.iso(ui.today()));
    function render() {
      const T = ui.T(), s = state(), color = T.prColors[s.tier ?? 0], picture = folder + '-' + (s.bars ? (s.tier ?? 0) + 1 + '' + s.bars : 0) + '.webp', name = ui.t('prTitle', { n: S.number });
      box.style.setProperty('--coin', E.COLORS[s.tier ?? 0]);
      $('coinTitle').textContent = name;
      if (key !== picture) { key = picture; const src = ui.asset('assets/' + picture); img.src = src[0] === '/' ? src + '?r=2' : src; }      // r: raise it when the pictures change, browsers keep them for hours
      img.alt = ui.t('prAlt', { n: S.number, b: s.bars }) + (s.tier === null ? '' : ' ' + color);
      host.setAttribute('aria-label', img.alt);
      if (voice.getAttribute('aria-pressed') !== '' + sound()) { voice.setAttribute('aria-pressed', sound()); voice.querySelector('use').setAttribute('href', sound() ? '#i-sound' : '#i-mute'); }
      const row = (dt, dd) => '<div><dt>' + esc(dt) + '</dt><dd>' + dd + '</dd></div>';
      const until = new Intl.RelativeTimeFormat(T.locale, { numeric: 'auto' }).format(s.days, 'day');
      paint($('coinSay'), (s.over ? '<p class="coin-big">' + esc(ui.t('prOver', { n: S.number })) + '</p>'
        : '<p class="coin-big">' + digits(esc(s.left ? ui.count('prWins', s.left) : T.prAll)) + '</p>' + (s.left ? '<p class="coin-to">' + digits(esc(s.bars ? ui.t('prBar', { b: s.bars + 1 }) : T.prFirst)) + '</p>' : '')) +
        '<dl>' + row(T.prEnds, '<span>' + digits(esc(ui.date(Date.parse(S.end) / 864e5))) + '</span>' + (s.over ? '' : '<small>' + digits(esc(until)) + '</small>')) +
        row(T.prColor, s.tier === null ? '<small>' + esc(T.prNoRating) + '</small>' : '<b class="coin-ink">' + esc(color) + '</b>' + (s.more ? '<small>' + digits(esc(ui.t('prMore', { x: ui.n(s.more), c: T.prColors[s.tier + 1] }))) + '</small>' : '')) + '</dl>');
      ui.put($('prRating'), s.rating ?? ''); ui.put($('prWins'), told() ? s.wins : '');
      paint($('coinNote'), (s.over ? '' : esc(T.prActive) + ' ') + (linked() ? esc(T.prAuto) : '<button type="button" data-tab="stats">' + esc(T.prLink) + '</button>') + ' <a href="' + S.news + '" target="_blank" rel="noopener noreferrer">' + esc(T.prNews) + '</a>');
      draw(s);
    }
    voice.addEventListener('click', () => { sound(!sound()); render(); if (!sound()) loud = false; else if (chime) { chime.wake().then(() => chime.struck(0)); } });
    ui.ready.then(() => new IntersectionObserver(list => {
      const e = list.at(-1); near = e.isIntersecting; seen = e.intersectionRatio >= .5; if (stage) return stage.run(near);
      if (near && stage === null) (globalThis.requestIdleCallback || (f => setTimeout(f, 300)))(build, { timeout: 2500 });
    }, { threshold: [0, .5] }).observe(host));
    box.addEventListener('pointermove', e => { if (!stage || e.pointerType === 'touch') return; const r = host.getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v)); stage.light(k((e.clientX - r.left - r.width / 2) / r.width), k(-(e.clientY - r.top - r.height / 2) / r.height)); });
    box.addEventListener('pointerleave', () => { if (stage) stage.light(0, 0); });
    return { render };
  }
};
