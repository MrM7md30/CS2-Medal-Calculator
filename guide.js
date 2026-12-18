(() => {
'use strict';
const words={
  "ar": {
    "full": "الحاسبة الكاملة",
    "title": "خطّط لميدالية الخدمة",
    "lead": "اختر ميداليتك وحدّد موعد الوصول إليها لمعرفة كم تحتاج إلى اللعب يوميًا.",
    "q1": "ما مستواك الحالي؟",
    "level": "المستوى في CS2",
    "owned": "ميداليتك الحالية",
    "xp": "خبرة المستوى (⁦0–4,999⁩)",
    "medalHint": "اختر ميدالية لمعاينتها",
    "pink": "تحتاج الميدالية الوردية إلى لعب أكثر. احسب خطتك لمعرفة الوقت المطلوب.",
    "red": "الحمراء أعلى فئة من الميداليات. احسب خطتك لمعرفة ما إذا كان الوقت يكفي.",
    "q2": "أيّ ميدالية تريد الحصول عليها؟",
    "q3": "متى تبدأ اللعب ومتى تنتهي؟",
    "start": "تاريخ البدء",
    "today": "ابدأ من اليوم",
    "badDate": "يجب أن يكون تاريخ الهدف في يوم البدء أو بعده.",
    "badTarget": "اختر الميدالية التي تريدها.",
    "date": "تاريخ الهدف",
    "advanced": "خيارات اللعب",
    "rounds": "متوسط الجولات التي تفوز بها في المباراة",
    "score": "متوسط نقاطك في المباراة",
    "armsLevel": "متوسط مستواك في نهاية المباراة",
    "matchLength": "متوسط مدة المباراة (بالدقائق)",
    "mode": "طور اللعب",
    "result": "خطتك اليومية",
    "details": "عرض التفاصيل",
    "calc": "احسب خطتي",
    "daily": "{time} يوميًا تقريبًا",
    "impossible": "الوقت لا يكفي لبلوغ هدفك",
    "short": "اختر تاريخًا أبعد أو ميدالية أقرب.",
    "note": "طور ⁦{mode}⁩ من {start} إلى {date}.",
    "time": "إجمالي وقت اللعب",
    "matches": "عدد المباريات",
    "need": "الخبرة المطلوبة من المباريات",
    "bad": "تحقّق من القيمة في الحقل المحدّد قبل المتابعة."
  },
  "en": {
    "full": "Full calculator",
    "title": "Plan your Service Medal",
    "lead": "Choose a medal and a deadline to see how much to play each day.",
    "q1": "What is your current level?",
    "level": "CS2 level",
    "owned": "Current medal",
    "xp": "Current XP (0–4,999)",
    "medalHint": "Select a medal to preview it",
    "pink": "Pink is an advanced target and takes more playtime. Calculate your plan to see the estimate.",
    "red": "Red is the highest tier and takes substantial playtime. Calculate to see whether your dates allow it.",
    "q2": "Which medal are you aiming for?",
    "q3": "When do you plan to play?",
    "start": "Start date",
    "today": "Start today",
    "badDate": "Choose an end date on or after your start date.",
    "badTarget": "Choose your target medal.",
    "date": "Target date",
    "advanced": "Play options",
    "rounds": "Average rounds won per match",
    "score": "Average score per match",
    "armsLevel": "Average level at the end of a match",
    "matchLength": "Average match length (minutes)",
    "mode": "Game mode",
    "result": "Your daily plan",
    "details": "Show details",
    "calc": "Calculate my plan",
    "daily": "About {time} a day",
    "impossible": "Not enough time for this target",
    "short": "Choose a later date or a lower medal tier.",
    "note": "Playing {mode} from {start} to {date}.",
    "time": "Total play time",
    "matches": "Matches",
    "need": "XP needed from matches",
    "bad": "Check the highlighted field before continuing."
  },
  "tr": {
    "full": "Tam hesaplayıcı",
    "title": "Hizmet madalyanı planla",
    "lead": "Madalyanı ve hedef tarihini seç, günde ne kadar oynaman gerektiğini gör.",
    "q1": "Şu anki seviyen nedir?",
    "level": "CS2 seviyesi",
    "owned": "Mevcut madalyan",
    "xp": "Bu seviyedeki XP (0–4.999)",
    "medalHint": "Önizleme için bir madalya seç",
    "pink": "Pembe ileri bir hedeftir ve daha fazla oyun süresi gerektirir. Süreyi görmek için planını hesapla.",
    "red": "Kırmızı en yüksek seviyedir ve çok uzun oyun süresi gerektirir. Seçtiğin tarihler yeterli mi, hesaplayarak gör.",
    "q2": "Hangi madalyayı hedefliyorsun?",
    "q3": "Ne zaman başlayıp bitirmek istiyorsun?",
    "start": "Başlangıç tarihi",
    "today": "Bugün başla",
    "badDate": "Bitiş tarihi başlangıç tarihinden önce olamaz.",
    "badTarget": "Hedef madalyanı seç.",
    "date": "Hedef tarih",
    "advanced": "Oyun seçenekleri",
    "rounds": "Maç başına kazanılan ortalama raunt sayısı",
    "score": "Maç başına ortalama puan",
    "armsLevel": "Maç sonundaki ortalama seviye",
    "matchLength": "Ortalama maç süresi (dakika)",
    "mode": "Oyun modu",
    "result": "Günlük planın",
    "details": "Ayrıntıları göster",
    "calc": "Planımı hesapla",
    "daily": "Günde yaklaşık {time}",
    "impossible": "Bu hedef için süre yeterli değil",
    "short": "Daha ileri bir tarih veya daha yakın bir madalya dene.",
    "note": "{start} ile {date} arasında {mode} için tahmini süre.",
    "time": "Toplam oyun süresi",
    "matches": "Maç sayısı",
    "need": "Maçlardan gereken XP",
    "bad": "Devam etmek için işaretli alanı kontrol et."
  },
  "ru": {
    "full": "Полный калькулятор",
    "title": "План получения медали за службу",
    "lead": "Укажите уровень, выберите медаль и даты, чтобы узнать, сколько нужно играть.",
    "q1": "Какой у вас уровень?",
    "level": "Уровень в CS2",
    "owned": "Текущая медаль",
    "xp": "Опыт на этом уровне (0–4 999 XP)",
    "medalHint": "Выберите медаль для предпросмотра",
    "pink": "Это сложная цель: потребуется больше времени на игру. Рассчитайте план, чтобы узнать, сколько именно.",
    "red": "Это медаль высшей ступени. На неё потребуется очень много времени. Рассчитайте план, чтобы узнать, хватит ли времени.",
    "q2": "Какую медаль вы хотите получить?",
    "q3": "Когда вы планируете играть?",
    "start": "Дата начала",
    "today": "Начать сегодня",
    "badDate": "Дата цели не может быть раньше даты начала.",
    "badTarget": "Выберите медаль, которую хотите получить.",
    "date": "Дата цели",
    "advanced": "Настройки игры",
    "rounds": "В среднем выигранных раундов за матч",
    "score": "Среднее число очков за матч",
    "armsLevel": "Средний уровень в конце матча",
    "matchLength": "Средняя длительность матча (мин)",
    "mode": "Режим игры",
    "result": "Ваш план на день",
    "details": "Показать подробности",
    "calc": "Рассчитать план",
    "daily": "Примерно {time} в день",
    "impossible": "Этой цели не достичь в срок",
    "short": "Выберите более позднюю дату или медаль попроще.",
    "note": "Расчёт для режима «{mode}» с {start} по {date}.",
    "time": "Общее время игры",
    "matches": "Число матчей",
    "need": "Нужно опыта за матчи",
    "bad": "Проверьте выделенное поле."
  },
  "es": {
    "full": "Calculadora completa",
    "title": "Planifica tu medalla de servicio",
    "lead": "Elige tu nivel, medalla y fechas para saber cuánto necesitas jugar.",
    "q1": "¿Cuál es tu nivel actual?",
    "level": "Nivel en CS2",
    "owned": "Medalla actual",
    "xp": "XP del nivel actual (0–4.999)",
    "medalHint": "Elige una medalla para verla",
    "pink": "Esta medalla es un objetivo avanzado. Calcula el plan para estimar el tiempo necesario.",
    "red": "Esta medalla es la categoría más alta. Calcula el plan para saber si te da tiempo.",
    "q2": "¿Qué medalla quieres conseguir?",
    "q3": "¿Cuándo empiezas y cuál es tu fecha límite?",
    "start": "Fecha de inicio",
    "today": "Empezar hoy",
    "badDate": "La fecha objetivo no puede ser anterior a la de inicio.",
    "badTarget": "Elige la medalla que quieres conseguir.",
    "date": "Fecha objetivo",
    "advanced": "Opciones de juego",
    "rounds": "Rondas ganadas por partida (media)",
    "score": "Puntos por partida (media)",
    "armsLevel": "Nivel al final de la partida (media)",
    "matchLength": "Duración media de la partida (minutos)",
    "mode": "Modo de juego",
    "result": "Tu plan diario",
    "details": "Ver detalles",
    "calc": "Calcular mi plan",
    "daily": "Unos {time} al día",
    "impossible": "No hay tiempo suficiente para el objetivo",
    "short": "Prueba con una fecha posterior o una medalla más asequible.",
    "note": "Estimación para {mode} del {start} al {date}.",
    "time": "Tiempo total de juego",
    "matches": "Partidas",
    "need": "XP necesarios en partidas",
    "bad": "Revisa el campo marcado para continuar."
  },
  "pt-BR": {
    "full": "Calculadora completa",
    "title": "Planeje sua medalha de serviço",
    "lead": "Escolha seu nível, sua medalha e as datas para saber quanto precisa jogar.",
    "q1": "Qual é o seu nível atual?",
    "level": "Nível no CS2",
    "owned": "Medalha atual",
    "xp": "XP no nível atual (0–4.999)",
    "medalHint": "Escolha uma medalha para ver a prévia",
    "pink": "Esta medalha é uma meta avançada. Calcule o plano para estimar o tempo necessário.",
    "red": "Esta medalha é da categoria mais alta. Calcule o plano para saber se o tempo é suficiente.",
    "q2": "Qual medalha você quer conquistar?",
    "q3": "Quando você pretende jogar?",
    "start": "Data de início",
    "today": "Começar hoje",
    "badDate": "A data prevista deve ser igual ou posterior à data de início.",
    "badTarget": "Escolha a medalha que você quer conquistar.",
    "date": "Data prevista",
    "advanced": "Opções de jogo",
    "rounds": "Média de rodadas vencidas por partida",
    "score": "Pontuação média por partida",
    "armsLevel": "Nível médio no fim da partida",
    "matchLength": "Duração média da partida (minutos)",
    "mode": "Modo de jogo",
    "result": "Seu plano diário",
    "details": "Ver detalhes",
    "calc": "Calcular meu plano",
    "daily": "Cerca de {time} por dia",
    "impossible": "Tempo insuficiente para a meta",
    "short": "Experimente uma data posterior ou uma medalha mais fácil.",
    "note": "Estimativa para {mode}, de {start} a {date}.",
    "time": "Tempo total de jogo",
    "matches": "Partidas",
    "need": "XP necessário em partidas",
    "bad": "Confira o campo destacado para continuar."
  },
  "de": {
    "full": "Vollständiger Rechner",
    "title": "Plane deine Dienstmedaille",
    "lead": "Wähle Medaille und Termin für deinen täglichen Zeitbedarf.",
    "q1": "Auf welcher Stufe bist du?",
    "level": "CS2-Stufe",
    "owned": "Aktuelle Medaille",
    "xp": "Aktuelle XP (0–4.999)",
    "medalHint": "Wähle eine Medaille zur Vorschau",
    "pink": "Rosa erfordert viel Zeit. Lass deinen Plan berechnen.",
    "red": "Rot ist die höchste Stufe. Prüfe, ob deine Zeit ausreicht.",
    "q2": "Welche Medaille ist dein Ziel?",
    "q3": "Wann möchtest du spielen?",
    "start": "Startdatum",
    "today": "Heute starten",
    "badDate": "Das Ende darf nicht vor dem Start liegen.",
    "badTarget": "Wähle eine Zielmedaille.",
    "date": "Zieldatum",
    "advanced": "Spieloptionen",
    "rounds": "Ø gewonnene Runden pro Spiel",
    "score": "Ø Punkte pro Spiel",
    "armsLevel": "Ø Stufe bei Spielende",
    "matchLength": "Ø Spieldauer in Minuten",
    "mode": "Spielmodus",
    "result": "Dein Tagesplan",
    "details": "Details anzeigen",
    "calc": "Plan berechnen",
    "daily": "Etwa {time} pro Tag",
    "impossible": "Für dieses Ziel fehlt die Zeit",
    "short": "Wähle einen späteren Termin oder eine niedrigere Medaille.",
    "note": "{mode} vom {start} bis {date}.",
    "time": "Gesamte Spielzeit",
    "matches": "Spiele",
    "need": "Benötigte Spiel-XP",
    "bad": "Prüfe das markierte Feld."
  },
  "pl": {
    "full": "Pełny kalkulator",
    "title": "Zaplanuj medal za służbę",
    "lead": "Wybierz medal i termin, aby poznać potrzebny czas gry dziennie.",
    "q1": "Jaki masz poziom?",
    "level": "Poziom w CS2",
    "owned": "Obecny medal",
    "xp": "Obecne XP (0–4999)",
    "medalHint": "Wybierz medal, aby go zobaczyć",
    "pink": "Różowy medal wymaga dużo czasu. Oblicz plan.",
    "red": "Czerwony to najwyższy medal. Sprawdź, czy zdążysz.",
    "q2": "Jaki medal chcesz zdobyć?",
    "q3": "Kiedy chcesz grać?",
    "start": "Data rozpoczęcia",
    "today": "Zacznij dziś",
    "badDate": "Koniec nie może być przed początkiem.",
    "badTarget": "Wybierz docelowy medal.",
    "date": "Termin",
    "advanced": "Opcje gry",
    "rounds": "Średnia wygranych rund na mecz",
    "score": "Średni wynik na mecz",
    "armsLevel": "Średni poziom na koniec meczu",
    "matchLength": "Średni czas meczu w minutach",
    "mode": "Tryb gry",
    "result": "Twój plan dzienny",
    "details": "Pokaż szczegóły",
    "calc": "Oblicz plan",
    "daily": "Około {time} dziennie",
    "impossible": "Za mało czasu na ten cel",
    "short": "Wybierz późniejszy termin lub niższy medal.",
    "note": "Tryb {mode} od {start} do {date}.",
    "time": "Łączny czas gry",
    "matches": "Mecze",
    "need": "Potrzebne XP z meczów",
    "bad": "Sprawdź zaznaczone pole."
  }
};
const $=id=>document.getElementById(id);
const root=document.documentElement;
const form=$('g-form');
let modeList=medalPlanner.state().modes.filter(m=>m.type!=='hourly');
const {year,first,last}=MedalSeason.active;
let day=MedalFormat.localDay();
const defaultStart=day>last?first:day<first?first:day;
let inSeason=day>=first&&day<=last;
let calc=null;
const lang=()=>Object.hasOwn(words,root.lang)?root.lang:'en';
const text=key=>words[lang()][key];
const set=(id,str)=>{$(id).textContent=str;};
function replace(msg,values){return msg.replace(/\{(\w+)\}/g,(_,key)=>values[key]??'');}
function select(id,entries,prefer) {
  const el=$(id), before=prefer??el.value;
  el.replaceChildren(...entries.map(([value,label])=>new Option(label,value)));
  if(entries.some(([value])=>String(value)===before)) el.value=before;
}
function medalPreview() {
  const chosen=Number(form.querySelector('[name="g-target"]:checked')?.value||0);
  const motion=$('g-medal-motion'),img=$('g-emblem-img'),warning=$('g-medal-warning');
  motion.hidden=img.hidden=!chosen;
  if(chosen){
    const url=globalThis.GuidedMedals[chosen];
    const changed=img.getAttribute('src')!==url;
    img.src=url;
    motion.style.setProperty('--g-medal-image','url("'+url+'")');
    if(changed) motion.getAnimations?.({subtree:true}).forEach(animation=>{animation.currentTime=0;});
  }else{
    img.removeAttribute('src');
    motion.style.removeProperty('--g-medal-image');
  }
  set('g-emblem-title',chosen?strings[lang()].medals[chosen]:text('medalHint'));
  warning.hidden=chosen<5;
  set('g-medal-warning',chosen===6?text('red'):chosen===5?text('pink'):'');
}
function targets() {
  const target=$('g-target'),previous=form.querySelector('[name="g-target"]:checked')?.value;
  target.replaceChildren();
  strings[lang()].medals.forEach((name,index)=>{
    if(index<=+$('g-owned').value)return;
    const label=document.createElement('label'),radio=document.createElement('input'),img=document.createElement('img'),caption=document.createElement('span');
    label.className='g-medal';radio.type='radio';radio.name='g-target';radio.value=String(index);
    radio.checked=previous===radio.value;
    img.alt=''; img.width=29; img.height=29; img.src=globalThis.GuidedMedals[index];
    caption.textContent=name;
    label.append(radio,img,caption,document.createElement('i'));target.append(label);
  });
  if(!target.querySelector(':checked')) target.querySelector('input').checked=true;
  medalPreview();
}
const gameMode=()=>modeList.find(m=>m.key===$('g-mode').value);
function modeInputs(reset=false){
  const m=gameMode(),p=$('g-performance'),length=$('g-length');
  const uninitialized=!p.hasAttribute('max');
  p.min=m.key==='deathmatch'?5:1;p.max=m.max;
  set('g-performance-label',text(m.type));
  if(reset||uninitialized){p.value=m.value;length.value=m.minutes;}
  MedalInsights.presets(m,p,lang());
}
function render() {
  // Preserve the order of all components. Only text runs follow the reading direction.
  const flow=lang()==='ar'?'rtl':'ltr';
  for(const node of document.querySelectorAll('#guided [data-g], #g-performance-label, #g-daily, #g-note, #g-games-total, #g-error, #g-applied, #g-mission-status, #g-breakdown dt, #g-medal-warning')) node.dir=flow;
  syncCalendars();
  const sharedKeys={missionAverage:'reward',missionWarn:'overrideMission',missionNote:'missionNote'};
  document.querySelectorAll('[data-g]').forEach(el=>{const key=el.dataset.g;el.textContent=sharedKeys[key]?strings[lang()][sharedKeys[key]]:text(key)});
  set('g-season',year);
  select('g-owned',strings[lang()].medals.slice(0,6).map((label,index)=>[index,label]));
  targets();
  const chosen=$('g-mode').value||'competitive';
  const dict=strings[lang()];
  MedalFormat.modeOptions($('g-mode'),modeList.map(m=>[m.key,dict.modeNames?.[m.key]||m.name]),dict.unranked,dict.customEstimate);
  $('g-mode').value=chosen;
  modeInputs();
  set('g-next',text('calc'));
  setError(activeError);
  if(calc) result(false);
  set('g-return-label',strings[lang()].simpleMode);
  showMissionOverride();
}
function showMissionOverride(){
  const enabled=$('g-missions').checked;
  const t=strings[lang()];
  const reward=$('g-reward');
  set('g-mission-status',enabled ? reward.validity.valid ? replace(t.missionsOn,{n:MedalFormat.number(+reward.value,lang())}) : text('bad') : t.missionsOff);
  $('g-mission-values').hidden=!enabled;
  $('g-reward').disabled=!enabled;
  $('g-reward').setAttribute('aria-describedby','g-mission-warning');
  $('g-mission-warning').hidden=Number($('g-reward').value)===MedalCalc.AVERAGE||!enabled;
}
$('g-reward').addEventListener('input',showMissionOverride);
$('g-missions').addEventListener('change',showMissionOverride);
let activeError=null;
function setError(key) {
  activeError=key;
  set('g-error',key?text(key):'');
  $('g-error').hidden=!key;
}
function result(focus=true) {
  const c=calc;
  const duration=n=>MedalFormat.duration(n,lang());
  const t=strings[lang()];
  set('g-applied',!c.state.missions ? t.matchesOnly : c.plan.missions ? replace(t.missionIncluded,{n:MedalFormat.number(c.plan.missions,lang())}) : t.missionNone);
  const games=MedalFormat.number(c.plan.count,lang());
  const length=duration(c.plan.mode.minutes);
  const gamesLine=lang()==='ar' ? MedalFormat.arabicCount(c.plan.count,'match')+' بمتوسط '+length+' للمباراة' : text('matches')+' · '+games+' × '+length;
  set('g-games-total',gamesLine);
  $('g-games-total').hidden=!c.plan.count;
  const selected=$('g-mode').selectedOptions[0].textContent;
  const f=new Intl.DateTimeFormat(lang()==='ar'?'ar-EG':lang(),{numberingSystem:'latn',day:'numeric',month:'short',year:'numeric',timeZone:'UTC',calendar:'gregory'});
  const formatDate=v=>f.format(Date.parse(v+'T00:00:00Z')).replaceAll(' ','\u00a0');
  set('g-daily',!c.calendar.missing?t.ready:c.plan.impossible?text('impossible'):replace(text('daily'),{time:duration(c.plan.minutes/c.calendar.days)}));
  $('g-note').hidden=$('g-applied').hidden=!c.calendar.missing;
  $('g-week-hint').hidden=!c.differentWeek || !c.calendar.missing;
  set('g-note',c.plan.impossible?text('short'):replace(text('note'),{start:formatDate(c.state.start),date:formatDate(c.state.end),mode:selected}));
  const fields=[['time',duration(c.plan.minutes)],
    ['need',MedalFormat.number(c.plan.needed,lang())+' XP']];
  $('g-breakdown').replaceChildren(...fields.flatMap(([label,value])=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd');dt.dir=lang()==='ar'?'rtl':'ltr';dt.textContent=text(label);dd.textContent=value;dd.dir=label==='need'?'ltr':dt.dir;return [dt,dd];
  }));
  form.hidden=true;$('g-full').hidden=true;
  $('g-result').hidden=false;
  MedalInsights.render($('simplePulse'),c.calendar,c.plan,c.state.target,lang());
  medalPlanner.weeklyStrip($('simplePulse'),c.plan.mode);
  medalPlanner.hints();
  if(focus){window.scrollTo({top:0,behavior:'instant'});$('g-daily').focus({preventScroll:true});}
}
$('g-owned').onchange=targets;
$('g-target').addEventListener('change',medalPreview);
$('g-mode').onchange=()=>modeInputs(true);
$('g-xp').oninput=()=>MedalFormat.boundIntegerInput($('g-xp'));
$('g-level').oninput=()=>{MedalFormat.boundIntegerInput($('g-level'));const x=$('g-xp'); x.disabled=+$('g-level').value===40;if(x.disabled)x.value='0';};
const startEl=$('g-start'),endEl=$('g-date'),todayEl=$('g-today');
let customDate=defaultStart;
endEl.value=last;
todayEl.checked=inSeason;
$('g-today-label').hidden=!inSeason;
function syncCalendars(){
  medalPlanner.dateMenus('g-start','start',()=>{customDate=startEl.value;});
  medalPlanner.dateMenus('g-date','end',()=>{});
  for(const suffix of ['Day','Month']) $('g-start'+suffix).disabled=todayEl.checked;
}
function dates(){
  startEl.value=todayEl.checked?day:customDate;
  syncCalendars();
}
function refreshDates(){
  const now=MedalFormat.localDay();
  if(day===now)return;
  day=now;inSeason=day>=first&&day<=last;
  $('g-today-label').hidden=!inSeason;
  if(todayEl.checked && (!inSeason || day>endEl.value)) {
    customDate=startEl.value;
    todayEl.checked=false;
  }
  dates();
}
todayEl.onchange=()=>{refreshDates();dates()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDates()});
// Refresh a visible estimate when a reset occurs without another click.
document.addEventListener('plannerdaychange',()=>{
  if(!root.classList.contains('guide-mode'))return;
  refreshDates();
  if(!calc || $('g-result').hidden)return;
  if(calculate())result(false);
});
dates();
let dirty=false;
const viewKey=MedalSeason.active.key+'.view';
function lastView(){
  try{return localStorage.getItem(viewKey);}catch{return null;}
}
function rememberView(view){
  try{localStorage.setItem(viewKey,view);}catch{$('g-unsaved').hidden=false;}
  const url=new URL(location.href);
  if(url.searchParams.has('view') && url.searchParams.get('view')!==view){
    url.searchParams.delete('view');
    try{history.replaceState(null,'',url.href);}catch{}
  }
}
$('g-live').onclick=()=>{
  const mode=gameMode();
  const perf=$('g-performance'),length=$('g-length');
  medalPlanner.timeDialog(perf.validity.valid && length.validity.valid
    ? {...mode,value:+perf.value,minutes:+length.value} : mode);
};
document.addEventListener('playtimechange',()=>{
  if(root.classList.contains('guide-mode') && calc && !$('g-result').hidden && calculate())result(false);
});
function saveAnswers() {
  dirty=true;
  const answers=readAnswers(false);
  if (!answers) return;
  const {state,mode}=answers;
  Object.assign(gameMode(),mode);
  medalPlanner.apply(state,mode,false);
}
// Selects and checkboxes finish updating related controls on change. Number
// inputs also need to survive a refresh before they have lost focus.
form.addEventListener('input',event=>{
  if (event.target.type==='number') saveAnswers();
});
form.addEventListener('change',event=>{
  if (event.target.type!=='number') saveAnswers();
});
function readAnswers(report){
  refreshDates();
  setError(null);
  if(!MedalSeason.validDate(startEl.value,year)||!MedalSeason.validDate(endEl.value,year)||endEl.value<startEl.value){
    if(report){setError('badDate');$('g-dateDay').focus();}
    return;
  }
  const fields=['g-level','g-xp','g-performance','g-length'].map($);
  if($('g-missions').checked) fields.push($('g-reward'));
  const invalid=fields.find(el=>!el.validity.valid);
  if(invalid){
    if(!report)return;
    setError('bad');
    if(invalid.closest('details')) invalid.closest('details').open=true;
    invalid.focus();return;
  }
  const target=form.querySelector('[name="g-target"]:checked');
  if(!target){
    if(!report)return;
    setError('badTarget');form.querySelector('[name="g-target"]')?.focus();return;
  }
  const mode={...gameMode(),value:Number($('g-performance').value),minutes:Number($('g-length').value)};
  const reward=$('g-reward').valueAsNumber;
  const state={start:startEl.value,end:endEl.value,level:+$('g-level').value,xp:+$('g-xp').value,current:+$('g-owned').value,
    target:+target.value,autoDate:todayEl.checked,missions:$('g-missions').checked,
    reward:Number.isInteger(reward) && reward>=0 && reward<=5000 ? reward : MedalCalc.AVERAGE};
  return {state,mode};
}
function calculate(){
  const answers=readAnswers(true);
  if (!answers) return false;
  const {state,mode}=answers;
  const balance=medalPlanner.state().weekXP;
  state.weekXP=medalPlanner.forecastWeekXP(state.start,balance);
  const calendar=MedalCalc.calendar(state);
  calc={state,calendar,plan:MedalCalc.estimate(calendar,mode),differentWeek:state.weekXP!==balance};
  $('g-result-details').open=false;
  return true;
}
form.onsubmit=e=>{e.preventDefault();if(calculate()){medalPlanner.apply(calc.state,calc.plan.mode,false);rememberView('result');result()}};
function showForm(){
  calc=null;$('g-result').hidden=true;form.hidden=false;$('g-full').hidden=false;setError(null);
}
$('g-edit').onclick=()=>{rememberView('simple');showForm();window.scrollTo(0,0);$('g-level').focus({preventScroll:true});};
function syncForm(){
  refreshDates();dirty=false;
  const s=medalPlanner.state();
  modeList=s.modes.filter(m=>m.type!=='hourly');
  showForm();render();
  $('g-owned').value=s.current;targets();
  form.querySelector('[name=g-target][value="'+s.target+'"]').checked=true;medalPreview();
  $('g-level').value=s.level||1;$('g-xp').value=s.xp;$('g-level').oninput();
  customDate=s.start||defaultStart;todayEl.checked=inSeason&&s.autoDate;endEl.value=s.end||last;dates();
  $('g-mode').value=modeList.some(m=>m.key===s.mode)?s.mode:'competitive';modeInputs(true);
  $('g-missions').checked=s.missions;$('g-reward').value=s.reward;showMissionOverride();
}
const ret=document.createElement('button');ret.id='g-return';ret.type='button';ret.className='quiet';
ret.innerHTML='<span class="simple-mark" aria-hidden="true">?</span><span id="g-return-label"></span>';
ret.hidden=true;
document.querySelector('.topbar .tools').prepend(ret);
function goFull(apply,remember=true) {
  if(remember)rememberView('full');
  root.classList.remove('guide-mode');ret.hidden=false;
  if(apply&&calc)medalPlanner.apply(calc.state,calc.plan.mode);
  window.scrollTo({top:0,behavior:'instant'});
  $('medalTab').focus({preventScroll:true});
}
$('g-open').onclick=()=>{showForm();if(calculate())goFull(true)};
$('g-full').onclick=()=>{
  if(!dirty)goFull(false);
  else if(calculate())goFull(true);
};
ret.onclick=()=>{
  rememberView('simple');
  root.classList.add('guide-mode');ret.hidden=true;syncForm();
  window.scrollTo({top:0,behavior:'instant'});$('guided-title').focus({preventScroll:true});
};
$('language').addEventListener('change',render);
document.addEventListener('plannerprofilechange',()=>{
  if (!root.classList.contains('guide-mode')) return;
  const showingResult=!$('g-result').hidden;
  syncForm();
  if (showingResult && calculate()) result(false);
});
const initial=new URLSearchParams(location.search).get('view')||lastView();
// A shared link must not overwrite the view chosen in another tab.
if(initial==='full'){render();goFull(false,false);}
else {
  root.classList.add('guide-mode');syncForm();
  if(initial==='result' && calculate())result(false);
}
})();
