'use strict';

const paths = {
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V4a1 1 0 0 0-1-1H6a3 3 0 0 0-3 3v8a1 1 0 0 0 1 1h1"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .7a11.6 11.6 0 0 0-3.7 22.6c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.5-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.2 11.2 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.7 1.6.3 2.8.2 3.1.7.9 1.2 1.9 1.2 3.2 0 4.5-2.8 5.5-5.4 5.8.5.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.6 11.6 0 0 0 12 .7Z"/>',
  steam: '<g fill="currentColor" stroke="none"><path d="M.3 11a11.7 11.7 0 1 1 .2 3l4.4 1.8a3.3 3.3 0 0 0 6.6-.1l4.5-3.2a4.4 4.4 0 1 0-4.4-4.4l-3.1 4.5a3.3 3.3 0 0 0-2 .5Z" fill-rule="evenodd"/><circle cx="16" cy="8.1" r="3"/><path d="m6.4 17.2 1.1.5a2 2 0 0 0 1.6-3.7L8 13.5a2.5 2.5 0 1 1-1.6 3.7Z"/></g>',
  medal: '<path d="M12 3 15 4l3 .4 1.3 2.7L21 10l-1.7 2.9-1.3 2.6-3 .5-3 1-3-1-3-.5-1.3-2.6L3 10l1.7-2.9L6 4.4 9 4Z"/><path d="m7 16-1 6 6-2 6 2-1-6"/><path d="m12 6 1.2 2.3 2.6.4-1.9 1.9.4 2.6-2.3-1.3-2.3 1.3.4-2.6-1.9-1.9 2.6-.4Z" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M13.6 2 4 14h7l-1 8L20 9.5h-7.4Z"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.6 2.5C12 12.5 12 13 12 14m0 3h.01"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.4"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  settings: '<path d="M3 5h3m4 0h11M3 12h11m4 0h3M3 19h3m4 0h11"/><circle cx="8" cy="5" r="2.1"/><circle cx="16" cy="12" r="2.1"/><circle cx="8" cy="19" r="2.1"/>',
  tune: '<path d="M4 7h8m4 0h4M4 17h4m4 0h8"/><circle cx="14" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h.5m3.5 0h.5m3.5 0h.5M8 17h.5m3.5 0h.5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  calculator: '<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8m-8 5h.3m3.7 0h.3m3.7 0h.3M8 16h.3m3.7 0h.3m3.7 0h.3"/>',
  chart: '<path d="M4 20v-7m6 7V8m6 12V4m5 16H2" stroke-width="2.4"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  target: '<circle cx="11" cy="13" r="9"/><circle cx="11" cy="13" r="5"/><path d="m11 13 7-7 4-.5-1-2.5-2.5-1L18 6"/>',
  none: '<circle cx="12" cy="12" r="9"/><path d="m6 18 12-12"/>',
  check: '<path d="m5 12 5 5L20 7" stroke-width="3"/>',
  premier: '<path stroke="none" fill="currentColor" d="m12 2 2.6 5.8L21 9l-4.7 4.4 1.2 6.4L12 16.6l-5.6 3.2 1.3-6.4L3 9l6.4-1.2Z"/><path d="M2 13q0 7 9 9m11-9q0 7-9 9"/>',
  competitive: '<path d="M3 4.5 12 2l9 2.5v6c0 5-4 9-9 12-5-3-9-7-9-12Z"/><path d="m7 8 5 3 5-3m-10 5 5 3 5-3" stroke-width="2.4"/>',
  wingman: '<path fill="currentColor" stroke="none" d="M0 5h7l3 4h4l3-4h7l-2 4h-4l-1 2h4l-2 3h-3l-4 6-4-6H5l-2-3h4L6 9H2Z"/><path d="m10 13 2 3 2-3" stroke="#242932" stroke-width="1.4"/>',
  rush: '<path d="m3 6 6 6-6 6m8-12 6 6-6 6m8-12 4 6-4 6" stroke-linejoin="miter" stroke-linecap="butt" stroke-width="3"/>',
  casual: '<path d="m8 6 4 1 4-1q4-1 5 6l1 5c0 4-3 4-7-1H9c-4 5-7 5-7 1l1-5q1-7 5-6Z"/><path d="M6 11h4M8 9v4m7-1h.1m2-2h.1"/>',
  deathmatch: '<circle cx="12" cy="12" r="8.1"/><circle cx="12" cy="12" r="1.2"/><path d="M1 12h6m10 0h6M12 1v6m0 10v6"/>',
  retakes: '<path d="M20 9A8 8 0 0 0 6 5L3 9m1 6a8 8 0 0 0 14 4l3-4M3 3v6h6m12 12v-6h-6"/><circle cx="12" cy="12" r="1"/>',
  arms: '<path d="m4 10 8-6 8 6m-16 5 8-6 8 6m-16 5 8-6 8 6" stroke-width="2.7"/>'
};

function icon(key) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + paths[key] + '</svg>';
}

const colors = ['#aab3bf', '#d2ddeb', '#44df8c', '#4b9dff', '#b47bff', '#ff6dbe', '#ff535c'];

// Full-size inventory artwork. The review build embeds each PNG once.
const medalImages = globalThis.GuidedMedals = MedalSeason.active.images;
function medalArt(tier) {
  return tier ? '<img class="badge" alt="" src="' + medalImages[tier] + '">' : icon('none');
}
