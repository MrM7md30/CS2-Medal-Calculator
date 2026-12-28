/* The Premier medal under the comparison of the modes: its shape in 3D in the colour of the rating, with a bar for every 25 wins, and when the
   season ends. The figures come from the visitor's own account as far as it shows them, and can be corrected by hand. The picture is there at once;
   the 3D shape is fetched when the panel is on screen and the page has nothing else to do. */
globalThis.LvlPremier = {
  create(from) {
    'use strict';
    const { $, ui, told, linked } = from;
    const E = globalThis.MedalPremier, S = E.SEASON, folder = 'premier/season-' + S.number, { esc, digits, paint } = ui;
    const box = $('coin'), host = $('coinGL'), img = $('coinImg'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    let stage = null, shown = '', key = '', near = false;

    function draw(s) {
      const tier = s.tier ?? 0, now = [tier, s.bars].join('|'), full = now + '|' + s.part; if (!stage || full === shown) return;
      const same = shown.startsWith(now + '|'); shown = full;
      stage.show({ same, color: E.COLORS[tier], gold: tier === E.COLORS.length - 1, bars: s.bars, part: s.part }).then(() => box.classList.add('live'), e => { console.info('The Premier medal stays a picture:', e.message); stage = false; host.replaceChildren(); });
    }
    async function build() {
      if (stage !== null) return; stage = false;
      try {
        await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/medals/coin.js' + new URL(document.querySelector('script[src*="app.js"]').src).search; s.onload = ok; s.onerror = () => no(new Error('its script did not arrive')); document.head.append(s); });
        stage = globalThis.LvlStage.create(host, { own: globalThis.LvlCoin.painter(kind => '/assets/' + folder + '.' + kind), still: calm.matches, sharp: true, lost: () => { stage?.run?.(false); stage = false; box.classList.remove('live'); host.replaceChildren(); } });
        stage.run(near); draw(state());
      } catch (e) { stage = false; console.info('The Premier medal stays a picture:', e.message); }
    }
    const state = () => E.standing(told(), ui.iso(ui.today()));
    function render() {
      const T = ui.T(), s = state(), color = T.prColors[s.tier ?? 0], picture = folder + '-' + (s.bars ? (s.tier ?? 0) + 1 + '' + s.bars : 0) + '.webp', name = ui.t('prTitle', { n: S.number });
      box.style.setProperty('--coin', E.COLORS[s.tier ?? 0]);
      $('coinTitle').textContent = name;
      if (key !== picture) { key = picture; img.src = ui.asset('assets/' + picture); }
      img.alt = ui.t('prAlt', { n: S.number, b: s.bars }) + (s.tier === null ? '' : ' ' + color);
      host.setAttribute('aria-label', img.alt);
      const row = (dt, dd) => '<div><dt>' + esc(dt) + '</dt><dd>' + dd + '</dd></div>';
      const until = new Intl.RelativeTimeFormat(T.locale, { numeric: 'auto' }).format(s.days, 'day');
      paint($('coinSay'), (s.over ? '<p class="coin-big">' + esc(ui.t('prOver', { n: S.number })) + '</p>'
        : '<p class="coin-big">' + digits(esc(s.left ? ui.count('prWins', s.left) : T.prAll)) + '</p>' + (s.left ? '<p class="coin-to">' + digits(esc(s.bars ? ui.t('prBar', { b: s.bars + 1 }) : T.prFirst)) + '</p>' : '')) +
        '<dl>' + row(T.prEnds, '<span>' + digits(esc(ui.date(Date.parse(S.end) / 864e5))) + '</span>' + (s.over ? '' : '<small>' + digits(esc(until)) + '</small>')) +
        row(T.prColor, s.tier === null ? '<small>' + esc(T.prNoRating) + '</small>' : '<b class="coin-ink">' + esc(color) + '</b>' + (s.more ? '<small>' + digits(esc(ui.t('prMore', { x: ui.n(s.more), c: T.prColors[s.tier + 1] }))) + '</small>' : '')) + '</dl>');
      ui.put($('prRating'), s.rating ?? ''); ui.put($('prWins'), told() ? s.wins : '');
      paint($('coinNote'), esc(T.prActive) + ' ' + (linked() ? esc(T.prAuto) : '<button type="button" data-tab="stats">' + esc(T.prLink) + '</button>') + ' <a href="' + S.news + '" target="_blank" rel="noopener noreferrer">' + esc(T.prNews) + '</a>');
      draw(s);
    }
    ui.ready.then(() => new IntersectionObserver(([e]) => {
      near = e.isIntersecting; if (stage) return stage.run(near);
      if (near && stage === null) (globalThis.requestIdleCallback || (f => setTimeout(f, 300)))(build, { timeout: 2500 });
    }).observe(host));
    box.addEventListener('pointermove', e => { if (!stage || e.pointerType === 'touch') return; const r = host.getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v)); stage.light(k((e.clientX - r.left - r.width / 2) / r.width), k(-(e.clientY - r.top - r.height / 2) / r.height)); });
    box.addEventListener('pointerleave', () => { if (stage) stage.light(0, 0); });
    return { render };
  }
};
