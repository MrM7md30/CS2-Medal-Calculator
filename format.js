'use strict';

// Keep the interface layout independent of text direction. Each time value is
// a complete phrase in the active language or an explicitly labelled H:MM cell.
(function(root) {
  const seasons = typeof module==='object' && module.exports ? require('./season') : root.MedalSeason;

  const enNumbers = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const trNumbers = new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
  const number = (n,lang) => (lang==='tr' ? trNumbers : enNumbers).format(n);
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
    if (minutes > 0 && total === 0) return lang==='ar' ? 'أقل من دقيقة' : lang==='tr' ? '< 1 dk' : '< 1 min';
    const h = Math.floor(total/60), m = total%60;
    if (lang==='ar') {
      const hours = h ? arabicCount(h,'hour',grammaticalCase) : '';
      const mins = m || !h ? arabicCount(m,'minute',grammaticalCase) : '';
      return [hours,mins].filter(Boolean).join(' و');
    }
    return [h ? number(h,lang)+(lang==='tr'?' sa':' h') : '',
      m || !h ? m+(lang==='tr'?' dk':' min') : ''].filter(Boolean).join(' ');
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
        : key==='hour' ? (lang==='tr'?'sa':'h') : (lang==='tr'?'dk':'min');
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
  const api = {number,arabicCount,duration,durationHTML,compactTime,splitTime,countdown,lastDay,localDay,seasonDate,localTime};
  if (typeof module==='object' && module.exports) module.exports = api;
  else root.MedalFormat=api;
})(globalThis);
