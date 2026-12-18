/* The same calendar, weekly bonuses and complete matches drive all three views. */
const MedalInsights = (() => {
  'use strict';
  const calc = typeof module === 'object' ? require('./calculator') : MedalCalc;
  const labels = {
  "ar": [
    "هدف أول أسبوع لعب",
    "موعد الميدالية المتوقع",
    "خارج مدة الخطة",
    "مشاركة الخطة",
    "حفظ الصورة",
    "المتبقي",
    "اختَر تقديرًا أو أدخل متوسطك. ٨ جولات تقدير محافظ.",
    "نسخ النص",
    "تم النسخ",
    "جاهزة للاستلام",
    "تتضمن الصورة هذه التفاصيل فقط."
  ],
  "en": [
    "First active week",
    "Expected medal date",
    "Beyond plan dates",
    "Share plan",
    "Save image",
    "XP still needed",
    "Choose a preset or enter your average. 8 rounds is a conservative estimate.",
    "Copy text",
    "Copied",
    "Ready to claim",
    "Only these details appear in the image."
  ],
  "de": [
    "Erste Spielwoche",
    "Medaillenprognose",
    "Nach dem Zeitraum",
    "Plan teilen",
    "Bild speichern",
    "Fehlende XP",
    "Wähle einen Wert oder gib deinen Schnitt ein. 8 Runden sind vorsichtig geschätzt.",
    "Text kopieren",
    "Kopiert",
    "Abholbereit",
    "Nur diese Angaben stehen im Bild."
  ],
  "pl": [
    "Pierwszy tydzień gry",
    "Prognoza medalu",
    "Po terminie",
    "Udostępnij plan",
    "Zapisz obraz",
    "Brakujące XP",
    "Wybierz lub wpisz swoją średnią. 8 rund to ostrożny szacunek.",
    "Kopiuj tekst",
    "Skopiowano",
    "Do odebrania",
    "Obraz zawiera tylko te dane."
  ],
  "tr": [
    "İlk hafta hedefi",
    "Tahmini madalya tarihi",
    "Plan tarihinden sonra",
    "Planı paylaş",
    "Görseli kaydet",
    "Kalan XP",
    "Bir değer seç veya ortalamanı gir. 8 raunt temkinli bir tahmindir.",
    "Metni kopyala",
    "Kopyalandı",
    "Alınabilir",
    "Görselde yalnızca bu bilgiler var."
  ],
  "es": [
    "Objetivo de la primera semana",
    "Fecha estimada",
    "Fuera del plazo",
    "Compartir plan",
    "Guardar imagen",
    "XP pendientes",
    "Elige o escribe tu media. 8 rondas es una estimación prudente.",
    "Copiar texto",
    "Copiado",
    "Lista para recoger",
    "Solo estos datos aparecen en la imagen."
  ],
  "ru": [
    "Цель первой недели",
    "Прогноз медали",
    "За пределами плана",
    "Поделиться планом",
    "Сохранить",
    "Осталось XP",
    "Выберите или введите среднее. 8 раундов — осторожная оценка.",
    "Копировать текст",
    "Скопировано",
    "Можно получить",
    "На картинке только эти данные."
  ],
  "pt-BR": [
    "Meta da primeira semana",
    "Previsão da medalha",
    "Fora do prazo",
    "Compartilhar plano",
    "Salvar imagem",
    "XP restante",
    "Escolha ou digite sua média. 8 rodadas é uma estimativa conservadora.",
    "Copiar texto",
    "Copiado",
    "Pronta para resgate",
    "A imagem contém apenas estes dados."
  ]
};
  function outcome(cal,plan,tier) {
    const required=tier*calc.MEDAL-cal.ownedXP;
    if(required<=0)return {date:'ready',deficit:0};
    if(plan.impossible)return {date:null,deficit:null};
    const stops=calc.milestones(cal,plan);
    const date=stops.find(item=>item.tier===tier)?.date || null;
    const next=stops.find(item=>item.tier<tier && item.tier*calc.MEDAL>cal.ownedXP);
    return {date,deficit:Math.max(0,required-plan.earned),next};
  }
  const node=(tag,content,cls)=>{
    const el=document.createElement(tag);
    if(content!=null) el.textContent=content;
    if(cls) el.className=cls;
    return el;
  };
  const button=(label,action)=>{
    const el=node('button',label);el.type='button';el.onclick=action;return el;
  };
  function presets(mode,input,lang) {
    const box=document.getElementById('roundPresets');
    box.hidden=!['competitive','premier'].includes(mode.key);
    box.replaceChildren();
    if(box.hidden)return;
    const note=node('small',labels[lang][6]);note.dir=lang==='ar'?'rtl':'ltr';
    const sync=()=>box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+input.value===+b.textContent));
    input.oninput=sync;
    for(const n of [7,8,10,13]) box.append(button(String(n),()=>{
      input.value=n;input.dispatchEvent(new Event('input',{bubbles:true}));
    }));
    box.append(note);sync();
  }
  function overload(cal,week){
    const offset=cal.weeks[0].day===Date.parse(week.start+"T00:00Z")/86400000?cal.weeks[0].used:0;
    const projected=Math.floor(week.xp+offset+1e-7);
    return Math.min(100,Math.floor(projected*100/calc.WEEK_CAP));
  }
  function render(box,cal,plan,tier,lang,fixed=null) {
    const l=labels[lang], t=strings[lang], dir=lang==='ar'?'rtl':'ltr';
    const num=n=>MedalFormat.number(n,lang), time=n=>MedalFormat.duration(n,lang);
    const format=new Intl.DateTimeFormat(lang,{month:'short',day:'numeric',numberingSystem:'latn',timeZone:'UTC'});
    const day=s=>format.format(new Date(s+'T00:00Z'));
    const first=plan.schedule[0], week=plan.schedule.find(w=>w.count)||first, mode=plan.mode;
    const modeName=mode.type==='hourly'?t.customName:t.modeNames?.[mode.key]||mode.name;
    const title=t.medals[tier],year=week.start.slice(0,4);
    const grid=node('div',null,'pulse-grid');
    const actions=node('div',null,'pulse-actions');
    const section=(name,main,line)=>{
      const col=node('div');col.dir=dir;
      col.append(node('span',name),node('strong',main),node('small',line));grid.append(col);
      return col;
    };
    const dateRange=week.start===week.end?day(week.start):day(week.start)+' – '+day(week.end);
    const rounds=mode.type==='rounds' ? t.rounds+' · '+num(mode.value) : '';
    const amount=mode.type==='hourly'?time(week.minutes):[lang==='ar'?MedalFormat.arabicCount(week.count,'match'):lang==='en'?num(week.count)+(week.count===1?' match':' matches'):t.matches+' '+num(week.count),time(week.minutes)].join(' · ');
    const xp='\u2066'+num(Math.floor(week.xp+1e-7))+' XP\u2069'+(week.mission?' + \u2066'+num(week.mission)+' XP\u2069 ('+t.tasks+')':'');
    const ready=cal.ownedXP>=tier*calc.MEDAL;
    const goal=section(l[0],ready?l[9]:plan.impossible?t.impossible:amount,ready||plan.impossible?title:dateRange);
    if(!ready&&!plan.impossible){
      goal.append(node('small',xp));
      const bar=node('div',null,'pulse-goal'),meter=node('progress');
      bar.dir='ltr';meter.max=100;meter.value=overload(cal,week);meter.setAttribute('aria-label','XP Overload');
      const hint=button('?',null);hint.className='ask';hint.dataset.hint='threshold';
      bar.append(meter,node('small',meter.value+'% · XP Overload'),hint);goal.append(bar);
    }
    // Do not turn a rounded daily label back into a budget. One lost match
    // at a weekly boundary can change the date and multiplier.
    const {date,deficit,next}=outcome(cal,plan,tier);
    const daily=plan.minutes/cal.days;
    const perDay=fixed===null?t.perDayNeed:t.playtime;
    const average=time(fixed??daily);
    const eta=ready?l[9]:plan.impossible?t.impossible:date?day(date):l[2];
    const missing='\u2066'+num(deficit)+' XP\u2069';
    const details=plan.impossible?t.end+' · '+day(plan.schedule.at(-1).end)
      :ready?t.levelShort+' 40'
      :date?perDay+' · '+average:l[5]+' · '+missing;
    const arrival=section(l[1]+' · '+title,eta,details);
    const result=arrival.querySelector('strong');
    result.setAttribute('aria-live','polite');
    if (date && !ready) result.dataset.date=date;
    if(!ready && !plan.impossible){
      const totals=next ? t.nextMedal+' · '+t.medals[next.tier]+' · '+day(next.date)
        :mode.type==='hourly'?t.hoursSum+' · '+time(plan.minutes)
        :[lang==='ar'?MedalFormat.arabicCount(plan.count,'match'):lang==='en'?num(plan.count)+(plan.count===1?' match':' matches'):t.matches+' · '+num(plan.count),time(plan.minutes)].join(' · ');
      arrival.append(node('small',totals));
    }
    const explain=button('?',null);
    explain.className='ask';explain.dataset.hint='arrival';
    const heading=arrival.querySelector('span');
    heading.className='arrival-label';heading.append(explain);
    const share=button(l[3],()=>sharePlan(lang,year,tier,modeName,[
      [t.dateRange,day(first.start)+' – '+day(plan.schedule.at(-1).end)],
      [perDay,ready?'—':plan.impossible?t.impossible:average],
      [l[0],ready?l[9]:plan.impossible?t.impossible:amount],
      [l[1],eta],
      !date&&deficit&&!plan.impossible?[l[5],missing]:[t.hoursSum,time(plan.minutes)]
    ]));

    share.className='share-plan';
    const support=button(t.coffeeTitle,()=>medalPlanner.supportProject());support.className='support-plan';
    actions.append(share,support);
    if(rounds&&!ready) {
      const note=node('small',rounds,'pulse-rate');note.dir=dir;
      actions.prepend(note);
    }
    box.replaceChildren(grid,actions);
  }
  // The card is built from visible aggregates. No profile data, URLs with state,
  // backups or match identifiers are handed to the system share sheet.
  async function sharePlan(lang,year,tier,mode,rows) {
    const l=labels[lang],t=strings[lang],rtl=lang==='ar';
    const caption=t.medals[tier]+'  /  '+mode+'  /  '+year;
    const url = 'https://lvlcs2.com/?season=' + year + '&lang=' + lang;
    const summary=['LVL CS2',caption,...rows.map(r=>r.join(' · ')),url].join('\n');
    medalPlanner.modal(l[3],'<div class="share-card"></div>');
    const panel=document.querySelector('#modalBody .share-card');
    const canvas=node('canvas');canvas.width=1080;canvas.height=930;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',summary);
    const ctx=canvas.getContext('2d');
    const bg=ctx.createLinearGradient(0,0,1080,930);
    bg.addColorStop(0,'#1f2c36');bg.addColorStop(.56,'#101319');bg.addColorStop(1,'#2c2319');
    ctx.fillStyle=bg;ctx.fillRect(0,0,1080,930);
    const draw=(text,x,y,size,color,width,align='left',direction='ltr')=>{
      ctx.fillStyle=color;ctx.textAlign=align;ctx.direction=direction;
      ctx.font='bold '+size+'px Calibri, "Noto Sans Arabic", Arial, sans-serif';
      ctx.fillText(text,x,y,width);
    };
    const logo=document.querySelector('.brand svg').cloneNode(true);
    logo.setAttribute('xmlns','http://www.w3.org/2000/svg');logo.setAttribute('fill','#fff');
    const mark=new Image();mark.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(logo.outerHTML);
    try{await mark.decode();ctx.drawImage(mark,70,60,292,55);}catch{draw('LVL CS2',70,108,58,'#8ad9fa',350);}
    draw(caption,70,194,48,'#f5d499',715,'left',rtl?'rtl':'ltr');
    rows.forEach(([k,v],i)=>{
      const y=309+i*106;
      ctx.fillStyle='#ffffff21';ctx.fillRect(70,y-65,940,2);
      draw(k,70,y,34,'#b8c7d4',410,'left',rtl?'rtl':'ltr');
      draw(v,1010,y,43,i===3?'#8ad9fa':'#fff',493,'right',rtl?'rtl':'ltr');
    });
    draw('LVLCS2.COM',70,867,37,'#e8c079',400);
    draw(t.planTitle,1010,867,34,'#e3e6ea',460,'right',rtl?'rtl':'ltr');
    const actions=node('div',null,'pulse-actions');
    const copy=button(l[7],async()=>{
      try{await navigator.clipboard.writeText(summary);copy.textContent=l[8];}
      catch{const area=node('textarea');area.readOnly=true;area.value=summary;area.dir=rtl?'rtl':'ltr';panel.append(area);area.select();}
    });
    actions.append(copy);
    panel.append(canvas,node('small',l[10]),actions);
    const img=new Image(); img.src=globalThis.GuidedMedals[tier];
    try{await img.decode();const scale=212/Math.max(img.naturalWidth,img.naturalHeight);const w=scale*img.naturalWidth,h=scale*img.naturalHeight;ctx.drawImage(img,911-w/2,120-h/2,w,h);}catch{}
    if(!panel.isConnected)return;
    const filename='LVL-CS2-'+year+'-plan.png';
    try {
      const url=canvas.toDataURL('image/png');
      const save=node('a',l[4]);save.href=url;save.download=filename;actions.prepend(save);
      if(navigator.canShare&&navigator.share)canvas.toBlob(blob=>{
        if(!blob)return;
        const files=[new File([blob],filename,{type:'image/png'})];
        if(navigator.canShare({files}))actions.prepend(button(l[3],async()=>{
          try{await navigator.share({files});}catch(e){if(e.name!=='AbortError')save.focus();}
        }));
      });
    }catch{ copy.focus(); }
  }
  return {render,presets,outcome,labels,overload};
})();
if (typeof module==='object') module.exports=MedalInsights;
