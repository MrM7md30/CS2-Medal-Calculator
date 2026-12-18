'use strict';

// Keep the interface layout independent of text direction. Each time value is
// a complete phrase in the active language or an explicitly labelled H:MM cell.
(function(root) {
  const seasons = typeof module==='object' && module.exports ? require('./season') : root.MedalSeason;

  const enNumbers = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const trNumbers = new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
  const ruNumbers = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
  const numbers = {de:new Intl.NumberFormat("de-DE",{maximumFractionDigits:2}),pl:new Intl.NumberFormat("pl-PL",{maximumFractionDigits:2}),en:enNumbers,tr:trNumbers,ru:ruNumbers,es:new Intl.NumberFormat('es-ES', {useGrouping:'always',maximumFractionDigits:2}),'pt-BR':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2})};
  const number = (n,lang) => (numbers[lang]||enNumbers).format(n);
  // The ordinary quantity formatter rounds to two decimals and would lose precision.
  const multiplier = (n,lang) => String(n).replace('.', ['tr','es','ru','pt-BR','de','pl'].includes(lang) ? ',' : '.') + '×';
  const ruPlural = new Intl.PluralRules('ru-RU');
  const ruForms = { day:{one:'день',few:'дня',many:'дней',other:'дня'}, match:{one:'матч',few:'матча',many:'матчей',other:'матча'} };
  const russianCount = (n,unit) => number(n,'ru')+' '+ruForms[unit][ruPlural.select(n)];
  const two = n => String(n).padStart(2,'0');
  const forms = {
    hour:['ساعة','ساعتان','ساعات'],
    minute:['دقيقة','دقيقتان','دقائق'],
    day:['يوم','يومان','أيام'],
    match:['مباراة','مباراتان','مباريات']
  };
  function arabicCount(n,unit,grammaticalCase='nominative') {
    const [singular,dual,plural] = forms[unit];
    if (n === 1) return singular + (unit === 'day' ? ' واحد' : ' واحدة');
    // Standalone labels are nominative. Direct objects use the oblique dual.
    if (n === 2) return grammaticalCase==='oblique' ? dual.replace(/ان$/,'ين') : dual;
    return number(n)+' '+(n>=3 && n<=10 ? plural : singular);
  }
  function duration(minutes,lang,grammaticalCase='nominative') {
    const total = Math.round(minutes);
    if (minutes > 0 && total === 0) return lang==='ar' ? 'أقل من دقيقة' : lang==='tr' ? '< 1 dk' : lang==='ru' ? 'меньше минуты' : lang==='es' ? 'menos de 1 min' : lang==='pt-BR' ? 'menos de 1 min' : '< 1 min';
    const h = Math.floor(total/60), m = total%60;
    if (lang==='ar') {
      const hours = h ? arabicCount(h,'hour',grammaticalCase) : '';
      const mins = m || !h ? arabicCount(m,'minute',grammaticalCase) : '';
      return [hours,mins].filter(Boolean).join(' و');
    }
    return [h ? number(h,lang)+(lang==='tr'?' sa':lang==='ru'?' ч':' h') : '',
      m || !h ? m+(lang==='tr'?' dk':lang==='ru'?' мин':' min') : ''].filter(Boolean).join(' ');
  }
  // Units and digits are independent flex items. Browser bidi resolution can
  // otherwise put the minute count next to the hour label in an LTR layout.
  function durationHTML(minutes,lang) {
    const ar=lang==='ar', dir=ar?'rtl':'ltr';
    const total=Math.round(minutes), h=Math.floor(total/60), m=total%60;
    const label=duration(minutes,lang).replaceAll('&','&amp;')
      .replaceAll('<','&lt;').replaceAll('>','&gt;')
      .replaceAll('"','&quot;').replaceAll("'",'&#39;');
    if (minutes>0 && !total) return '<span dir="'+dir+'">'+label+'</span>';
    const part=(amount,key) => {
      const unit=ar ? forms[key][amount>=3 && amount<=10 ? 2 : 0]
        : key==='hour' ? (lang==='tr'?'sa':lang==='ru'?'ч':'h') : (lang==='tr'?'dk':lang==='ru'?'мин':'min');
      return `<span class="measure" dir="${dir}"><bdi dir="ltr">${number(amount,lang)}</bdi> <span>${unit}</span></span>`;
    };
    const parts=[];
    if (h) parts.push(part(h,'hour'));
    if (m || !h) parts.push(part(m,'minute'));
    return `<span class="duration" dir="${dir}" aria-label="${label}">${parts.join(' ')}</span>`;
  }
  function compactTime(minutes) {
    if (minutes > 0 && minutes < .5) return '< 0:01';
    const total=Math.round(minutes);
    return number(Math.floor(total/60))+':'+two(total%60);
  }
  function splitTime(minutes,reduced) {
    const total = Math.round(minutes);
    const after = Math.min(total,Math.max(0,Math.round(reduced)));
    return {total, before:total-after, after};
  }
  function countdown(next,now=Date.now()) {
    const seconds = Math.max(0,Math.ceil((next-now)/1000));
    return [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(two);
  }
  function lastDay(next,now=Date.now()) {
    const left=next-now;
    return left>0 && left<=86400000;
  }
  function localDay(now=new Date()) {
    return [now.getFullYear(), two(now.getMonth()+1), two(now.getDate())].join('-');
  }
  function seasonDate(today, year = seasons.active?.year ?? seasons.years[0]) {
    return seasons.clamp(today,year);
  }
  function localTime(stamp,lang,options={}) {
    return new Intl.DateTimeFormat(lang==='ar'?'ar-EG':lang,{
      calendar:'gregory',numberingSystem:'latn',hourCycle:'h23',hour:'2-digit',minute:'2-digit',...options
    }).format(new Date(stamp));
  }
  // The HTML min/max stop form submission; normalize typed or pasted values too.
  function boundIntegerInput(el) {
    if (!el.value) return; // Allow clearing the field while editing.
    const n=el.valueAsNumber;
    if (!Number.isFinite(n)) return;
    const bounded=Math.min(+el.max,Math.max(+el.min,Math.trunc(n)));
    if (el.value!==String(bounded)) el.value=String(bounded);
  }
  function totalHours(minutes,lang,unit) {
    const fmt=new Intl.NumberFormat(lang==='ar'?'en':lang);
    return (minutes>0 && minutes<60 ? '< '+fmt.format(1) : fmt.format(Math.round(minutes/60)))+' '+unit;
  }
  function modeOptions(select,entries,unranked,custom) {
    const doc=select.ownerDocument;
    const rank=new Set(['premier','competitive','wingman','rush']);
    const rest=doc.createElement('optgroup');
    rest.label=unranked;
    rest.className='mode-unranked';
    const extra=doc.createElement('optgroup');
    extra.label=custom;
    const children=[];
    for(const [key,label] of entries){
      const option=doc.createElement('option');
      option.value=key;option.textContent=label;
      if(rank.has(key)) children.push(option);
      else (key==='custom'?extra:rest).append(option);
    }
    select.classList.add('mode-picker');
    select.replaceChildren(...children,...[rest,extra].filter(g=>g.childElementCount));
  }
  const api = {multiplier,totalHours,modeOptions,boundIntegerInput,number,arabicCount,russianCount,duration,durationHTML,compactTime,splitTime,countdown,lastDay,localDay,seasonDate,localTime};
  if (typeof module==='object' && module.exports) module.exports = api;
  else root.MedalFormat=api;
})(globalThis);
