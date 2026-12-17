'use strict';

// The meter follows credited match XP, with a thin bar divided at the XP thresholds.
function createWeeklyMeter({$, reduced, fmt, labels, rateText = n => n + "×"}) {
  const { WEEK_CAP, STAGES, RATES, weeklyProgress } = MedalCalc;
  let amount = 0, destination = 0, frame, sound = true, audio, interactive = false;
  const ring = $('ring');
  const x = ratio => 3 + 194 * ratio;
  const paths = STAGES.map((end,i) => {
    const start = STAGES[i-1] || 0;
    const a = x(start/WEEK_CAP) + (i===0 ? 0 : 4);
    const b = x(end/WEEK_CAP) - (i===STAGES.length-1 ? 0 : 4);
    const d = 'M ' + a + ' 5 H ' + b;
    return '<path d="' + d + '" class="track"/><path d="' + d + '" class="arc stage' + i +
      '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" id="arc' + i + '"/>';
  });
  $('arcs').innerHTML = paths.join('');
  try { sound = localStorage.getItem('cs2.sound') !== 'off'; } catch {}

  function soundButton() {
    const button = $('sound');
    const name = sound ? labels().mute : labels().unmute;
    button.setAttribute('aria-pressed', String(sound));
    button.setAttribute('aria-label', name);
    button.title = name;
    button.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M3 9h4l5-4v14l-5-4H3z"/>' +
      (sound ? '<path d="M16 8q3 4 0 8m3-11q5 7 0 14"/>' : '<path d="m16 10 5 5m0-5-5 5"/>') + '</svg>';
  }
  // Unlock audio inside a trusted gesture. The meter itself may update later
  // (debounced typing, a stage transition or the end of an animation).
  let pending, playedAt = -Infinity;
  function unlock() {
    if (!sound) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) { $('audioMessage').hidden = false; return; }
      if (!audio || audio.state === 'closed') audio = new Context();
      if (audio.state !== 'running') {
        audio.resume().then(flush).catch(() => { $('audioMessage').hidden = false; });
      } else flush();
    } catch { $('audioMessage').hidden = false; }
  }
  function flush() {
    if (!audio || audio.state !== 'running' || !sound) return;
    $('audioMessage').hidden = true;
    if (!pending) return;
    const {notes, when} = pending;
    pending = null;
    if (performance.now() - when > 1500) return;
    try {
      const startAt = Math.max(audio.currentTime + .015, playedAt + .1);
      notes.forEach((hz,i) => {
        const start = startAt + i * .11;
        const tone = audio.createOscillator(), volume = audio.createGain();
        tone.type = 'sine';
        tone.frequency.value = hz;
        volume.gain.setValueAtTime(.0001,start);
        volume.gain.linearRampToValueAtTime(.076,start + .018);
        volume.gain.exponentialRampToValueAtTime(.0001,start + .49);
        tone.connect(volume);
        volume.connect(audio.destination);
        tone.start(start);
        tone.stop(start + .5);
      });
      playedAt = startAt + (notes.length-1) * .11;
    } catch { $('audioMessage').hidden = false; }
  }
  function play(notes) {
    if (!sound) return;
    pending = { notes, when:performance.now() };
    unlock();
    if (pending) {
      const requested = pending;
      setTimeout(() => {
        if (pending === requested && sound) $('audioMessage').hidden = false;
      }, 800);
    }
  }
  for (const type of ['pointerdown','keydown','beforeinput']) {
    document.addEventListener(type, e => {
      if (e.target.closest?.('#weekXP,#logMatch,#ring,#matchValue,#commit')) unlock();
    }, {capture:true, passive:true});
  }
  function setSound(on) {
    sound=on;
    soundButton();
    pending=null;
    $('audioMessage').hidden=true;
  }
  $('sound').onclick = () => {
    setSound(!sound);
    try { localStorage.setItem('cs2.sound',sound ? 'on' : 'off'); } catch {}
    if (sound) play([523,659]);
  };

  function draw(value) {
    const previous = weeklyProgress(amount);
    amount = value;
    const p = weeklyProgress(value);
    const t = labels();
    STAGES.forEach((end,i) => {
      const start = STAGES[i-1] || 0;
      const progress = Math.min(1, Math.max(0, (p.fill-start)/(end-start)));
      const arc = $('arc'+i);
      arc.setAttribute('stroke-dashoffset', String(1-progress));
      arc.style.opacity = progress ? '1' : '0';
    });
    const full = p.fill === WEEK_CAP;
    $('ringBolt').hidden = !full;
    $('weekTitle').textContent = full ? t.thisWeek : t.weekTitle;
    $('overloadValue').hidden = !full || !p.extra;
    $('overloadValue').textContent = full ? '+' + fmt(p.extra) + ' XP' : '';
    ring.classList.toggle('full', full);
    ring.dataset.stage = p.stage;
    const number = fmt(p.xp);
    $('ringValue').textContent = number;
    $('ringRate').textContent = rateText(p.rate);
    $('ringNext').textContent = full ? (p.extra ? t.overloadXP : t.reducedActive) : t.until
      .replace('{n}',fmt(p.left)).replace('{rate}',p.stage < 2 ? rateText(RATES[p.stage+1]) : t.reduction);
    if (p.stage > previous.stage && interactive) {
      play(full ? [659,830,988,1318] : [659,880]);
      if (!reduced.matches) $('ringRate').animate?.([{transform:'scale(1)'},{transform:'scale(1.22)'},{transform:'scale(1)'}],{duration:630});
    }
  }
  function refresh() {
    soundButton();
    draw(amount);
    ring.title = labels().log;
  }
  function set(value, user = false) {
    const p = weeklyProgress(value);
    const t = labels();
    ring.setAttribute('aria-label', [p.stage===3 ? t.thisWeek : t.weekTitle, fmt(p.xp)+' XP', rateText(p.rate), p.stage===3 ? t.overloadXP+' '+fmt(p.extra)+' XP' : '', t.log].filter(Boolean).join(' · '));
    if (user && p.xp !== destination) play([494,622]);
    if (destination === p.xp) return;
    destination = p.xp;
    interactive = user;
    if (frame) window.cancelAnimationFrame(frame);
    const begin = amount, end = destination;
    if (reduced.matches || !window.requestAnimationFrame) { draw(end); return; }
    const start = performance.now();
    const duration = end < begin ? 650 : end >= WEEK_CAP && begin < WEEK_CAP ? 3100 : 2200;
    function animate(now) {
      const x = Math.min(1, Math.max(0,(now - start) / duration));
      const eased = (1 - Math.cos(x * Math.PI)) / 2;
      // Fill the bar just before counting up any XP beyond the threshold.
      const crosses = begin < WEEK_CAP && end > WEEK_CAP;
      const value = crosses ? (x < .82
        ? begin + (WEEK_CAP-begin) * (1 - Math.cos(x/.82 * Math.PI)) / 2
        : WEEK_CAP + (end-WEEK_CAP) * Math.min(1,(x-.82)/.18))
        : begin + (end-begin)*eased;
      draw(x >= 1 ? end : value);
      if (x < 1) frame = window.requestAnimationFrame(animate);
    }
    frame = window.requestAnimationFrame(animate);
  }
  return {set,refresh,unlock,setSound,getSound:()=>sound};
}
