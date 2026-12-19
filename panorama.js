// One set of inputs drives the readout, the mode table, the weekly plan and the PNG.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const text = (id, value) => { $(id).textContent = value; };
  const press = (button, on) => button.setAttribute('aria-pressed', String(on));
  const node = (tag, value, cls) => {
    const element = document.createElement(tag);
    if (value != null) element.textContent = value;
    if (cls) element.className = cls;
    return element;
  };
  const C = MedalCalc, F = MedalFormat, season = MedalSeason.active;
  const {year, first, last} = season;
  const labels = strings;
  const key = 'panorama.' + season.key;
  let today = F.localDay(), live = C.matchWeek();
  const duringSeason = () => today >= first && today <= last;
  const profileWeek = () => duringSeason() ? live.id : C.weekOf(today < first ? first : last);
  const inSeason = date => MedalSeason.validDate(date, year);
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const valid = (n, min, max, fallback) => Number.isInteger(n) && n >= min && n <= max ? n : fallback;

  function readPlan() {
    // Read an existing player's preferences once. Keep preview writes separate
    // so the tracker, match log and portable backup remain untouched.
    let s = {};
    try {
      s = JSON.parse(localStorage.getItem(key) || localStorage.getItem(season.key) || '{}') || {};
    } catch { $('unsaved').hidden = false; }
    const current = valid(s.current, 0, 5, 0);
    const level = valid(s.level, 1, 40, 18);
    const end = inSeason(s.end) ? s.end : last;
    const autoDate = s.autoDate !== false && end >= today;
    const start = autoDate || !inSeason(s.start) || s.start > end ? F.seasonDate(today, year) : s.start;
    const mode = C.MODES.find(m => m.key === s.mode && (m.type !== 'hourly' || s.custom === true));
    return {
      current, target: valid(s.target, current + 1, 6, Math.max(4, current + 1)),
      level, xp: level === 40 ? 0 : valid(s.xp, 0, 4999, 2400),
      start, end: end < start ? last : end, autoDate,
      week: profileWeek(), weekXP: s.week === profileWeek() ? C.weekBalance(s.weekXP) : 0,
      missions: s.missions !== false, reward: valid(s.reward, 0, 5000, C.AVERAGE),
      custom: s.custom === true, mode: mode?.key || 'competitive',
      // Start each visit on the medal plan, keeping the saved time budget available.
      kind: 'goal',
      dailyMinutes: valid(s.dailyMinutes ?? s.minutes, 0, 1440, 60),
      bonusOnly: s.bonusOnly === true, period: ['week','day'].includes(s.period) ? s.period : 'total',
      modes: MedalBackup.modeSettings(MedalBackup.restoreModes(s.modes))
    };
  }
  const state = readPlan();
  const modeOrder = ['competitive','premier','wingman','deathmatch','arms','casual','retakes','rush','custom'];
  const modes = MedalBackup.restoreModes(state.modes).sort((a,b) => modeOrder.indexOf(a.key) - modeOrder.indexOf(b.key));
  let lang = preferredLanguage(), t, ui, dateFmt, shortDate;
  let result, plan, shareData;
  const number = n => F.number(n,lang);
  const xpText = n => number(n) + ' XP';
  const modeName = mode => mode.type === 'hourly' ? t.customName : t.modeNames[mode.key] || mode.name;
  const tierLabel = n => ui.tier.replace('{n}', n);
  const medalName = n => n ? tierLabel(n) + ' · ' + t.medals[n] : ui.none;
  const formatDate = (date, fmt = dateFmt) => fmt.format(new Date(date + 'T00:00:00Z'));
  const duration = n => F.duration(n,lang);
  const shortTime = n => {
    if (n > 0 && n < 0.5) return duration(n);
    const units = {ar:['س','د'], ru:['ч','м'], tr:['sa','dk'], pl:['g','min'], de:['h','min']};
    const [hour, minute] = units[lang] || ['h','m'];
    const v = Math.round(n), h = Math.floor(v / 60), m = v % 60;
    return [h ? number(h) + hour : '', m || !h ? m + minute : ''].filter(Boolean).join(' ');
  };
  const xpRate = rate => F.multiplier(rate, lang);
  const iconExtra = {
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
    pencil:'<path d="m4 16 12-12 4 4-12 12-5 1zM14 6l4 4"/>'
  };
  Object.assign(paths, iconExtra);
  all('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

  // The standalone preview inlines this script and has no external assets.
  if (document.currentScript?.src) {
    const mark = $('brandAsset');
    mark.onload = () => { mark.hidden = false; };
    mark.src = mark.dataset.file;
  }

  const presetHints = {
    en: {hour:'Estimate XP for one hour of play per day.', red:'Calculate daily playtime for the red medal (T6).'},
    ar: {hour:'قدّر الخبرة التي تكسبها باللعب ساعة يوميًا.', red:'احسب وقت اللعب اليومي للميدالية الحمراء (T6).'},
    es: {hour:'Estima los XP por jugar una hora al día.', red:'Calcula cuánto jugar al día para la medalla roja (T6).'},
    'pt-BR': {hour:'Estime o XP por jogar uma hora por dia.', red:'Calcule quanto jogar por dia para obter a medalha vermelha (T6).'},
    ru: {hour:'Узнай, сколько опыта получишь, играя по часу в день.', red:'Узнай, сколько играть в день для красной медали (T6).'},
    tr: {hour:'Günde bir saat oynayarak kazanacağın XP’yi hesapla.', red:'Kırmızı madalya (T6) için gereken günlük oyun süresini hesapla.'},
    de: {hour:'Schätze die XP für eine Stunde Spielzeit pro Tag.', red:'Berechne die tägliche Spielzeit für die rote Medaille (T6).'},
    pl: {hour:'Oszacuj XP za godzinę gry dziennie.', red:'Oblicz, ile grać dziennie, aby zdobyć czerwony medal (T6).'}
  };

  function preferredLanguage() {
    const linked = new URLSearchParams(location.search).get('lang');
    if (Object.hasOwn(labels, linked)) return linked;
    try {
      const saved = localStorage.getItem('medal.2026.lang');
      if (Object.hasOwn(labels, saved)) return saved;
    } catch { /* Browser storage is optional. */ }
    const locales = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
    for (const locale of locales) {
      const base = locale.toLowerCase().split('-')[0];
      if (base === 'pt') return 'pt-BR';
      if (Object.hasOwn(labels, base)) return base;
    }
    return 'en';
  }

  function pageTitle() {
    return `CS2 XP Calculator — ${year} Service Medal Calculator | LVL CS2`;
  }

  function updateMetadata() {
    const descriptions = {
      en: `Free CS2 XP Calculator for the ${year} Service Medal. Estimate XP, matches, weekly bonuses and daily playtime to reach level 40 across CS2 game modes.`,
      ar: `خطّط لميدالية الخدمة في CS2 لعام ${year}. احسب الخبرة وعدد المباريات ووقت اللعب اليومي للوصول إلى المستوى 40، وقارن بين الأطوار وتابع مكافآت الأسبوع.`,
      es: `Planifica tu medalla de servicio de CS2 de ${year}. Calcula la XP, las partidas y el tiempo diario para llegar al nivel 40 y compara los modos de juego.`,
      'pt-BR': `Planeje sua medalha de serviço de ${year} no CS2. Calcule o XP, as partidas e o tempo diário para alcançar o nível 40 e compare os modos de jogo.`,
      ru: `Рассчитайте, сколько опыта, матчей и времени в день нужно для 40-го уровня и медали за службу в CS2 в ${year} году. Сравните режимы игры.`,
      tr: `CS2 ${year} Hizmet Madalyası için 40. seviyeye ulaşmak üzere gereken XP, maç sayısı ve günlük oyun süresini hesapla. Oyun modlarını karşılaştır.`,
      de: `Plane deine CS2-Dienstmedaille ${year}. Berechne XP, Matches und tägliche Spielzeit bis Stufe 40 und vergleiche die Spielmodi.`,
      pl: `Zaplanuj zdobycie medalu za służbę w CS2 w ${year} roku. Oblicz, ile XP, meczów i czasu dziennie potrzebujesz do poziomu 40. Porównaj tryby gry.`
    };
    for (const meta of all('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]')) {
      meta.content = descriptions[lang];
    }
    for (const meta of all('meta[property="og:title"], meta[name="twitter:title"]')) {
      meta.content = pageTitle();
    }
    // Keep the automatic landing page distinct from explicit language links.
    const explicit = new URLSearchParams(location.search).get('lang') === lang;
    for (const link of all('link[hreflang]')) {
      const url = new URL('https://lvlcs2.com/');
      if (year !== MedalSeason.years.at(-1)) url.searchParams.set('season', year);
      if (link.hreflang !== 'x-default') url.searchParams.set('lang', link.hreflang);
      link.href = url.href;
      if (link.hreflang === (explicit ? lang : 'x-default')) {
        document.querySelector('link[rel="canonical"]').href = url.href;
        document.querySelector('meta[property="og:url"]').content = url.href;
      }
    }
  }


  function localize() {
    t = labels[lang];
    ui = PanoramaCopy[lang];
    const rtl = lang === 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = pageTitle();
    updateMetadata();
    const dateStyle = {timeZone:'UTC', month:'short', day:'numeric', numberingSystem:'latn', calendar:'gregory'};
    const month = ['es','pt-BR'].includes(lang) ? '2-digit' : 'short';
    dateFmt = new Intl.DateTimeFormat(lang, {...dateStyle,month,year:'numeric'});
    shortDate = new Intl.DateTimeFormat(lang, dateStyle);
    all('[data-t]').forEach(el => { el.textContent = t[el.dataset.t]; });
    all('[data-ui]').forEach(el => { el.textContent = ui[el.dataset.ui]; });
    all('[data-label]').forEach(el => el.setAttribute('aria-label',t[el.dataset.label]));
    all('[data-tip]').forEach(el => el.setAttribute('aria-label',ui[el.dataset.tip]));
    all('nav button[disabled]').forEach(el => {
      el.title = ui.soon;
      el.setAttribute('aria-label', el.querySelector('span').textContent + ' · ' + ui.soon);
    });
    document.querySelector('.presets').setAttribute('aria-label', ui.presets);
    text('hourTip',presetHints[lang].hour);
    text('redTip',presetHints[lang].red);
    text('subtitle',ui.subtitle.replace('{year}',year));
    $('season').value = year;
    text('seasonText',year);
    $('language').value = lang;
    $('language').setAttribute('aria-label',ui.language);
    text('langText',rtl ? 'عربي' : lang.split('-')[0].toUpperCase());
    text('xpRange','(0–' + number(C.LEVEL-1) + ')');
    text('weekCap','/ ' + xpText(C.WEEK_CAP));
    text('reducedHead',xpRate(C.RATES.at(-1)));
    $('reducedHead').parentElement.title = t.reduced;
    for (const field of ['current','target']) {
      const start = field === 'current' ? 0 : 1;
      const buttons = Array.from({length:6},(_,i) => {
        const tier = i + start;
        const button = node('button');
        button.dataset.tier = tier;
        button.setAttribute('aria-label',medalName(tier));
        button.title = medalName(tier);
        const artwork = node('span',null,'tier-art');
        artwork.innerHTML = medalArt(tier);
        button.append(artwork);
        button.append(node('span',tier || ui.none.length > 5 ? 'T'+tier : ui.none));
        button.onclick = () => {
          state[field] = tier;
          state.target = Math.max(state.current + 1,state.target);
          update();
        };
        return button;
      });
      $(field).replaceChildren(...buttons);
    }
    drawModes();
    syncInputs();
  }

  // Normalise Arabic/Persian digits too, including pasted grouped XP values.
  function numeric(input, low, high) {
    const digits = input.value.replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15)
      .replace(/[\s.,٬]/g,'');
    if (!digits) return null;
    if (!/^\d+$/.test(digits)) return NaN;
    const n = Number(digits);
    const bounded = clamp(n,low,high);
    if (n !== bounded) input.value = bounded;
    return bounded;
  }
  const ranges = {level:[1,40],xp:[0,C.LEVEL-1],weekXP:[0,C.MAX_WEEK_XP],reward:[0,5000],hours:[0,24],minutes:[0,59]};
  const fieldNumber = id => id === 'hours' ? Math.floor(state.dailyMinutes/60) :
    id === 'minutes' ? state.dailyMinutes % 60 : state[id];
  function syncInputs() {
    for (const id in ranges) $(id).value = number(fieldNumber(id));
    for (const id of ['start','end']) {
      $(id).min = first;
      $(id).max = last;
      $(id).value = state[id];
    }
    $('missions').checked = state.missions;
    $('custom').checked = state.custom;
  }
  for (const [id,range] of Object.entries(ranges)) {
    const input = $(id);
    input.onfocus = () => {
      input.value = fieldNumber(id);
      input.select();
    };
    input.oninput = () => {
      const value = numeric(input,...range);
      if (value === null) return;
      if (Number.isNaN(value)) {
        input.value = fieldNumber(id);
        return;
      }
      if (id === 'hours' || id === 'minutes') {
        const h = id === 'hours' ? value : fieldNumber('hours');
        const m = id === 'minutes' ? value : fieldNumber('minutes');
        state.dailyMinutes = Math.min(h*60+m,1440);
        if (h === 24) $('minutes').value = '0';
      } else state[id] = value;
      update();
    };
    input.onblur = () => { input.value = number(fieldNumber(id)); };
    input.onkeydown = e => {
      if (e.key === 'Enter') input.blur();
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        input.value = fieldNumber(id) + (e.key === 'ArrowUp' ? 1 : -1);
        input.oninput();
      }
    };
  }
  all('[data-step]').forEach(el => el.onclick = () => {
    state.level = clamp(state.level + Number(el.dataset.step),1,40);
    $('level').value = state.level;
    update();
  });
  for (const id of ['start','end']) {
    $(id).oninput = () => {
      state[id] = $(id).value;
      if (id === 'start') state.autoDate = false;
      update();
    };
  }
  $('missions').onchange = () => { state.missions = $('missions').checked; update(); };
  $('custom').onchange = () => {
    state.custom = $('custom').checked;
    if (!state.custom && state.mode === 'custom') state.mode = 'competitive';
    drawModes();
    update();
  };
  $('language').onchange = e => {
    lang = e.target.value;
    try { localStorage.setItem('medal.2026.lang',lang); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('lang',lang);
    try { history.replaceState(null,'',url); } catch { /* file: preview */ }
    localize();
    update(false);
  };
  $('season').onchange = e => {
    const url = new URL(location.href);
    url.searchParams.set('season',e.target.value);
    url.searchParams.set('lang',lang);
    url.hash = '';
    location.href = url.href;
  };
  all('[data-kind]').forEach(el => el.onclick = () => {
    state.kind = el.dataset.kind;
    update();
  });
  all('[data-period]').forEach(el => el.onclick = () => {
    state.period = el.dataset.period;
    update();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      for (const preset of all('.preset:hover, .preset:focus-within')) preset.classList.add('dismissed');
    }
  });
  for (const preset of all('.preset')) {
    const reveal = () => preset.classList.remove('dismissed');
    preset.addEventListener('pointerenter', reveal);
    preset.addEventListener('focusin', reveal);
  }
  all('[data-preset]').forEach(el => el.onclick = () => {
    el.closest('.preset').classList.add('dismissed');
    switch (el.dataset.preset) {
      case 'hour':
        state.kind = 'time';
        state.bonusOnly = false;
        state.dailyMinutes = 60;
        $('hours').value = '1';
        $('minutes').value = '0';
        break;
      case 'bonus': state.bonusOnly = !state.bonusOnly; break;
      case 'red':
        state.kind = 'goal';
        state.target = 6;
        state.bonusOnly = false;
        break;
    }
    update();
  });

  function paintInputs() {
    if (state.level === 40) {
      state.xp = 0;
      $('xp').value = '0';
    }
    $('xp').disabled = state.level === 40;
    $('levelProgress').value = state.level === 40 ? C.LEVEL : state.xp;
    all('[data-step]').forEach(el => {
      el.disabled = el.dataset.step === '1' ? state.level === 40 : state.level === 1;
    });
    for (const field of ['current','target']) {
      const tier = state[field];
      text(field+'Name',medalName(tier));
      $(field+'Name').dataset.tier = tier;
      for (const button of $(field).children) {
        const n = Number(button.dataset.tier);
        press(button,n === tier);
        button.disabled = field === 'target' && n <= state.current;
      }
    }
    all('[data-kind]').forEach(el => press(el, el.dataset.kind === state.kind));
    all('[data-period]').forEach(el => press(el, el.dataset.period === state.period));
    press(document.querySelector('[data-preset=hour]'),state.kind === 'time' && state.dailyMinutes === 60);
    press(document.querySelector('[data-preset=bonus]'),state.bonusOnly);
    press(document.querySelector('[data-preset=red]'),state.kind === 'goal' && state.target === 6);
    $('budget').hidden = state.kind !== 'time';
    $('rewardBox').hidden = !state.missions;
    const week = C.weeklyProgress(state.weekXP);
    $('overload').value = week.fill;
    text('multiplier',xpRate(week.rate));
    text('weekAmount',xpText(state.weekXP));
    $('weekAmount').hidden = !state.weekXP;
    $('medalPreview').dataset.tier = state.target;
    const img = $('art');
    if (img.getAttribute('src') !== medalImages[state.target]) {
      img.src = medalImages[state.target];
      $('medalShine').src = img.src;
    }
    img.alt = year + ' · ' + medalName(state.target);
    text('previewLabel',year+' · '+tierLabel(state.target));
  }

  function drawModes() {
    $('modeRows').replaceChildren(...modes.filter(m => m.type !== 'hourly' || state.custom).map(mode => {
      const row = node('tr');
      row.dataset.key = mode.key;
      const nameCell = node('th');
      nameCell.scope = 'row';
      const button = node('button',null,'mode-choice');
      button.dataset.mode = mode.key;
      button.innerHTML = icon(mode.icon);
      const name = node('bdi',modeName(mode));
      button.append(name,node('small',null,'leader'));
      nameCell.append(button);
      const editCell = node('td');
      const edit = node('button',null,'edit');
      edit.innerHTML = icon('pencil');
      edit.title = t.edit+' · '+modeName(mode);
      edit.setAttribute('aria-label', edit.title);
      editCell.append(edit);
      row.append(nameCell,node('td'),node('td'),node('td'),node('td'),editCell);
      row.onclick = e => {
        state.mode = mode.key;
        update();
        if (edit.contains(e.target)) editMode(mode);
      };
      return row;
    }));
  }

  function paintComparison() {
    const fixed = state.kind === 'time';
    const scope = state.period;
    const total = scope === 'total';
    // On phones, keep the relevant duration (or earned XP) beside the mode.
    document.querySelector('.modes').classList.toggle('duration',!fixed && !total);
    text('countHead',total ? t.matches : scope === 'week' ? t.countWeek : t.countDay);
    text('timeHead',total ? t.totalTime : scope === 'week' ? t.weekly : ui.daily);
    text('dailyHead',fixed || !total ? t.earned : ui.daily);
    for (const row of $('modeRows').rows) {
      const item = result.plans.find(p => p.mode.key === row.dataset.key);
      const {mode} = item;
      const shown = PanoramaModel.period(item,result.cal,scope);
      const selected = mode.key === state.mode;
      row.classList.toggle('selected',selected);
      press(row.querySelector('[data-mode]'),selected);
      const badge = row.querySelector('.leader');
      badge.hidden = !result.leaders.has(mode.key);
      badge.textContent = fixed ? t.topXP : t.fast;
      const values = [
        mode.type === 'hourly' ? '—' : shown.count > 0 && shown.count < .01 ? '<'+number(.01) : number(shown.count),
        shortTime(shown.minutes),
        fixed || !total ? number(Math.floor(shown.earned)) : shortTime(item.minutes/result.cal.days),
        shortTime(shown.reduced)
      ];
      values.forEach((value,i) => { row.cells[i+1].textContent = value; });
      row.classList.toggle('limited',item.capped || item.impossible);
      row.title = item.impossible ? t.impossible : item.capped ? ui.limited : '';
      const stat = fixed ? (total ? xpText(item.earned) : xpText(Math.floor(shown.earned))) :
        shortTime(total ? item.minutes / result.cal.days : shown.minutes);
      row.querySelector('.mode-choice').setAttribute('aria-label',
        [modeName(mode),stat,badge.hidden ? '' : badge.textContent].filter(Boolean).join(' · '));
    }
  }

  function paintResult() {
    const {cal} = result;
    const {mode,date,deficit,impossible,capped} = plan;
    const fixed = state.kind === 'time';
    const ready = date === 'ready';
    const daily = plan.minutes/cal.days;
    const label = fixed ? t.earned : impossible ? t.theoreticalDay : capped ? ui.dailyBudget : ui.estimated;
    const title = $('headline');
    text('resultLabel',label);
    $('modeStamp').innerHTML = icon(mode.icon);
    $('modeStamp').append(node('bdi',modeName(mode)));
    title.replaceChildren();
    let headline;
    if (fixed) {
      headline = xpText(plan.earned);
      title.append(node('bdi',number(plan.earned),'digits'),node('span','XP','unit'));
    } else {
      headline = duration(daily) + ' / ' + ui.perDay;
      const rounded = Math.round(daily), h = Math.floor(rounded/60), m = rounded%60;
      if (daily && !rounded) {
        title.append(node('span',duration(daily),'unit'));
      } else {
        const [hours,mins] = lang === 'ar' ? ['س','د'] : lang === 'ru' ? ['ч','м'] :
          lang === 'tr' ? ['sa','dk'] : lang === 'pl' ? ['g','min'] : ['h','m'];
        const part = (value,unit) => {
          const group = node('span',null,'amount');
          group.append(node('bdi',number(value),'digits'),node('span',unit,'unit'));
          title.append(group);
        };
        if (h) part(h,hours);
        if (m || !h) part(m,mins);
      }
      title.append(node('span','/ '+ui.perDay,'day'));
    }
    title.classList.toggle('long',fixed && plan.earned >= 1000000 || !fixed && daily >= 6000);
    title.setAttribute('aria-label',headline);
    const metrics = [
      {label:ui.date, value:ready ? ui.ready : date ? formatDate(date) : '—'},
      mode.type === 'hourly' ? {label:t.totalTime,value:shortTime(plan.minutes)} : {label:ui.totalMatches,value:number(plan.count)},
      {label:ui.remaining, value:xpText(cal.missing)}
    ];
    if (fixed || capped) {
      if (deficit) metrics[0] = {label:ui.shortfall,value:xpText(deficit)};
      const tier = plan.medals ? 'T'+plan.medals : ui.none;
      metrics[2] = {label:t.predictedLevel,value:tier+' · '+ui.level+' '+plan.level};
    }
    $('metrics').replaceChildren(...metrics.map(({label,value}) => {
      const box = node('div');
      const reading = node('dd');
      const bdi = node('bdi',value);
      if (value.endsWith(' XP')) bdi.dir = 'ltr';
      reading.append(bdi);
      box.append(node('dt',label),reading);
      return box;
    }));
    const warning = impossible ? t.impossible : capped ? ui.limited : !plan.count && !ready ? ui.noMatch : '';
    text('warning',warning);
    $('warning').hidden = !warning;
    const summary = ['LVL CS2 · '+year+' · '+medalName(state.target)+' · '+modeName(mode),
      label+' · '+headline,warning,...metrics.map(m => m.label+' · '+m.value),
      'https://lvlcs2.com/?season='+year+'&lang='+lang].filter(Boolean).join('\n');
    shareData = {lang,year,tier:state.target,medalSrc:medalImages[state.target],
      medalName:t.medals[state.target],mode:modeName(mode),headline,
      label:warning ? label+' · '+warning : label,metrics,summary,copy:ui};
  }

  function update(save = true) {
    paintInputs();
    const invalid = !inSeason(state.start) || !inSeason(state.end) || state.start > state.end;
    for (const id of ['start','end']) $(id).setAttribute('aria-invalid',String(invalid));
    for (const id of ['share','weeks']) $(id).disabled = invalid;
    $('modeRows').hidden = invalid;
    $('metrics').hidden = invalid;
    if (invalid) {
      text('headline','—');
      $('headline').removeAttribute('aria-label');
      text('warning',ui.invalidDates);
      $('warning').hidden = false;
      return;
    }
    const weekXP = C.planWeekXP(state.start,state.weekXP,state.week,duringSeason() ? today : null);
    $('freshWeek').hidden = weekXP === state.weekXP;
    result = PanoramaModel.compute({...state,weekXP},modes.filter(m => state.custom || m.type !== 'hourly'));
    plan = result.plans.find(p => p.mode.key === state.mode);
    paintComparison();
    paintResult();
    if (save) {
      try { localStorage.setItem(key,JSON.stringify(state)); }
      catch { $('unsaved').hidden = false; }
    }
  }

  const dialog = $('dialog');
  function open(title, content, kind = '') {
    text('modalTitle',title);
    $('modalBody').replaceChildren(content);
    dialog.className = kind;
    dialog.showModal();
    $('modalBody').scrollTop = 0;
  }
  $('close').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const {left,right,top,bottom} = dialog.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close();
  };
  $('share').onclick = () => open(ui.share,PanoramaShare.render(shareData),'sharing');
  $('privacy').onclick = () => open(ui.privacy,node('p',ui.privacyNote));
  $('help').onclick = () => {
    const body = node('div',null,'guide');
    for (const [name,hint] of [['goal','howGoal'],['time','howTime'],['comparison','howModes'],['bonus','howBonus']]) {
      body.append(node('h3',ui[name]),node('p',ui[hint]));
    }
    const sources = node('a',t.sources);
    sources.href = 'https://github.com/MrM7md30/CS2-Medal-Calculator/blob/main/docs/CALCULATIONS.md';
    body.append(sources);
    open(t.help,body);
  };
  all('[data-tip]').forEach(el => el.onclick = () => open(
    el.dataset.tip === 'weeklyHelp' ? t.weekXP : t.tasks,node('p',ui[el.dataset.tip])
  ));

  function editMode(mode) {
    const body = node('form',null,'edit-mode');
    const field = (label,low,high,n) => {
      const input = node('input');
      Object.assign(input,{type:'number',min:low,max:high,step:1,value:n,required:true,dir:'ltr'});
      const group = node('label',label);
      group.append(input);
      body.append(group);
      return input;
    };
    const hourly = mode.type === 'hourly';
    const value = field(t[mode.type],mode.key === 'deathmatch' ? 5 : 1,mode.max,mode.value);
    if (['competitive','premier'].includes(mode.key)) {
      const quick = node('div',null,'quick');
      for (const n of [7,8,10,13]) {
        const button = node('button',n);
        button.type = 'button';
        button.onclick = () => { value.value = n; value.oninput(); };
        quick.append(button);
      }
      body.append(quick);
    }
    const minutes = hourly ? null : field(t.duration,1,180,mode.minutes);
    const rate = node('small');
    value.oninput = () => {
      const draft = {...mode,value:Number(value.value)};
      rate.textContent = !value.validity.valid ? '' :
        (hourly ? t.hourly : t.base) + ' · ' + number(C.baseXP(draft));
      body.querySelectorAll('.quick button').forEach(el => press(el,Number(el.textContent) === draft.value));
    };
    value.oninput();
    const controls = node('div',null,'dialog-actions');
    const defaults = C.MODES.find(m => m.key === mode.key);
    const reset = node('button',t.undo,'secondary');
    reset.type = 'button';
    reset.onclick = () => {
      value.value = defaults.value;
      if (minutes) minutes.value = defaults.minutes;
      value.oninput();
    };
    controls.append(reset,node('button',t.apply,'primary'));
    body.append(rate,controls);
    body.onsubmit = event => {
      event.preventDefault();
      mode.value = Number(value.value);
      if (minutes) mode.minutes = Number(minutes.value);
      state.modes = MedalBackup.modeSettings(modes);
      update();
      dialog.close();
    };
    open(modeName(mode)+' · '+ui.editRates, body);
  }

  $('weeks').onclick = () => {
    const panel = node('div',null,'breakdown');
    const summary = node('div',null,'summary');
    const add = (key,value) => {
      const cell = node('div');
      const reading = node('strong',value);
      if (value.endsWith(' XP')) reading.dir = 'ltr';
      cell.append(node('span',key),reading);
      summary.append(cell);
    };
    const active = plan.schedule.find(w => w.count);
    add(ui.weeklyGoal,active ? formatDate(active.start,shortDate) + ' · ' + shortTime(active.minutes) : '—');
    const forecast = state.kind === 'time' || plan.capped;
    add(forecast ? t.earnedNow : t.remaining,xpText(forecast ? plan.matchXP : plan.needed));
    add(t.missionXP,xpText(plan.missions));
    add(t.totalTime,duration(plan.minutes));
    panel.append(summary);
    const split = node('div',null,'bands');
    split.setAttribute('aria-label',t.split);
    for (const band of plan.bands) {
      const cell = node('div');
      cell.append(node('bdi',xpRate(band.rate)),node('strong',shortTime(band.minutes)));
      split.append(cell);
    }
    panel.append(split);
    const table = node('table');
    const heading = table.createTHead().insertRow();
    for (const label of [t.dateRange,t.matches,t.time,'XP',t.missionXP]) heading.append(node('th',label));
    const tbody = table.createTBody();
    let earned = 0;
    for (const w of plan.schedule) {
      const row = tbody.insertRow();
      const from = formatDate(w.start,shortDate), to = formatDate(w.end,shortDate);
      const range = from === to ? from : from+' – '+to;
      const dates = row.insertCell();
      dates.textContent = range;
      for (const stop of plan.stops.filter(s => s.date >= w.start && s.date <= w.end)) {
        const tier = node('small','T'+stop.tier+' · '+formatDate(stop.date,shortDate));
        tier.dataset.tier = stop.tier;
        dates.append(tier);
      }
      const gained = Math.floor(earned+w.xp+1e-7)-Math.floor(earned+1e-7);
      earned += w.xp;
      for (const value of [plan.mode.type === 'hourly' ? '—' : number(w.count),shortTime(w.minutes),
        number(gained),w.mission ? '+'+number(w.mission) : '—']) {
        const cell = row.insertCell();
        const content = node('bdi',value);
        if (value.startsWith('+')) content.dir = 'ltr';
        cell.append(content);
      }
    }
    panel.append(table);
    open(t.weekPlan+' · '+modeName(plan.mode),panel,'weekly');
  };

  // Reconcile long-running tabs with the Wednesday reset, including Pacific DST.
  function refresh() {
    const date = F.localDay(), week = C.matchWeek();
    if (date === today && week.id === live.id) return;
    today = date;
    live = week;
    if (state.week !== profileWeek() && today <= last) {
      state.week = profileWeek();
      state.weekXP = 0;
    }
    if (state.autoDate && duringSeason() && date <= state.end) state.start = date;
    syncInputs();
    update();
  }
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',() => { if (!document.hidden) refresh(); });
  setInterval(refresh,60000);
  localize();
  update(false);
})();
