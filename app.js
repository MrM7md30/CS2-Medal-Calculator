'use strict';

const medalPlanner = (() => {
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const { MODES, AVERAGE, MAX_WEEK_XP, weekBalance, weekOf, baseXP, calendar, estimate, milestones } = MedalCalc;
  const fmt = n => MedalFormat.number(n,lang);
  const text = (id, value) => { $(id).textContent = value; };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Leave the original HTTPS navigation to phones so the OS can hand it to X.
  const touchPrimary = window.matchMedia('(hover: none) and (pointer: coarse)');
  const creatorLink = $('creatorLink');
  const updateCreatorTarget = () => {
    if (touchPrimary.matches) creatorLink.removeAttribute('target');
    else creatorLink.target = '_blank';
  };
  updateCreatorTarget();
  touchPrimary.addEventListener('change',updateCreatorTarget);

  const DEFAULT_MODE = 'competitive';
  const modeDefaults = () => MODES.map(mode => ({ ...mode }));
  const {localDay,seasonDate} = MedalFormat;
  const season = MedalSeason.active;
  const {year} = season;
  // Replace the season placeholder in trusted UI copy, keeping historical dates intact.
  const labels = JSON.parse(JSON.stringify(strings).replaceAll('{season}',String(year)));
  let today = localDay(), activeWeek = MedalCalc.matchWeek();
  let start = seasonDate(today);
  let autoDate = true;
  let log = [];
  const defaults = { level: 1, xp: 0, start, end: season.last, minutes: 240, weekXP: 0, reward: AVERAGE };
  const profileKey = season.key;
  const liveKey = 'cs2.plan.overload';
  const inSeason = () => today>=season.first && today<=season.last;
  let live = {week: activeWeek.id, played:0, xp:null};

  let canStore = true;
  let lang = 'en', t = labels.en, isXP = false, period = 'total';
  let preferredMode = DEFAULT_MODE;
  let current = 0, target = 1, modes = modeDefaults(), cal, results;

  const rateText = n => MedalFormat.multiplier(n,lang);
  const meter = createWeeklyMeter({$,reduced,fmt,rateText,labels:()=>t});
  const pressed = (el, value) => el.setAttribute('aria-pressed', String(value));
  const modeName = mode => mode.key === 'custom' ? t.customName : (t.modeNames?.[mode.key] || mode.name);
  const duration = minutes => MedalFormat.durationHTML(minutes,lang);
  const numericRange = (low,high) => '\u2066' + fmt(+low) + ' – ' + fmt(+high) + '\u2069';
  const dateTime = (stamp,options) => MedalFormat.localTime(stamp,lang,options);
  const dateSpan = (start,end) => {
    const label = d => new Intl.DateTimeFormat(lang==='ar'?'ar-EG':lang,{day:'numeric',month:'short',calendar:'gregory',numberingSystem:'latn',timeZone:'UTC'}).format(Date.parse(d+'T00:00:00Z'));
    return start===end ? label(start) : label(start)+' – '+label(end);
  };
  const timerFields = ['clockDays','clockHours','clockMinutes','clockSeconds'];
  function drawTime(field, piece, animate) {
    if (field.children.length===2 && field.textContent===piece) return;
    const old=field.textContent;
    field.replaceChildren(...Array.from(piece,(digit,i)=>{
      const node=document.createElement('i');
      node.textContent=digit;
      if (animate && old[i]!==digit && !reduced.matches) node.className='tick';
      return node;
    }));
  }
  let announcement = null, checkedWeek = '', checkedAt = 0, requestNumber = 0;
  function drawMission() {
    const mission = announcement?.id === activeWeek.id ? announcement : MedalCalc.missionForWeek(activeWeek.id,globalThis.MedalMissionPreview);
    const name = mission ? [mission.mode,mission.map].filter(Boolean).join(' · ') : '';
    text('missionName',name);
    $('missionLink').setAttribute('aria-label',t.missionTitle+' · '+name);
    $('missionLink').title = t.missionTitle;
    const live = today>=season.first && today<=season.last;
    $('seasonNotice').hidden = live;
    text('seasonNotice',live ? '' : today<season.first ? t.seasonFuture : t.seasonOver);
    $('missionLink').hidden = !mission;
    $('logMatch').disabled = !live;
    for(const panel of all('[data-current-mission]')){
      panel.hidden=!mission;
      panel.replaceChildren();
      if(panel.hidden) continue;
      const stamp=document.createElement('small');
      stamp.textContent=t.missionNow+' · '+t.missionEnds+' '+dateTime(activeWeek.next,{day:'numeric',month:'short'});
      panel.append(stamp);
      panel.dir='ltr';
      stamp.dir=lang==='ar'?'rtl':'ltr';
      const heading=document.createElement('strong');
      heading.dir='ltr';heading.textContent=name;panel.append(heading);
      if(mission.goals.length){
        const info=document.createElement('small');
        info.dir=stamp.dir;
        info.textContent=t[mission.objective]+' · '+t.missionTotal+' · \u2066'+fmt(mission.total)+' XP\u2069';
        panel.append(info);
        const tiers=document.createElement('ul');
        for(const [i,goal] of mission.goals.entries()){
          const stage=document.createElement('li');
          stage.textContent=fmt(goal)+' → +'+fmt(mission.payouts[i])+' XP';tiers.append(stage);
        }
        panel.append(tiers);
      }
    }

  }
  async function refreshMission(now) {
    if (!/^https?:$/.test(location.protocol) || document.hidden) return;
    const id = activeWeek.id;
    if (checkedWeek === id && now>=checkedAt && now-checkedAt<15*60000) return;
    checkedWeek = id;
    checkedAt = now;
    const seq = ++requestNumber;
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),8000);
    try {
      const response = await fetch('./mission.json',{cache:'no-store',mode:'same-origin',credentials:'omit',signal:controller.signal});
      if (!response.ok) return;
      const data = await response.json();
      if (seq!==requestNumber || id!==activeWeek.id) return;
      announcement = MedalCalc.missionForWeek(id,data);
      drawMission();
    } catch {
      // No announcement is needed for estimates, the reset timer or saved progress.
    } finally {
      clearTimeout(timeout);
    }
  }
  function showMission() {
    clock(true);
    const m = announcement?.id===activeWeek.id ? announcement : MedalCalc.missionForWeek(activeWeek.id,globalThis.MedalMissionPreview);
    if (!m || m.id!==activeWeek.id) return;
    const stages = m.goals.length ? '<h3>'+t[m.objective]+'</h3>'+
      m.goals.map((n,i)=>line('<bdi dir="ltr">'+n+'</bdi>','+'+fmt(m.payouts[i])+' XP')).join('')+
      line(t.missionTotal,fmt(m.total)+' XP') : '';
    modal(icon('target')+t.missionTitle,'<div class="mission-dialog" id="missionDialog"><div>'+
      '<strong id="missionCaption" dir="ltr"></strong>'+stages+
      line(t.missionEnds,'<bdi dir="auto">'+dateTime(activeWeek.next,{weekday:'long',day:'numeric',month:'short'})+'</bdi>')+
      '</div><p>'+t.missionInfo+'</p><p class="small-note">'+t.missionTiming+'</p></div>');
    text('missionCaption',$('missionName').textContent);
  }
  function clock(force=false) {
    const now = Date.now();
    if (force || now >= activeWeek.next || localDay() !== today) refreshDay();
    const next = activeWeek.next;
    if (now >= paceRefresh || now < paceRefresh-61000) refreshPace(now);
    if (force || $('resetDate').dataset.next !== String(next)) {
      const date = $('resetDate');
      date.dataset.next = String(next);
      date.dateTime = new Date(next).toISOString();
      date.textContent = dateTime(next, {weekday:'short',day:'numeric',month:'short'});
      date.title = t.expectedTime;
      drawMission();
    }
    refreshMission(now);
    $('countdown').classList.toggle('last-day',MedalFormat.lastDay(next,now));
    MedalFormat.countdown(next,now).forEach((piece,i)=>drawTime($(timerFields[i]),piece,!force));
  }
  // Recompute from wall time on every tick. Never subtract from a stored
  // countdown, which would drift when browsers suspend a background tab.
  let tickTimer;
  function resumeClock(force=true) {
    window.clearTimeout?.(tickTimer);
    if (document.hidden) return;
    clock(force);
    tickTimer = window.setTimeout?.(()=>resumeClock(false),1000-Date.now()%1000+8);
  }

  function dateMenus(id,label=id,onPick=update) {
    const day = $(id+'Day'), month = $(id+'Month');
    const date = $(id).value || defaults[id];
    const chosen = +date.slice(5,7);
    day.setAttribute('aria-label', t[label] + ' · ' + t.day);
    month.setAttribute('aria-label', t[label] + ' · ' + t.month);
    const formatter = new Intl.DateTimeFormat(lang, { month:'short', timeZone:'UTC', calendar:'gregory' });
    month.innerHTML = Array.from({length:12},(_,i) =>
      '<option value="'+(i+1)+'">'+formatter.format(Date.UTC(year,i,1))+'</option>').join('');
    month.value = String(chosen);
    function days(n) {
      const length = new Date(Date.UTC(year, +month.value, 0)).getUTCDate();
      day.innerHTML = Array.from({length},(_,i) => '<option value="'+(i+1)+'">'+(i+1)+'</option>').join('');
      day.value = String(Math.min(length,n));
    }
    days(+date.slice(8,10));
    month.onchange = () => { days(+day.value); day.onchange(); };
    day.onchange = () => {
      $(id).value = year + '-' + month.value.padStart(2,'0') + '-' + day.value.padStart(2,'0');
      if (id === 'start') autoDate = $(id).value === start;
      onPick();
    };
  }
  const popover = $('fieldHint');
  let hintTarget = null, hideTimer;
  function hideHint() {
    clearTimeout(hideTimer);
    hintTarget?.removeAttribute('aria-describedby');
    hintTarget = null;
    popover.hidden = true;
  }
  function placeHint() {
    if (!hintTarget) return;
    if (!hintTarget.isConnected || !hintTarget.getClientRects().length) return hideHint();
    const rect = hintTarget.getBoundingClientRect();
    const {width,height} = popover.getBoundingClientRect();
    const left = Math.max(12,Math.min(rect.left + rect.width/2 - width/2,document.documentElement.clientWidth - width - 12));
    const above = rect.top >= height + 21;
    const top = above ? rect.top-height-9 : Math.min(rect.bottom+9,window.innerHeight-height-12);
    popover.style.left = left + 'px';
    popover.style.top = Math.max(10,top) + 'px';
  }
  function showHint(el) {
    clearTimeout(hideTimer);
    if (hintTarget === el) return;
    hideHint();
    hintTarget = el;
    const key = el.dataset.hint;
    const resetAt = dateTime(activeWeek.next,{weekday:'long'});
    const meanings = { ...t.hints, weekXP:t.hints.weekXP + ' ' + t.nextReset + ' · '+ resetAt,
      reward:t.missionNote, perDay:t.avgText, reduced:t.overloadNote, split:t.howHours };
    text('hintTitle', t[key]);
    text('hintBody', meanings[key]);
    popover.dir = lang === 'ar' ? 'rtl' : 'ltr';
    popover.hidden = false;
    el.setAttribute('aria-describedby','fieldHint');
    placeHint();
  }
  function hints() {
    for (const el of all('[data-hint]')) {
      const key = el.dataset.hint;
      el.setAttribute('aria-label', t[key] + ' · ' + t.help);
      el.onpointerenter = e => { if (e.pointerType !== 'touch') showHint(el); };
      el.onpointerleave = e => {
        if (e.pointerType !== 'touch' && hintTarget === el) hideTimer = setTimeout(hideHint,150);
      };
      el.onfocus = () => { if (el.matches(':focus-visible')) showHint(el); };
      el.onblur = () => { if (hintTarget === el) hideHint(); };
      el.onclick = e => {
        if (hintTarget === el && e.pointerType === 'touch') hideHint();
        else showHint(el);
      };
    }
  }
  popover.onpointerenter = () => clearTimeout(hideTimer);
  popover.onpointerleave = e => { if (e.pointerType !== 'touch') hideHint(); };
  document.addEventListener('pointerdown',e => {
    if (!e.target.closest?.('[data-hint],#fieldHint')) hideHint();
  });
  document.addEventListener('keydown',e => { if (e.key === 'Escape') hideHint(); });
  window.addEventListener('resize',hideHint);
  window.addEventListener('scroll',hideHint,{passive:true});
  const ask = key => '<button class="ask" type="button" data-hint="'+key+'">?</button>';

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

  function updateMetadata() {
    const descriptions = {
      en: `Plan your ${year} CS2 Service Medal. Estimate the XP, matches and daily playtime you need to reach level 40. Compare game modes and track weekly bonuses.`,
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
      meta.content = t.title + ' ' + year;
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

  function setLanguage(code, persist=true) {
    hideHint();
    const oldStatus = $('transferStatus').textContent;
    const messageKey = oldStatus && Object.keys(t).find(key => t[key] === oldStatus);
    lang = code;
    t = labels[lang];
    if (oldStatus) transferStatus(t[messageKey] || '', $('transferStatus').classList.contains('problem'));
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    all('[data-flow],[data-t],#purpose,#switchTab,#error,#weekHint,#limitText,#memory,#tip,#explain,#resetDate,#forecastInfo,#projectionWarning,#lastChange').forEach(el => el.dir = dir);
    resetOptions(false);
    dateMenus('start');
    dateMenus('end');
    text('lastChange','');
    text('weekMax','/ '+fmt(MAX_WEEK_XP)+' XP');
    text('levelMax','/ '+fmt(MedalCalc.LEVEL));
    $('language').value = lang;
    $('language').setAttribute('aria-label',({ar:'اللغة',en:'Language',es:'Idioma','pt-BR':'Idioma',tr:'Dil',ru:'Язык',de:'Sprache',pl:'Język'})[lang]);
    $('guideLink').href = 'https://github.com/MrM7md30/CS2-Medal-Calculator/blob/main/' +
      (lang==='ar' ? 'README_AR.md' : 'README.md');
    text('langText', $('language').selectedOptions[0].textContent);
    $('langText').dataset.short=lang==='pt-BR'?'PT':lang.toUpperCase();
    $('language').title=$('language').selectedOptions[0].textContent;
    all('[data-t]').forEach(el => { el.textContent = t[el.dataset.t]; });
    all('[data-label]').forEach(el => el.setAttribute('aria-label', t[el.dataset.label]));
    $('help').setAttribute('aria-label', t.help);
    theme(document.documentElement.dataset.theme === 'light');
    all('.medals button').forEach(btn => {
      const name = t.medals[btn.dataset.tier];
      btn.title = name;
      btn.setAttribute('aria-label', name);
    });
    if (persist) {
      try { localStorage.setItem('medal.2026.lang', lang); } catch {}
      try {
        const url = new URL(location.href);
        url.searchParams.set('lang', lang);
        history.replaceState(history.state, '', url.href);
      } catch { /* Local file previews can restrict URL changes. */ }
    }
    updateMetadata();
    clock(true);
    meter.refresh();
    $('coffee').title = t.coffee;
    changeTab(isXP,false);
  }

  function changeTab(xp,save=true) {
    isXP = xp;
    pressed($('medalTab'), !isXP);
    pressed($('xpTab'), isXP);
    $('targetBlock').hidden = isXP;
    $('timeBlock').hidden = !isXP;
    $('period').hidden = isXP;
    text('heroTitle', isXP ? t.xpTitle : t.title);
    showSaveStatus(canStore);
    text('explain', isXP ? t.xpExplain : t.explain);
    $('colXP').innerHTML = '<span>' + (isXP ? t.outcome : t.reduced) + '</span>' + ask(isXP ? 'achieved' : 'reduced');
    text('colTime', isXP ? t.time : t.totalTime);
    text('colDay',isXP ? t.earned : t.daily);
    text('purpose',isXP ? t.xpDesc : t.desc);
    text('switchTab',isXP ? t.toGoal : t.toTime);
    $('table').classList.toggle('forecast',isXP);
    document.title = (isXP ? t.xpTitle : t.title) + ' ' + year;
    if (save) update(); else paint();
  }

  function makeChoices(id) {
    const group = $(id);
    for (let i = 0; i < 6; i++) {
      const tier = id === 'current' ? i : i + 1;
      const btn = document.createElement('button');
      btn.dataset.tier = tier;
      btn.style.setProperty('--tier', colors[tier]);
      btn.innerHTML = medalArt(tier, id + tier) + '<span class="checked">' + icon('check') + '</span>';
      btn.addEventListener('click', () => {
        if (id === 'current') {
          current = tier;
          target = Math.max(current + 1, target);
        } else target = tier;
        update();
      });
      group.append(btn);
    }
  }

  function paintChoices() {
    for (const [id, selected] of [['current', current], ['target', target]]) {
      text(id + 'Name', t.medals[selected]);
      $(id + 'Name').style.color = colors[selected];
      for (const btn of $(id).children) {
        const tier = +btn.dataset.tier;
        btn.disabled = id === 'target' && tier <= current;
        pressed(btn, selected === tier);
      }
    }

    const tier = isXP ? Math.max(1,current) : target;
    if ($('heroMedal').dataset.tier !== String(tier)) {
      $('heroMedal').src = medalImages[tier];
      $('heroMedal').dataset.tier = tier;
      $('heroBadge').style.setProperty('--image', 'url("' + medalImages[tier] + '")');
      $('heroBadge').style.setProperty('--tint', colors[tier]);
    }
    const maxLevel = +$('level').value === 40;
    $('xp').disabled = maxLevel;
    if (maxLevel) $('xp').value = 0;
    for (const btn of all('[data-step]')) btn.disabled = +btn.dataset.step > 0 ? maxLevel : +$('level').value <= 1;
    $('minutesText').innerHTML = duration(+$('minutes').value);
    $('minutes').style.setProperty('--p', (100 * +$('minutes').value / 1440) + '%');
  }

  function readState() {
    const state = { current, target, missions: $('missions').checked };
    for (const id of ['xp','level','weekXP','reward','minutes']) state[id] = +$(id).value;
    state.start = $('start').value;
    state.end = $('end').value;
    return state;
  }

  function validBalance(value) {
    return /^[0-9]*$/.test($('weekXP').value) && Number.isSafeInteger(value) && value>=0 && value<=MAX_WEEK_XP;
  }
  function invalid(state) {
    if (!$('level').validity.valid) return t.badLevel;
    if (!$('xp').validity.valid) return t.badXP;
    if (!validDate(state.start) || !validDate(state.end) || state.start > state.end) return t.badDate;
    if (!validBalance(state.weekXP) || (state.missions && !$('reward').validity.valid)) return t.badWeek;
    return '';
  }

  function stat(key, name, value, unit = '', label = t[name]) {
    return `<div class="stat"><div>${icon(key)}<span>${label}</span>${ask(name)}</div><strong dir="ltr">${unit ? '<bdi>'+value+'</bdi> <small>'+unit+'</small>' : value}</strong></div>`;
  }

  function selected() {
    return results.find(r => r.mode.key === $('mode').value) || results[0];
  }

  function updateOptions() {
    const key = $('mode').value || preferredMode;
    MedalFormat.modeOptions($('mode'),results.map(r=>[r.mode.key,modeName(r.mode)]),t.unranked,t.customEstimate);
    preferredMode = results.some(r=>r.mode.key===key) ? key : DEFAULT_MODE;
    $('mode').value = preferredMode;
  }

  // Keep the text and layout in sync with the keystroke. Moving the controls
  // on blur can drop a click between pointerdown and pointerup.
  function paintWeek(weekXP) {
    const {rate,stage,extra} = MedalCalc.weeklyProgress(weekBalance(weekXP));
    $('currentRate').dataset.stage=String(stage);
    $('overloadLine').hidden=stage!==3;
    text('overloadCount','+'+fmt(extra)+' XP');
    $('weekLimit').classList.toggle('reached',rate < 1);
    text('limitText', weekXP >= MAX_WEEK_XP ? t.weekMax : rate < 1 ? t.afterLimit : t.beforeLimit);
    text('currentRate',rateText(rate));
  }

  function paint(notify = false) {
    hideHint();
    paintChoices();
    const state = readState();
    const message = invalid(state);
    text('error', message);
    text('resetStatus','');
    $('error').hidden = !message;
    $('showPlan').disabled = !!message;
    $('rewardBlock').hidden = !state.missions;
    $('missionOverride').hidden = state.reward === AVERAGE || !state.missions;
    $('overview').hidden = !!message;
    $('table').closest('.compare').hidden = !!message;
    paintWeek(state.weekXP);
    if (validBalance(state.weekXP)) meter.set(state.weekXP,notify);
    text('colCount', isXP || period === 'total' ? t.matches : period === 'week' ? t.countWeek : t.countDay);
    text('tip', isXP ? t.xpTip : period === 'total' ? t.tip : t.periods);
    if (message) {
      $('fullPulse').replaceChildren();
      hints();
      text('missionSum', '');
      $('openingWeekHint').hidden=true;
      return;
    }
    const openingXP = forecastWeekXP(state.start,state.weekXP);
    $('openingWeekHint').hidden=openingXP===state.weekXP;
    cal = calendar({...state,weekXP:openingXP});
    if (!isXP && period === 'week' && cal.days < 7) text('tip',t.partial);
    results = modes.filter(m => m.type !== 'hourly' || $('custom').checked)
      .map(mode => estimate(cal, mode, isXP ? state.minutes : null));
    updateOptions();
    const r = selected();
    const resets = r.schedule.filter(w => w.mission > 0).length;
    $('missionSum').innerHTML = `<span>${t.missionXP}</span><b dir="ltr">${resets} × ${fmt(state.reward)} = ${fmt(r.missions)} XP</b>`;
    all('[data-period]').forEach(el => pressed(el, el.dataset.period === period));
    renderPlan();
    renderRows();
    hints();
  }
  function forecast(r) {
    const panel = $('rankForecast');
    panel.hidden = !isXP;
    if (!isXP) { $('forecastInfo').hidden=true; return; }
    const capped = r.level===40;
    const caption = capped ? t.maxLevel : fmt(r.levelXP)+' / '+fmt(MedalCalc.LEVEL)+' XP';
    const width = capped ? 100 : r.levelXP/MedalCalc.LEVEL*100;
    panel.innerHTML = `<div class="rank-line">
      <span dir="auto">${t.predictedLevel} <bdi dir="ltr">${r.level}</bdi></span>
      <span dir="auto">${caption}</span></div>
      <div class="rank-track" aria-hidden="true"><i style="width:${width}%"></i></div>`;
    const box = $('forecastInfo');
    box.hidden = !r.minutes && r.medals<=current;
    if (!r.minutes) {
      box.textContent = r.medals>current ? t.claimNote : '';
      return;
    }
    const values = {
      play:duration(+$('minutes').value), days:fmt(cal.days), mode:modeName(r.mode),
      count:fmt(r.count), matchesCount:lang==='ru' ? MedalFormat.russianCount(r.count,'match') : MedalFormat.arabicCount(r.count,'match','oblique'),
      time:duration(r.minutes), earned:fmt(r.earned),
      level:r.level, matches:fmt(r.matchXP)+(lang==='ar'?' XP':''), missions:fmt(r.missions)+(lang==='ar'?' XP':'')
    };
    const describe = template => template.replace(/\{(\w+)\}/g,(_,key) => {
      if (key === 'play' || key === 'time') {
        if (lang!=='ar') return values[key];
        const minutes=key==='play' ? +$('minutes').value : r.minutes;
        return '<bdi dir="rtl">'+MedalFormat.duration(minutes,lang,key==='play'?'oblique':'nominative')+'</bdi>';
      }
      return '<bdi dir="'+(key==='matchesCount' && lang==='ar'?'rtl':'auto')+'">'+values[key]+'</bdi>';
    });
    let summary = r.mode.type === 'hourly' ? t.hourlySummary : t.playSummary;
    if (lang==='en' && cal.days===1) summary=summary.replace('{days} days','{days} day');
    if (lang==='en' && r.count===1) summary=summary.replace('{count} matches','{count} match');
    box.innerHTML = '<div>' + describe(summary) + '</div>' +
      '<div class="equation">' + describe(t.xpSummary) + '</div>' +
      (r.medals>current ? '<div class="claim-note">'+t.claimNote+'</div>' : '');
  }
  function renderPlan() {
    const r = selected();
    forecast(r);
    MedalInsights.render($('fullPulse'),cal,r,isXP ? Math.max(current+1,r.medals) : target,lang,isXP ? readState().minutes : null);
    weeklyStrip($('fullPulse'),r.mode);
    const hours = stat('clock','hoursSum', duration(r.minutes));
    $('stats').classList.toggle('unreachable',r.impossible);
    $('stats').innerHTML = isXP
      ? hours + stat('bolt','earned',fmt(r.earned),'XP') + stat('medal','achieved',t.medals[r.medals])
      : hours + stat('calendar','perDayNeed',duration(r.minutes/cal.days),'',r.impossible?t.theoreticalDay:t.perDayNeed) + stat('bolt','remaining',fmt(r.needed),'XP');
    const span = r.bands.map((b,i) => `<i class="b${i}" style="width:${r.minutes ? b.minutes/r.minutes*100 : 0}%"></i>`).join('');
    const {before, after} = MedalFormat.splitTime(r.minutes, r.reduced);
    const extra = Math.min(r.matchXP,Math.round(r.reducedXP));
    const segment = (className,label,time,xp) => `<div class="phase ${className}">
      <div class="phase-heading"><span>${label}</span>${className==='after' ? '<bdi dir="ltr">'+rateText(MedalCalc.RATES[3])+'</bdi>'+ask('reduced') : ''}</div>
      <strong>${duration(time)}</strong>
      <span class="phase-xp"><small>${t.progressAmount}</small><bdi dir="ltr">≈ ${fmt(xp)} XP</bdi></span>
    </div>`;
    const hasSplit = after > 0;
    const groups = hasSplit ? '<div class="phases">' +
      segment('before', t.beforeReduced,before,r.matchXP-extra) +
      segment('after',t.afterReduced,after,extra) + '</div>' : '';
    const note = hasSplit ? t.splitNote : r.minutes ? t.normal : isXP ? t.noPlay : t.ready;
    const days = lang==='ar' ? MedalFormat.arabicCount(cal.days,'day') : lang==='ru' ? MedalFormat.russianCount(cal.days,'day') : fmt(cal.days)+' '+(cal.days===1?({de:'Tag',pl:'dzień',en:'day',es:'día','pt-BR':'dia'}[lang]||t.daysUnit):t.daysUnit);
    const legend = r.bands.map((b,i) => {
      const bandTime = duration(b.minutes);
      return `<div class="band" data-stage="${i}"><bdi dir="ltr">${rateText(b.rate)}</bdi><span>${bandTime}</span></div>`;
    }).join('');
    const covered = !isXP && cal.missing>0 && r.needed===0;
    $('projectionWarning').hidden = !r.impossible && !covered;
    $('planFromTime').hidden = !r.impossible;
    text('warningMessage',r.impossible ? (results.every(row=>row.impossible) ? t.impossibleAll : t.theoretical) :
      covered ? t.covered : '');
    $('breakdown').innerHTML = `<div class="plan-label"><span class="caption"><span>${t.split}</span>${ask('split')}</span><span dir="${lang==='ar'?'rtl':'ltr'}">${days}</span></div>
      <div class="meter" aria-hidden="true">${span}</div><div class="legend">${legend}</div>`;
    const info = `<div class="plan-note">${icon('info')}<span dir="auto">${note}</span></div>`;
    $('phaseDetails').hidden = !hasSplit;
    $('phaseBody').innerHTML = hasSplit ? groups + info : '';
    if (!hasSplit) $('breakdown').insertAdjacentHTML('beforeend',info);
    $('weeks').disabled = !!r.impossible;
    $('weeks').hidden = !!r.impossible;
  }
  function weeks() {
    const r=selected();
    const rows=r.schedule.map(w=>`<tr><td dir="${lang==='ar'?'rtl':'ltr'}">${dateSpan(w.start,w.end)}</td><td>${duration(w.minutes)}</td><td>${duration(w.reduced)}</td><td dir="ltr">${fmt(Math.floor(w.xp+1e-7))}</td><td>${fmt(w.mission)}</td></tr>`).join('');
    const bands=r.bands.map(b=>`<tr><td dir="ltr">${rateText(b.rate)}</td><td>${duration(b.minutes)}</td><td dir="ltr">${fmt(Math.round(b.xp))}</td></tr>`).join('');
    const dates=milestones(cal,r).filter(d=>isXP||d.tier<=target);
    modal(icon('calendar')+'<bdi>'+modeName(r.mode)+'</bdi>',`<div class="week-body">
      <h3>${t.hoursTitle}</h3>
      ${line(t.hoursSum, duration(r.minutes))}
      ${line(t.perDay, duration(r.minutes/cal.days))}
      ${line(t.weekly, duration(r.minutes*Math.min(7,cal.days)/cal.days))}
      <h3>${t.split}</h3>
      <table><thead><tr><th>${t.rate}</th><th>${t.time}</th><th>XP</th></tr></thead><tbody>${bands}</tbody></table>
      <p class="small-note">${t.howHours}</p>
      <h3>${t.weekPlan}</h3>
      <div class="scrollable"><table><thead><tr><th>${t.dateRange}</th><th>${t.time}</th><th>${t.reduced}</th><th>XP</th><th>${t.tasks}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="small-note">${t.weekNote}</p>
      ${dates.length ? '<h3>'+t.dates+'</h3>'+dates.map(d=>line(t.medals[d.tier],'<bdi>'+d.date+'</bdi>')).join('') : ''}
      </div>`);
  }

  function renderRows() {
    const factor = isXP || period === 'total' ? 1 : Math.min(1, (period === 'week' ? 7 : 1) / cal.days);
    const leaders = MedalCalc.leadingModes(results,isXP);
    $('rows').innerHTML = results.map((r, index) => {
      const m = r.mode;
      const fast = leaders.has(m.key);
      const active = m.key===selected().mode.key;
      const name = `<span class="mode">${icon(m.icon)}<bdi>${modeName(m)}</bdi>${fast ? '<small>'+icon('bolt')+(isXP?t.topXP:t.fast)+'</small>' : ''}</span>`;
      const count = m.type === 'hourly' ? '—' : r.count > 0 && r.count * factor < 0.01 ? '&lt;'+fmt(0.01) : fmt(r.count * factor);
      const last = isXP ? `<span class="outcome-medal" style="color:${colors[r.medals]}">${t.medals[r.medals]}</span>
        <span class="outcome-level" dir="auto">${t.levelShort} <bdi dir="ltr">${r.level}</bdi></span>` : duration(r.reduced);
      const daily = isXP ? '<bdi dir="ltr">'+fmt(r.earned)+'</bdi>' : duration(r.minutes/cal.days);
      return `<button class="row${r.impossible?' over':''}${active?' active-row':''}${fast?' leader':''}"
        data-index="${index}" data-mode="${m.key}" aria-current="${active}" title="${t.edit} · ${modeName(m)}">
        ${name}<span dir="ltr" class="count">${count}</span><span class="time">${duration(r.minutes)}</span>
        <span class="time daily">${daily}</span><span class="time secondary">${last}</span>${icon('right')}</button>`;
    }).join('');
  }

  function modal(title, html) {
    hideHint();
    $('modalTitle').innerHTML = title;
    $('modalBody').innerHTML = html;
    $('modalBody').querySelectorAll('p,h3,th,.line>span,.history small,.field>span:not(.input)').forEach(el => el.dir = lang==='ar'?'rtl':'ltr');
    $('dialog').showModal();
    $('dialog').scrollTop = 0;
  }
  const coffeeURL = 'https://buymeacoffee.com/mrm7md30';
  function supportProject() {
    const projectURL = 'https://lvlcs2.com/?season='+year+'&lang='+lang;
    const cup = $('coffee').querySelector('svg').outerHTML;
    const repositoryURL = document.querySelector('.star-project').href;
    modal(cup + t.coffeeTitle, `<div class="coffee-body">
      <p>${t.coffeeMessage}</p>
      <a href="${coffeeURL}" target="_blank" rel="noopener noreferrer" class="primary">${cup}<span>${t.coffeeAction}</span></a>
      <div class="coffee-community">
        <a href="${repositoryURL}" target="_blank" rel="noopener noreferrer" class="record">
          ${icon('github')}<bdi>${t.starProject}</bdi><span aria-hidden="true">☆</span>
        </a>
        <a href="https://steamcommunity.com/app/730/guides/" target="_blank" rel="noopener noreferrer" class="record">
          ${icon('steam')}<bdi>${t.steamGuides}</bdi>
        </a>
      </div>
      <div class="share-actions">
        <button class="record" id="shareSite" type="button">${icon('share')}<span>${t.shareSite}</span></button>
        <button class="record" type="button" id="copyLink" aria-label="${t.copyLink}" title="${t.copyLink}">
          ${icon('copy')}
        </button>
      </div>
      <p id="shareFeedback" role="status"></p>
      <input id="shareAddress" dir="ltr" class="input" aria-label="${t.copyLink}" readonly hidden>
    </div>`);
    const address = $('shareAddress'), feedback = $('shareFeedback');
    address.value=projectURL;
    function manualCopy() {
      if (!address.isConnected || !$('dialog').open) return;
      feedback.textContent = t.copyManually;
      address.hidden = false;
      address.focus();
      address.select();
    }
    async function copyLink(message) {
      try {
        await navigator.clipboard.writeText(message);
        feedback.textContent = t.copied;
        address.hidden = true;
      } catch { manualCopy(); }
    }
    $('copyLink').onclick = () => copyLink(projectURL);
    $('shareSite').onclick = async () => {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({title:t.title+' '+year, text:t.shareText, url:projectURL});
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      await copyLink(t.shareText+'\n'+projectURL);
    };
  }

  function help() {
    if (document.documentElement.classList.contains('guide-mode')) {
      const ids=['.guide-profile h2','.guide-mission label','#g-result-label'];
      const steps=ids.map((selector,i)=>'<h3 id="helpStep'+i+'"></h3><p>'+t['stepHelp'+(i+1)]+'</p>').join('');
      modal(icon('help')+t.simpleMode,'<div class="help-body">'+steps+'</div>');
      ids.forEach((selector,i)=>text('helpStep'+i,document.querySelector(selector).textContent));
      return;
    }
    const sections = [[t.purposeHelp,t.usage],[t.logHelp,t.logGuide],[t.avgHelp,t.avgText],
      [t.thisWeek+' · '+rateText(MedalCalc.RATES[3]),t.overloadNote],...t.helpSections].map(([title, body]) => `<h3>${title}</h3><p>${body}</p>`).join('');
    const sources = [
      ['Valve · 2027', 'https://store.steampowered.com/news/app/730/view/697658505892463122'],
      ['CS2 Assets · 2027', 'https://github.com/ByMykel/counter-strike-image-tracker/tree/fcc7ee9b3de97165c2d30d4565d456ffd2e44f29/static/panorama/images/econ/status_icons'],
      ['Valve · 2026', 'https://www.counter-strike.net/newsentry/500593045099513267'],
      ['CS2 Assets · 2026', 'https://github.com/renzynx/cs2-assets/tree/main/static/panorama/images/econ/status_icons'],
      ['Valve · XP', 'https://www.counter-strike.net/newsentry/702141807556821888'],
      ['Valve · XP Overload', 'https://store.steampowered.com/news/posts/?appids=730&enddate=1707445453&feed=steam_community_announcements'],
      ['Valve · Rush', 'https://www.counter-strike.net/newsentry/674006995886407685'],
      ['GameTracking · CS2', 'https://github.com/SteamTracking/GameTracking-CS2/blob/master/game/csgo/pak01_dir/gamemodes.txt'],
      ['CS2 Missions', 'https://cs.beepisla.com/'],
      ['Steam Community · Missions', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3478982639'],
      ['ClutchNotes · XP', 'https://clutchnotes.net/cs2-weekly-drop/'],
      ['CS2 Central', 'https://cs2central.gg/blog/cs2-xp-system-guide/'],
      ['csxp.gg', 'https://csxp.gg/guides/cs2-xp']
    ];
    modal(icon('help') + t.help, `<div class="help-body">${sections}<h3>${t.checked}</h3><p>${t.guidance} ${t.dmFormula} ${t.preview}</p><h3>${t.reward}</h3><p>${t.missionNote}</p>
      <h3>${t.sources}</h3><div class="sources">${sources.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" dir="ltr">${name} ↗</a>`).join('')}</div></div>`);
  }
  const line = (label, value) => `<div class="line"><span dir="auto">${label}</span><b dir="ltr">${value}</b></div>`;
  function editor(mode) {
    const custom = mode.type === 'hourly';
    const min = mode.key === 'deathmatch' ? 5 : 1;
    const field = (id, label, value, low, high) => `<label class="field">${label}<span class="input" dir="ltr"><input type="number" id="${id}" required inputmode="numeric" min="${low}" max="${high}" value="${value}"><span class="suffix">${low} – ${fmt(high)}</span></span></label>`;
    modal(icon(mode.icon) + '<bdi>' + modeName(mode) + '</bdi>',
      `<form id="editForm" class="editor">
        <p>${t.editorTip}</p>
        ${field('performance', t[mode.type], mode.value, min, mode.max)}
        ${custom ? '' : field('lengthInput', t.duration, mode.minutes, 1, 180)}
        ${mode.cap ? '<p>' + ({deathmatch:t.dmFormula,arms:t.armsLimit,casual:t.casualLimit})[mode.key] + '</p>' : ''}
        <div id="projection"></div>
        <button type="submit" id="save" class="primary">${icon('check')}${t.apply}</button>
        <button type="button" id="restore" class="quiet">${icon('reset')}${t.undo}</button>
      </form>`);
    const draft = { ...mode };
    function preview() {
      const bad = all('#editForm input').find(input => !input.validity.valid);
      $('save').disabled = !!bad;
      if (bad) {
        text('projection', t.badNumber + ' ' + numericRange(bad.min,bad.max));
        return;
      }
      draft.value = +$('performance').value;
      if (!custom) draft.minutes = +$('lengthInput').value;
      const r = estimate(cal, draft, isXP ? +$('minutes').value : null);
      const formula = draft.factor === 1 ? '' : `${fmt(draft.value)} × ${fmt(draft.factor)} → `;
      let html = line(t.raw, `<bdi dir="ltr">${formula}${fmt(baseXP(draft))} XP</bdi>`);
      if (!custom) html += line(t.next, '<bdi dir="ltr">' + fmt(MedalCalc.nextXP(draft, cal.weeks[0].used)) + ' XP</bdi>');
      if (!custom) html += line(t.matches, fmt(r.count));
      html += line(t.hoursSum, duration(r.minutes)) + line(isXP ? t.perDay : t.perDayNeed, duration(r.minutes / cal.days));
      html += line(t.reduced + ' · <bdi dir="ltr">'+rateText(MedalCalc.RATES[3])+'</bdi>', duration(r.reduced));
      if (r.impossible) html += '<p>' + t.unrealistic + '</p>';
      else {
        html += line(t.earned, fmt(r.earned) + ' XP') + line(t.levelUps, fmt(r.levelUps));
        if (isXP) html += line(t.predictedLevel, '<bdi dir="auto">'+t.medals[r.medals]+' · '+t.levelShort+' '+r.level+'</bdi>');
        if (r.missions) html += line(t.missionXP, fmt(r.missions) + ' XP');
        const dates = milestones(cal, r).filter(item => isXP || item.tier <= target);
        if (dates.length) html += '<h3>' + t.dates + '</h3>' + dates.map(({ tier, date }) =>
          line(`<span style="color:${colors[tier]}">${t.medals[tier]}</span>`, '<bdi>' + date + '</bdi>')).join('');
      }
      $('projection').innerHTML = html;
    }
    $('editForm').addEventListener('input', preview);
    $('editForm').addEventListener('submit', e => {
      e.preventDefault();
      if (!$('editForm').checkValidity()) return;
      Object.assign(mode, draft);
      $('dialog').close();
      $('mode').value=mode.key;
      update();
      $('rows').children[results.findIndex(r => r.mode === mode)].focus({ preventScroll: true });
    });
    $('restore').onclick = () => {
      const original = MODES.find(m => m.key === mode.key);
      $('performance').value = original.value;
      if (!custom) $('lengthInput').value = original.minutes;
      preview();
    };
    preview();
  }

  // Keep progress in this browser. The weekly counter expires at the next Wednesday.
  function refreshDay() {
    const now = localDay();
    const latest = MedalCalc.matchWeek();
    const changed = latest.id !== activeWeek.id;
    if (now === today && !changed) return false;
    const wasLive = today>=season.first && today<=season.last;
    activeWeek = latest;
    today = now;
    if (changed) {
      live={week:latest.id,played:0,xp:null};
      if ($('timeEntry') && $('dialog').open) $('dialog').close();
    }
    const nextStart = seasonDate(now);
    if (today<season.first || today>season.last) {
      if ((wasLive || (changed && $('missionDialog'))) && $('dialog').open) $('dialog').close();
      if(changed) announcement=null;
      drawMission();
      if(wasLive || changed) {
        refreshPace();
        document.dispatchEvent(new Event('plannerdaychange'));
      }
      return wasLive;
    }
    if (nextStart > $('end').value) autoDate = false;
    if (autoDate && nextStart !== start) {
      $('start').value = nextStart;
      dateMenus('start');
    }
    start = defaults.start = nextStart;
    if (changed) {
      savedWeek = latest.id;
      announcement = null;
      clearTimeout(weekTimer);
      weekTimer = null;
      $('weekXP').value = 0;
      text('lastChange',t.newWeek);
    }
    if (changed && $('dialog').open && ($('confirmImport') || $('entryForm') || $('undoMatch') || $('missionDialog') || $('editForm') || $('dialog').querySelector('.week-body'))) $('dialog').close();
    drawMission();
    update();
    document.dispatchEvent(new Event('plannerdaychange'));
    return changed;
  }
  // A past or future plan is independent of the live weekly counter.
  let savedWeek;
  function profileWeek() {
    if (today < season.first) return weekOf(season.first);
    if (today > season.last) return savedWeek || weekOf(season.last);
    return activeWeek.id;
  }
  function forecastWeekXP(date,amount) {
    const liveDate=today>=season.first && today<=season.last ? today : null;
    return MedalCalc.planWeekXP(date,amount,profileWeek(),liveDate);
  }
  function profile() {
    const s=readState();
    if (!s.missions && !$('reward').validity.valid) s.reward=AVERAGE;
    return {...s, log:log.slice(), week:profileWeek(), mode:preferredMode, isXP, period, custom:$('custom').checked,
      ...(inSeason() ? {weekMinutes:live.played} : {}),
      modes:MedalBackup.modeSettings(modes), autoDate};
  }
  let storedText = null, baseProfile, pendingProfile;
  function showSaveStatus(available) {
    canStore = available;
    text('memory', available ? t.memory : t.unsaved);
    $('g-unsaved').hidden = available;
  }
  function displaySharedProfile(data) {
    clearTimeout(weekTimer);
    weekTimer = null;
    // A pending confirmation contains a snapshot of the previous progress.
    if ($('dialog').open && $('dialog').querySelector('#entryForm, #editForm, .history, .restore-body')) {
      $('dialog').close();
    }
    resetOptions(false);
    text('lastChange','');
    applyProfile(data);
    readLive();
    dateMenus('start');
    dateMenus('end');
    changeTab(isXP, false);
    baseProfile = profile();
    document.dispatchEvent(new Event('plannerprofilechange'));
  }
  function syncProfile() {
    if (pendingProfile || weekTimer) return;
    try {
      const latest = localStorage.getItem(profileKey);
      if (!latest || latest === storedText) return;
      const data = JSON.parse(latest);
      storedText = latest;
      displaySharedProfile(data);
    } catch { showSaveStatus(false); }
  }
  function savePending() {
    if (!pendingProfile) return;
    const draft = pendingProfile;
    pendingProfile = null;
    try {
      const latest = localStorage.getItem(profileKey);
      const changed = latest && latest !== storedText;
      const data = changed ? MedalBackup.mergeChanges(baseProfile, draft, JSON.parse(latest)) : draft;
      const encoded = JSON.stringify(data);
      if (latest !== encoded) localStorage.setItem(profileKey, encoded);
      storedText = encoded;
      baseProfile = data;
      showSaveStatus(true);
      if (changed) displaySharedProfile(data);
    } catch { showSaveStatus(false); }
  }
  function saveProfile() {
    if (invalid(readState())) return;
    const queued = !!pendingProfile;
    pendingProfile = profile();
    if (queued) return;
    // Serialize read/merge/write across tabs. Local files and older browsers
    // can use the same version check without the Web Locks API.
    if (navigator.locks) navigator.locks.request(profileKey, savePending).catch(savePending);
    else savePending();
  }
  function update(notify = false) {
    if (inSeason() && validBalance(+$('weekXP').value) && +$('weekXP').value !== (live.xp ?? 0)) {
      saveLive(live.played,+$('weekXP').value || null);
    }
    paint(notify === true);
    saveProfile();
  }
  const validDate = value => MedalSeason.validDate(value,year);
  function applyProfile(s,fromFile=false) {
    if(!s || !Number.isInteger(s.current) || !Number.isInteger(s.target) ||
       s.current<0 || s.target>6 || s.target<=s.current || !validDate(s.start) || !validDate(s.end)) return;
    current=s.current;
    target=s.target;
    const inRange = (v, min, max) => Number.isInteger(v) && v>=min && v<=max;
    for (const [key,hi] of Object.entries({level:40,xp:4999,minutes:1440,reward:5000})) {
      const v=s[key];
      $(key).value = inRange(v,key==='level'?1:0,hi) ? v : defaults[key];
    }
    isXP=s.isXP===true;
    period=['total','day','week'].includes(s.period) ? s.period : 'total';
    preferredMode=MODES.some(m=>m.key===s.mode) ? s.mode : DEFAULT_MODE;
    $('end').value=s.end;
    // Only a live "start today" plan follows the clock. Keep past deadlines intact.
    autoDate = s.autoDate !== false && s.end >= today;
    $('start').value = !fromFile && autoDate && today>=season.first ? start : s.start;
    const oldWeek = s.week || (s.autoDate ? weekOf(s.start) : activeWeek.id);
    savedWeek=oldWeek;
    $('weekXP').value = oldWeek !== profileWeek() ? 0 : weekBalance(s.weekXP);
    if (inSeason() && oldWeek===activeWeek.id) {
      const played = Number.isInteger(s.weekMinutes) && s.weekMinutes>=0 && s.weekMinutes<=169*60 ? s.weekMinutes : 0;
      live={week:activeWeek.id,played,xp:weekBalance(s.weekXP)||null};
    }
    if (Array.isArray(s.log)) {
      log = [];
      for (const entry of s.log) {
        try { log.push(MedalBackup.cleanEntry(entry)); } catch { /* Skip only malformed local entries. */ }
      }
    }
    $('missions').checked=s.missions!==false;
    $('custom').checked=s.custom===true;
    modes=MedalBackup.restoreModes(s.modes);
    $('mode').value=preferredMode;
  }
  function loadProfile() {
    $('start').value=start;
    $('end').value=defaults.end;
    $('level').value=defaults.level;
    try {
      storedText = localStorage.getItem(profileKey);
      applyProfile(JSON.parse(storedText));
    } catch { canStore=false; }
    baseProfile = profile();
  }
  function preferences() {
    return {lang,theme:document.documentElement.dataset.theme,sound:meter.getSound()};
  }
  function captureBackup() {
    const problem=invalid(readState());
    if (problem) throw new Error(problem);
    return MedalBackup.create(profile(),preferences());
  }
  function transferStatus(message='',error=false) {
    const status=$('transferStatus');
    status.hidden=!message;
    status.classList.toggle('problem',error);
    status.textContent=message;
  }
  function exportData() {
    refreshDay();
    flushBalance();
    try {
      const data=captureBackup();
      const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
      if (blob.size>MedalBackup.MAX_BYTES) return transferStatus(t.backupLarge,true);
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download=MedalBackup.filename(data.exportedAt,year);
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      transferStatus(t.backupHint);
    } catch { transferStatus(invalid(readState()) || t.backupExportError,true); }
  }
  function planRestore(doc) {
    if (today>season.last) return doc.profile;
    return MedalBackup.forToday(doc.profile,start,profileWeek(),{
      week:profileWeek(), weekXP:weekBalance(+$('weekXP').value), weekMinutes:live.played, log
    });
  }
  function restoreBackup(doc) {
    refreshDay();
    savePending();
    const prefs=doc.preferences, data=planRestore(doc);
    try {
      if (localStorage.getItem(profileKey) !== storedText) {
        syncProfile();
        return false;
      }
      MedalBackup.commit(localStorage,profileKey,data,prefs);
      storedText = JSON.stringify(data);
    }
    catch {
      text('restoreError',t.backupSaveError);
      return false;
    }
    canStore=true;
    clearTimeout(weekTimer);
    weekTimer=null;
    clearTimeout(statusTimer);
    $('dialog').close();
    $('phaseDetails').open=$('advanced').open=false;
    applyProfile(data,true);
    if (inSeason()) saveLive(live.played,live.xp);
    baseProfile = profile();
    theme(prefs.theme==='light');
    meter.setSound(prefs.sound);
    setLanguage(prefs.lang);
    transferStatus();
    return true;
  }
  function reviewBackup(doc) {
    const data=planRestore(doc);
    const date=dateTime(Date.parse(doc.exportedAt),{day:'numeric',month:'long',year:'numeric'});
    const expired=today<=season.last && doc.profile.week!==profileWeek();
    const keepWeek=expired && (data.weekXP>0 || data.log.some(e=>e.week===profileWeek()));
    const selectedMode=MODES.find(m=>m.key===data.mode);
    modal(icon('upload')+t.backupPreview,`<div class="restore-body">
      <div>${line(t.backupDate,'<bdi id="reviewDate" dir="auto"></bdi>')}
      ${line(t.current,'<bdi id="reviewMedal" dir="auto"></bdi>')}
      ${line(t.level,'<bdi id="reviewLevel" dir="ltr"></bdi>')}
      ${line(t.weekXP,'<bdi id="reviewWeek" dir="ltr"></bdi>')}
      ${line(t.mode,'<bdi id="reviewMode" dir="auto"></bdi>')}
      ${line(t.backupMatches,'<bdi id="reviewMatches" dir="ltr"></bdi>')}</div>
      ${expired && !keepWeek ? '<p class="small-note">'+t.backupExpired+'</p>' : ''}
      <p class="caution">${keepWeek?t.keptWeek:t.backupConfirm}</p>
      <p role="alert" id="restoreError"></p>
      <div class="transfer-actions"><button type="button" class="record" id="cancelImport">${t.backupCancel}</button>
      <button type="button" class="primary" id="confirmImport">${t.replaceData}</button></div>
    </div>`);
    // Even validated backup values belong in text nodes, outside the dialog template.
    text('reviewDate',date);
    text('reviewMedal',t.medals[data.current]);
    text('reviewLevel',fmt(data.level)+' · '+fmt(data.xp)+' / '+fmt(MedalCalc.LEVEL)+' XP');
    text('reviewWeek',fmt(data.weekXP)+' XP');
    text('reviewMode',modeName(selectedMode));
    text('reviewMatches',fmt(data.log.length));
    $('cancelImport').onclick=()=>$('dialog').close();
    $('confirmImport').onclick=()=>{
      if (refreshDay()) return;
      let previous;
      try { previous=captureBackup(); }
      catch {
        // If an edit is incomplete, offer to return to the last saved profile.
        try { previous=MedalBackup.create(JSON.parse(localStorage.getItem(profileKey)),preferences()); }
        catch { /* No valid previous save. */ }
      }
      if (!restoreBackup(doc)) return;
      transferStatus(t.backupDone);
      if (!previous) return;
      modal(icon('check')+t.backupDone,`<div class="restore-body">
        <div>${line(t.level,fmt(+$('level').value))}${line(t.backupMatches,fmt(log.length))}</div>
        <p role="alert" id="restoreError"></p>
        <button type="button" id="finishImport" class="primary">${t.close}</button>
        <button type="button" id="undoImport" class="quiet">${t.backupUndo}</button></div>`);
      $('finishImport').onclick=()=>$('dialog').close();
      $('undoImport').onclick=()=>{ if (restoreBackup(previous)) transferStatus(t.backupReverted); };
    };
  }
  let importRequest=0;
  async function importData(event) {
    const request=++importRequest;
    const file=event.target.files?.[0];
    event.target.value='';
    if (!file) return;
    if (file.size>MedalBackup.MAX_BYTES) return transferStatus(t.backupLarge,true);
    let doc;
    try { doc=MedalBackup.parse(await file.text(),year); }
    catch (error) {
      if (request!==importRequest) return;
      const known=['backupNewer','backupSeason','backupLarge'];
      return transferStatus(known.includes(error.message)?t[error.message]:t.backupInvalid,true);
    }
    if (request!==importRequest || $('dialog').open) return;
    refreshDay();
    transferStatus();
    reviewBackup(doc);
  }
  function snapshot() {
    const {level,xp,weekXP} = readState();
    return {level,xp,weekXP};
  }
  function applyProgress(values) {
    for (const id of ['level','xp','weekXP']) $(id).value = id==='weekXP' ? weekBalance(values[id]) : values[id];
  }
  function canUndo(entry) {
    return today>=season.first && today<=season.last && entry && entry.week === MedalCalc.matchWeek().id && entry.current === current &&
      Object.entries(snapshot()).every(([key,v]) =>
        (key==='weekXP' ? weekBalance(entry.after[key]) : entry.after[key]) === v);
  }
  // The season selector also opens future plans. The playtime widget always
  // refers to the real reset window, independently of the plan's calendar.
  let paceRefresh=0;
  const weekStrips = new Map();
  let previewTime=null;
  function readLive(){
    try {
      const data=JSON.parse(localStorage.getItem(liveKey));
      if (data?.week===activeWeek.id && Number.isInteger(data.played) && data.played>=0 && data.played<=169*60 &&
          (data.xp===null || Number.isInteger(data.xp) && data.xp>=0 && data.xp<=MAX_WEEK_XP)) {
        live={week:data.week,played:data.played,xp:data.xp};
        if (inSeason()) $('weekXP').value=live.xp??0;
      } else if (!inSeason()) {
        const key=MedalSeason.select(String(today.slice(0,4)),Number(today.slice(0,4))).key;
        const real=JSON.parse(localStorage.getItem(key));
        if (real?.week===activeWeek.id) live.xp=weekBalance(real.weekXP)||null;
      }
    } catch { /* The season profile is a usable fallback. */ }
  }
  function saveLive(played,xp){
    live={week:activeWeek.id,played,xp};
    try { localStorage.setItem(liveKey,JSON.stringify(live));return true; }
    catch { return false; }
  }
  const paceLabel=(goal,c)=>{
    if (!goal.left) return c.done;
    if (goal.impossible) return t.impossible;
    return MedalFormat.duration(goal.daily,lang)+' · '+t.daily;
  };
  function refreshPace(now=Date.now()){
    paceRefresh=now+60000-now%60000;
    const c=MedalInsights.weekly[lang];
    for (const [box,{mode,bar}] of weekStrips) {
      if (!box.contains(bar)) { weekStrips.delete(box);continue; }
      const goal=MedalCalc.overloadGoal(mode,live.played,live.xp,now);
      const pct=bar.querySelector('.live-percent');
      pct.textContent=(goal.estimated?'≈ ':'')+goal.percent+'%';
      pct.title=goal.estimated?c.estimated:t.weekXP;
      bar.querySelector('progress').value=goal.percent;
      bar.querySelector('.live-needed').textContent=paceLabel(goal,c);
      bar.querySelector('.live-edit').textContent=live.played?c.edit:c.log;
      bar.classList.toggle('live-done',!goal.left);
      bar.classList.toggle('live-late',goal.impossible);
    }
    if ($('timeEntry') && $('dialog').open) previewTime?.();
  }
  function weeklyStrip(box,mode){
    const bar=document.createElement('button');
    bar.type='button';
    bar.className='live-pace';
    bar.setAttribute('aria-haspopup','dialog');
    bar.innerHTML='<span class="live-badge" dir="ltr">XP Overload <b class="live-percent"></b></span>'+
      '<progress aria-hidden="true" max="100"></progress><span class="live-needed" dir="auto"></span><span class="live-edit" dir="auto"></span>';
    bar.querySelector('.live-badge').prepend($('g-live').querySelector('img').cloneNode());
    bar.querySelector('.live-needed').dir=lang==='ar'?'rtl':'ltr';
    bar.onclick=()=>timeDialog(mode);
    box.querySelector('.pulse-grid').after(bar);
    weekStrips.set(box,{bar,mode});
    refreshPace();
  }
  function timeDialog(mode){
    refreshDay();flushBalance();
    const c=MedalInsights.weekly[lang], opened=activeWeek.id;
    const dir=lang==='ar'?'rtl':'ltr';
    const countdown=dateTime(activeWeek.next,{weekday:'short',day:'numeric',month:'short'});
    const previous=MedalCalc.matchWeek(activeWeek.next-8*86400000).next;
    const maxMinutes=Math.round((activeWeek.next-previous)/60000);
    const input=(id,label,max,value)=>'<label class="field"><span>'+label+'</span><span class="input"><input type="number" min="0" step="1" inputmode="numeric" id="'+id+'" max="'+max+'" value="'+value+'"></span></label>';
    modal(icon('bolt')+'XP Overload',`<form id="timeEntry" class="editor">
      <div class="pace-heading" dir="${dir}"><bdi dir="ltr">${modeName(mode)}</bdi> · ${c.week}</div>
      <section class="pace-summary" aria-live="polite">
        <span dir="${dir}">${c.daily}</span>
        <strong dir="${dir}" id="paceDaily"></strong>
        <div id="paceBalance" dir="ltr"></div>
        <progress id="paceMeter" aria-label="XP Overload" max="100"></progress>
        <div class="line"><span>${c.left}</span><b dir="${dir}" id="paceLeft"></b></div>
        <div class="line"><span>${t.nextReset}</span><b dir="${dir}">${countdown}</b></div>
      </section>
      <fieldset><legend dir="${dir}">${c.played}</legend>
        <div class="time-fields">${input('playedH',t.clockHours,169,Math.floor(live.played/60))}${input('playedM',t.clockMinutes,59,live.played%60)}</div>
      </fieldset>
      <div>${input('actualWeek',t.weekXP,MAX_WEEK_XP,live.xp??'')}
        <p class="pace-info" id="paceHint"></p>
        ${inSeason()?'':'<p class="pace-info">'+c.separate+'</p>'}
      </div>
      <p role="alert" id="paceWarning" hidden></p>
      <button type="submit" class="primary" id="saveTime">${icon('check')}${t.apply}</button>
    </form>`);
    const form=$('timeEntry'), actual=$('actualWeek');
    actual.placeholder=c.byTime;
    actual.setAttribute('aria-describedby','paceHint');
    const total=()=>+$('playedH').value*60 + +$('playedM').value;
    const xp=()=>actual.value===''?null:+actual.value;
    previewTime=()=>{
      const bad=!form.checkValidity() || total()>maxMinutes || ($('playedH').value==='' && $('playedM').value==='');
      $('saveTime').disabled=bad;
      $('paceWarning').hidden=!bad;
      form.querySelector('.pace-summary').hidden=bad;
      text('paceWarning',!actual.validity.valid?t.badWeek:t.badNumber+' '+numericRange(0,maxMinutes/60)+' '+t.clockHours+' · '+numericRange(0,59)+' '+t.clockMinutes);
      text('paceHint',xp()===null?c.estimate:c.actual);
      if (bad) return;
      const goal=MedalCalc.overloadGoal(mode,total(),xp());
      text('paceDaily',!goal.left?c.done:goal.impossible?t.impossible:MedalFormat.duration(goal.daily,lang));
      $('paceDaily').classList.toggle('late',goal.impossible);
      const left=MedalFormat.duration(goal.minutes,lang);
      const games=goal.matches ? (lang==='ar'?MedalFormat.arabicCount(goal.matches,'match'):lang==='en'?fmt(goal.matches)+(goal.matches===1?' match':' matches'):t.matches+' '+fmt(goal.matches)) : '';
      text('paceLeft',games?left+' · '+games:left);
      text('paceBalance',(goal.estimated?'≈ ':'')+fmt(MedalCalc.WEEK_CAP-goal.left)+' / '+fmt(MedalCalc.WEEK_CAP)+' XP · '+goal.percent+'%');
      $('paceMeter').value=goal.percent;
    };
    form.oninput=previewTime;
    form.onsubmit=e=>{
      e.preventDefault();
      if (refreshDay() || activeWeek.id!==opened || !$('dialog').open) return;
      previewTime();
      if ($('saveTime').disabled) return;
      const saved=saveLive(total(),xp());
      if (inSeason()) $('weekXP').value=live.xp??0;
      $('dialog').close();
      previewTime=null;
      if (inSeason()) update(true);
      refreshPace();
      document.dispatchEvent(new Event('playtimechange'));
      if (!saved) showSaveStatus(false);
    };
    previewTime();
    $('playedH').focus({preventScroll:true});
    $('playedH').select();
  }

  function showHistory() {
    const last = log[0];
    const list = log.map(entry => {
      const mode = MODES.find(m => m.key === entry.mode);
      const date = dateTime(entry.time, {day:'numeric',month:'long'});
      return '<li><span><bdi>' + modeName(mode) + '</bdi><small>' + date + ' · ' +
        (entry.estimated ? t.estimated : t.earnedNow) + '</small></span><b dir="ltr">+' + fmt(entry.amount) + ' XP</b></li>';
    }).join('');
    modal(icon('clock') + t.history, '<div class="editor history">' +
      (last ? (canUndo(last) ? '<button class="record" id="undoMatch">' + icon('reset') + t.undoMatch + '</button>'
        : '<p>' + t.changed + '</p>') + '<ul>' + list + '</ul>' : '<p>' + t.noneYet + '</p>') + '</div>');
    if ($('undoMatch')) $('undoMatch').onclick = () => {
      if (refreshDay() || !canUndo(last)) return;
      log.shift();
      applyProgress(last.before);
      $('dialog').close();
      update();
      text('lastChange', t.undone);
    };
  }
  function logDialog() {
    refreshDay();
    if (today<season.first || today>season.last) {
      modal(icon('info')+t.log,'<div class="help-body short"><p>'+t.onlyCurrent+'</p></div>');
      return;
    }
    const error = invalid(readState());
    if (error || +$('level').value === 40) {
      modal(icon('info')+t.log,'<div class="help-body short"><p>'+(error || t.maxRank)+'</p></div>');
      return;
    }
    const before = snapshot();
    const choices = MODES.filter(m => m.type !== 'hourly');
    const options = choices.map(m => '<option value="' + m.key + '">' + modeName(m) + '</option>').join('');
    const startRate = MedalCalc.weeklyProgress(before.weekXP).rate;
    const until = Math.max(0,MedalCalc.WEEK_CAP - before.weekXP);
    const resetAt = dateTime(activeWeek.next,{weekday:'short'});
    modal(icon('plus')+t.log,`<form id="entryForm" class="editor">
      <div class="profile-card">
        <p>${t.checkProfile}</p>
        ${line(t.level, '<bdi dir="ltr">'+before.level+' · '+fmt(before.xp)+' / '+fmt(MedalCalc.LEVEL)+' XP</bdi>')}
        ${line(t.weekXP, '<bdi dir="ltr">'+fmt(before.weekXP)+' XP · '+rateText(startRate)+'</bdi>')}
        ${until ? line(t.toLimit, '<bdi dir="ltr">'+fmt(until)+' XP</bdi>') : line(lang==='ru'?t.overLabel:'XP Overload',lang==='tr'?'%17,5':['ru','es','pt-BR','de','pl'].includes(lang)?'17,5%':'17.5%')}
        ${line(t.nextReset, '<bdi>'+resetAt+'</bdi>')}
      </div>
      <label class="field"><span>${t.mode}</span><select class="input" id="played" dir="ltr">${options}</select></label>
      <div class="period how"><button type="button" id="actual">${t.actual}</button><button type="button" id="estimated">${t.estimated}</button></div>
      <label class="field"><span id="entryLabel"></span>
        <span class="input" dir="ltr"><input type="number" min="1" required id="matchValue" inputmode="numeric"><span class="suffix" id="range"></span></span>
      </label>
      <p id="entryHelp"></p><div id="projection" aria-live="polite"></div>
      <button type="submit" class="primary" id="commit" disabled>${icon('check')}${t.addXP}</button>
    </form>`);
    $('played').value = selected().mode.type === 'hourly' ? DEFAULT_MODE : selected().mode.key;
    const input = $('matchValue');
    let estimated = false, amount, after;
    const getMode = () => choices.find(m => m.key === $('played').value);
    function previewMatch() {
      $('commit').disabled = true;
      after = null;
      if (!input.validity.valid) {
        text('projection', input.value ? t.badNumber + ' ' + numericRange(1,input.max) : '');
        return;
      }
      amount = estimated ? MedalCalc.nextXP({...getMode(), value:+input.value},before.weekXP) : +input.value;
      if (!amount) { text('projection', t.zeroXP); return; }
      if (!Number.isSafeInteger(before.weekXP+amount)) { text('projection', t.badWeek); return; }
      after = MedalCalc.recordMatch(before,amount);
      $('projection').innerHTML = line(t.earnedNow,'<bdi dir="ltr">'+(estimated?'≈ ':'')+'+'+fmt(amount)+' XP</bdi>') +
        line(t.progress,'<bdi dir="ltr">'+after.level+' · '+fmt(after.xp)+' / '+fmt(MedalCalc.LEVEL)+' XP</bdi>') +
        line(t.weekXP,'<bdi dir="ltr">'+fmt(after.weekXP)+' XP · '+rateText(MedalCalc.weeklyProgress(after.weekXP).rate)+'</bdi>') +
        (after.weekXP===MAX_WEEK_XP ? '<p dir="auto">'+t.weekMax+'</p>' : '') +
        (after.level === 40 ? '<p dir="auto">'+t.maxRank+'</p>' : '');
      $('commit').disabled = false;
    }
    function method(useScore) {
      estimated = useScore;
      const mode = getMode();
      pressed($('actual'), !estimated);
      pressed($('estimated'), estimated);
      text('entryLabel', !estimated ? t.amount : ({score:t.logScore,rounds:t.logRounds,armsLevel:t.logLevel})[mode.type]);
      text('entryHelp', estimated ? t.estimateNote : t.exactNote);
      input.max = estimated ? mode.max : MedalCalc.WEEK_CAP;
      input.value = '';
      text('range','1 – ' + fmt(+input.max));
      previewMatch();
    }
    $('actual').onclick = () => method(false);
    $('estimated').onclick = () => method(true);
    $('played').onchange = () => method(estimated);
    input.addEventListener('input',previewMatch);
    $('entryForm').addEventListener('submit',e => {
      e.preventDefault();
      if (refreshDay() || !after || $('commit').disabled || !$('dialog').open) return;
      previewMatch();
      if (!after) return;
      $('commit').disabled = true;
      const entry = {mode:getMode().key, amount, estimated, before, after, current, time:Date.now(), week:activeWeek.id};
      log.unshift(entry);
      applyProgress(after);
      const name = modeName(getMode());
      $('dialog').close();
      update(true);
      text('lastChange', after.level === 40 ? t.maxRank : name + ' · +' + fmt(amount) + ' XP');
      $('ring').scrollIntoView?.({behavior:reduced.matches ? 'instant' : 'smooth',block:'nearest'});
    });
    method(false);
  }

  let statusTimer;
  function resetOptions(open) {
    $('resetOptions').hidden = !open;
    $('reset').setAttribute('aria-expanded',String(open));
    $('clearHistory').checked = false;
    text('resetStatus','');
    if (open) $('applyReset').focus();
  }
  function reset(clearLog = false) {
    resetOptions(false);
    hideHint();
    if (clearLog) log = [];
    clearTimeout(weekTimer);
    weekTimer = null;
    today = localDay();
    start = defaults.start = seasonDate(today);
    autoDate = true;
    activeWeek = MedalCalc.matchWeek();
    if (inSeason()) saveLive(0,null);
    text('lastChange','');
    current = 0;
    target = 1;
    period = 'total';
    modes = modeDefaults();
    for (const [id, val] of Object.entries(defaults)) $(id).value = val;
    dateMenus('start');
    dateMenus('end');
    $('custom').checked = $('advanced').open = $('phaseDetails').open = false;
    $('missions').checked = true;
    preferredMode = DEFAULT_MODE;
    $('mode').value = preferredMode;
    clock(true);
    update();
    $('reset').focus({preventScroll:true});
    clearTimeout(statusTimer);
    text('resetStatus',clearLog ? t.resetAll : t.resetDone);
    statusTimer = setTimeout(() => text('resetStatus',''),3600);
  }

  function theme(light) {
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    pressed($('theme'),light);
    const label = light ? t.dark : t.light;
    $('theme').setAttribute('aria-label',label);
    $('theme').title = label;
    document.querySelector('meta[name="theme-color"]').content = light ? '#eae5dc' : '#0a0b0d';
  }

  all('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
  text('seasonYear',year);
  all('.date-year').forEach(el=>el.textContent=year);
  for (const option of MedalSeason.years) {
    const btn=document.createElement('button');
    btn.type='button';
    btn.textContent=option;
    pressed(btn,option===year);
    btn.onclick=()=>{
      if (option===year) return;
      flushBalance();
      savePending();
      if (invalid(readState())) { $('error').scrollIntoView({block:'center'}); return; }
      if (!canStore && !window.confirm(t.unsaved+' '+t.switchAnyway)) return;
      const url=new URL(location.href);
      url.searchParams.set('season',option);
      url.searchParams.set('view','full');
      url.searchParams.set('lang',lang);
      url.hash='';
      location.assign(url.href);
    };
    $('seasonChoices').append(btn);
  }
  makeChoices('current');
  makeChoices('target');
  loadProfile();
  readLive();
  baseProfile=profile();
  $('language').onchange = e => setLanguage(e.target.value);
  $('medalTab').onclick = () => changeTab(false);
  $('xpTab').onclick = () => changeTab(true);
  $('help').onclick = help;
  $('coffee').onclick = supportProject;
  $('exportData').onclick = exportData;
  $('importData').onclick = ()=>$('backupFile').click();
  $('backupFile').onchange = importData;
  // On narrow screens the floating cup may land on the last medal or a field.
  // Yield to controls underneath it, including after the layout changes height.
  const cup = $('coffee');
  let cupFrame;
  function placeCup() {
    if (cup.hidden || cupFrame) return;
    cupFrame = requestAnimationFrame(()=>{
      cupFrame = null;
      const rect = cup.getBoundingClientRect();
      const panel = document.documentElement.classList.contains('guide-mode') ? $('guided') : $('results').closest('.layout');
      let overlap = false;
      if (rect.left < Math.max(panel.getBoundingClientRect().right,document.querySelector('footer').getBoundingClientRect().right) && !document.querySelector('dialog[open]')) {
        const at = (x,y)=>document.elementsFromPoint(x,y).some(el=>
          el!==cup && !cup.contains(el) && el.closest('button, input, select, summary, label, a, #g-applied, .input, .log-actions, .switch, .table, .stats, .phase-details, .reset-card, .medals'));
        const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
        overlap = [[0,0],[-18,0],[0,-19],[0,19],[16,0]].some(([dx,dy])=>at(x+dx,y+dy));
      }
      cup.classList.toggle('yield-control',overlap);
      if (!overlap && !$('dialog').open) cup.classList.add('reveal');
    });
  }
  window.addEventListener('scroll',placeCup,{passive:true});
  window.addEventListener('resize',placeCup);
  $('dialog').addEventListener('close',placeCup);
  if (window.ResizeObserver) new ResizeObserver(placeCup).observe(document.body);
  setTimeout(()=>{cup.hidden=false;placeCup();},10000);
  $('switchTab').onclick = () => changeTab(!isXP);
  $('planFromTime').onclick = () => {
    changeTab(true);
    $('minutes').focus({preventScroll:true});
    $('timeBlock').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
  };
  $('ring').onclick = $('logMatch').onclick = logDialog;
  $('history').onclick = showHistory;
  $('missionLink').onclick = showMission;
  function resumePlanner() {
    syncProfile();
    resumeClock();
  }
  function flushProfile() {
    flushBalance();
    savePending();
  }
  window.addEventListener('storage',event=>{
    if (event.key === profileKey) syncProfile();
    if (event.key === liveKey && event.newValue && !weekTimer) {
      readLive();
      if ($('dialog').open && ($('timeEntry') || $('entryForm') || $('undoMatch'))) $('dialog').close();
      if (inSeason()) paint();
      refreshPace();
      document.dispatchEvent(new Event('playtimechange'));
    }
  });
  window.addEventListener('focus',resumePlanner);
  window.addEventListener('pageshow',resumePlanner);
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) flushProfile(); else resumePlanner();
  });
  window.addEventListener('pagehide',flushProfile);
  $('close').onclick = () => $('dialog').close();
  $('dialog').onclick = e => { if (e.target === $('dialog')) $('dialog').close(); };
  $('reset').onclick = () => log.length ? resetOptions($('resetOptions').hidden) : reset();
  $('applyReset').onclick = () => reset($('clearHistory').checked);
  $('cancelReset').onclick = () => { resetOptions(false); $('reset').focus(); };
  $('resetOptions').onkeydown = e => { if (e.key === 'Escape') $('cancelReset').click(); };
  try { theme(localStorage.getItem('medal.2026.theme') === 'light'); } catch { theme(false); }
  $('theme').onclick = () => {
    theme(document.documentElement.dataset.theme !== 'light');
    try { localStorage.setItem('medal.2026.theme',document.documentElement.dataset.theme); } catch {}
  };
  $('showPlan').onclick = () => {
    $('results').focus({ preventScroll: true });
    $('results').scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    if (!reduced.matches) $('overview').animate([{ borderColor: '#ffad42' }, { borderColor: '#2c313b' }], { duration: 950 });
  };
  // Pasted end-of-match totals may include English or Arabic thousands separators.
  const normalizeDigits = raw => raw.replace(/[٠-٩۰-۹]/g, n => String(n.charCodeAt(0) & 15));
  $('weekXP').addEventListener('paste', event => {
    const raw = event.clipboardData?.getData('text')?.trim();
    if (!raw) return;
    const digits = normalizeDigits(raw).replace(/[\u2066-\u2069]/g,'').trim().replace(/\s*XP$/i,'');
    if (digits.includes('.') && !['es','pt-BR','tr','de','pl'].includes(lang)) return;
    if (!/^(?:\d+|\d{1,3}(?:[,٬\s.]\d{3})+)$/.test(digits)) return;
    event.preventDefault();
    $('weekXP').value = digits.replace(/[,٬\s.]/g,'');
    $('weekXP').dispatchEvent(new Event('input',{bubbles:true}));
  });
  let weekTimer;
  all('.fields input').forEach(el => el.addEventListener('input', () => {
    text('lastChange','');
    if (el.id !== 'weekXP') {
      if (el.id === 'level' || el.id === 'xp') MedalFormat.boundIntegerInput(el);
      update(); return;
    }
    let normalized = normalizeDigits(el.value);
    if (/^\d+$/.test(normalized)) {
      normalized=normalized.replace(/^0+(?=\d)/,'');
      if (normalized.length>5 || +normalized>MAX_WEEK_XP) normalized=String(MAX_WEEK_XP);
    }
    if (normalized !== el.value) {
      const cursor = el.selectionStart;
      el.value = normalized;
      if (cursor !== null) el.setSelectionRange?.(cursor, cursor);
    }
    paintWeek(+el.value);
    meter.unlock();
    clearTimeout(weekTimer);
    weekTimer = setTimeout(() => { weekTimer = null; update(true); }, 320);
  }));
  function flushBalance() {
    if (!weekTimer) return;
    clearTimeout(weekTimer);
    weekTimer = null;
    update();
  }
  function finishBalance() {
    if (!$('weekXP').value) $('weekXP').value = '0';
    if (!weekTimer) return;
    clearTimeout(weekTimer);
    weekTimer = null;
    update(true);
  }
  $('weekXP').addEventListener('change', finishBalance);
  $('weekXP').addEventListener('blur',finishBalance);
  $('mode').onchange = update;
  $('editMode').onclick = () => editor(selected().mode);
  $('weeks').onclick = weeks;
  all('[data-step]').forEach(btn => btn.onclick = () => {
    $('level').value = Math.max(1, Math.min(40, (+$('level').value || 1) + +btn.dataset.step));
    update();
  });
  all('[data-period]').forEach(btn => btn.onclick = () => { period = btn.dataset.period; update(); });
  $('rows').onclick = e => {
    const row = e.target.closest('[data-index]');
    if (row) editor(results[+row.dataset.index].mode);
  };
  $('sparks').innerHTML = Array.from({ length: 22 }, (_, n) =>
    `<i style="left:${(n*37)%94+2}%;bottom:${(n*17)%57}%;animation-delay:-${(n*13)%16*.33}s;animation-duration:${3+n%4*.7}s"></i>`).join('');
  // A shared link survives reloads without changing the visitor's saved preference.
  setLanguage(preferredLanguage(), false);
  resumeClock();
  // Both views use a single profile. Only transfer fields that the guide edits.
  return {
    modal, supportProject, hints, weeklyStrip, timeDialog,
    dateMenus,
    forecastWeekXP,
    state(){
      refreshDay();flushBalance();
      return {...readState(),autoDate,weekXP:weekBalance(+$('weekXP').value),mode:preferredMode,modes:modes.map(m=>({...m}))};
    },
    apply(s,mode,openFull=true){
      refreshDay();flushBalance();
      current=s.current;target=s.target;preferredMode=mode.key;
      autoDate=s.autoDate;
      modes=modes.map(m=>m.key===mode.key ? {...m,value:mode.value,minutes:mode.minutes} : m);
      for(const key of ['level','xp','start','end','reward']) $(key).value=s[key];
      $('missions').checked=s.missions;
      $('mode').value=preferredMode;
      if (!openFull) {
        saveProfile();
        return;
      }
      period='total';
      dateMenus('start');dateMenus('end');
      changeTab(false);
    }
  };
})();
