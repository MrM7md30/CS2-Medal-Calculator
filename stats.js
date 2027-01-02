/* My Stats: a player's medals and matches, read from the site's own server (/api/player/…) once they name their account, and the
   level: the player writes it down once, and the matches after that are counted on. One profile can be called one's own: its picture
   stands in the header of every page, and only it has a level.
   app.js hands over its helpers, and moves the medal of the calculator here while this view is open. */
globalThis.LvlStats = {
  create({ C, store, $, ui }) {
    const P = globalThis.MedalPlayer, FRESH = 5 * 6e4, WAIT = 12000;
    const { n, t, esc, fig, icon, paint, digits, count, date, rate } = ui;
    const kept = store.get('player');
    let me = globalThis.LVL_ME.get();
    const opened = new Set();                           // groups of badges shown in full
    const linked = globalThis.LVL_LINK, guest = globalThis.LVL_GUEST;    // opened from the short link of a profile, and whether it came from someone else
    let who = linked ? 'id/' + linked : /^(?:id\/7656119\d{10}|name\/[\w-]{2,32})$/.test(kept) ? kept : me ? 'id/' + me.id : null;
    let saved = (Array.isArray(store.get('saved')) ? store.get('saved') : []).map(x => globalThis.LVL_ME.check(x)).filter(Boolean).slice(0, 24);
    let home = null, facing = false;                    // the visitor's own answer, and whether it stands against the player looked at
    let people = null;                                  // the players found under a name
    let own = me && P.own(store.get('standing'), me.id);  // the level of the visitor's own account, the same one the calculator and the tracker show
    let player = null, fixing = false, state = who ? 'loading' : 'ask', readAt = -Infinity, turn = 0;

    // Never from the browser's own store: it would keep an answer for hours, and the server already keeps one for ten minutes.
    // Steam now and then fails for a moment (502). The same question is asked once more before anyone is told.
    async function ask(path, signal) {
      const get = () => fetch('/api/' + path, { mode: 'same-origin', credentials: 'omit', cache: 'no-store', signal }), r = await get();
      if (r.status !== 502) return r;
      await new Promise(done => setTimeout(done, 2500)); return get();
    }
    async function load(next = who) {
      const now = ++turn, stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
      if (next !== who) { player = null; facing = false; }
      if (!player) { state = 'loading'; ui.address(); ui.render(); }
      try {
        const r = await ask('player/' + next, stop.signal);
        const found = r.ok ? P.clean(await r.json()) : null;
        if (now !== turn) return;
        if (found) { if (player?.rows && player.id === found.id && C.matchWeek(player.read).id === C.matchWeek(found.read).id) found.rows = player.rows; player = found; who = next; state = 'shown'; readAt = Date.now(); store.set('player', who); if (!me && P.own(store.get('standing'), found.id) || mine()) claim(); if (mine()) take(found); if (isSaved(found.id)) keep(); ui.address(); }
        else if (!player) state = r.ok || r.status === 404 ? 'none' : 'busy';
      } catch { if (now !== turn) return; if (!player) state = 'busy'; } finally { clearTimeout(timer); }
      ui.render();
    }

    async function seek(path) {
      const now = ++turn, stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
      people = null; state = 'loading'; ui.render();
      try {
        const r = await ask(path, stop.signal), got = r.ok ? P.found(await r.json()) : null;
        if (now !== turn) return;
        if (got?.list.length === 1) return load('id/' + got.list[0].id);
        people = got?.list.length ? got : null; state = people ? 'pick' : got || r.status === 404 ? 'none' : 'busy';
      } catch { if (now !== turn) return; state = 'busy'; } finally { clearTimeout(timer); }
      ui.render(); if (people) $('sFound').querySelector('button').focus();
    }

    // The week by the readings of csxp.gg, for the profile that is open. The own account asks for them once a week at most: after that each new one is put on the last.
    async function measure(p) {
      if (p.asking) return; p.asking = true;
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
      try { const r = await ask('week/' + p.id, stop.signal); p.rows = r.ok ? P.rows(await r.json()) : null; } catch { p.rows = null; } finally { clearTimeout(timer); p.asking = false; }      // null: the matches tell the week until the next answer
      if (home?.p === p && me?.id === p.id) take(p); else if (player !== p) return;
      ui.render();
    }
    // The own account's answer goes into every section at once. New matches are said in a line.
    function take(p) {
      home = { p, at: Date.now() };
      const read = P.measure(own?.week, p, ui.now(), p.rows); if (read === undefined && p.rows === undefined) return void measure(p);      // the first look of the week: what a match in it gave depends on the XP there was by then
      const week = read || own?.week, got = ui.follow(p, week && own ? { ...own, week } : own); home.waits = !got; if (!got) return; setOwn(got.own && { ...got.own, ...(week ? { week } : {}), id: me.id });
      if (got.again) ui.toast(ui.T().stAgain, undefined, undefined, 10000);
      else if (got.read) ui.toast(ui.t('stNow', { l: own.level, x: n(own.xp) }), undefined, undefined, 6000);
      else if (got.xp > 0 && got.matches) ui.toast(ui.t('stNew', { m: ui.count('matches', got.matches), x: n(got.xp) }), undefined, undefined, 6000);
    }
    // While a plan from a link is open nothing goes into the visitor's own. What came in by then follows once that plan is left.
    function again() { if (home?.waits && me?.id === home.p.id) take(home.p); }
    // The level as it is now, to go back to, with the moment it counts from. An answer that came after it is put in again.
    function mark() { const had = own; return () => { if (!had || me?.id !== had.id) return; setOwn(had); if (home) home.waits = true; }; }
    function setOwn(next) { if (next || own) { own = next; store.set('standing', own); } }
    // A level typed in anywhere is the level from now on. XP added to it keeps the moment it was typed.
    function tell({ level, xp }, typed) { if (me) setOwn({ tier: ui.current(), year: ui.year(), seen: [], ...own, id: me.id, level, xp, at: typed || !own ? ui.now() : own.at }); }
    let asking = false;
    async function sync() {
      if (!me || asking || document.hidden || !/^https?:$/.test(location.protocol) || home && Date.now() - home.at < FRESH || turn && state === 'loading' && who === 'id/' + me.id) return;
      asking = true; const id = me.id, p = await readOwn(); asking = false;
      if (!p || me?.id !== id) return;
      if (player?.id === id) { player = p; readAt = Date.now(); }
      take(p); claimLook(p); ui.render();
    }
    async function readOwn() {
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
      try { const r = await ask('player/id/' + me.id, stop.signal); return r.ok ? P.clean(await r.json()) : null; } catch { return null; } finally { clearTimeout(timer); }
    }
    const mine = () => !!player && me?.id === player.id;
    const visitor = () => !me && guest && linked === player?.id;        // a friend's profile, opened by someone without one of their own
    const others = () => !mine() && !!(me || visitor());                // surely somebody else's: nothing on it speaks to the visitor
    function claimLook(p) { me = { id: p.id, name: p.name, avatar: p.avatar }; store.set('me', me); globalThis.LVL_ME.draw(); }
    // Another account's level and matches do not go over to this one.
    function claim() { if (me?.id !== player.id) { own = me ? null : P.own(store.get('standing'), player.id); if (me) ui.leave(); home = null; store.set('standing', own); } claimLook(player); }
    const isSaved = id => saved.some(x => x.id === id);
    // Saved, or its name and picture brought up to date. The newest stands first, and the list ends at 24.
    function keep() { const x = { id: player.id, name: player.name, avatar: player.avatar }, at = saved.findIndex(y => y.id === x.id); if (at < 0) saved = [x, ...saved].slice(0, 24); else saved[at] = x; store.set('saved', saved); }
    async function face() {
      const now = turn, { id } = me;
      if (!home || home.p.id !== me.id || Date.now() - home.at > FRESH) {
        const p = await readOwn();
        if (now !== turn || me?.id !== id) return;
        if (!p) return ui.toast(ui.T().stBusy);
        take(p);
      }
      facing = true; render(); $('sVs').focus({ preventScroll: true }); $('sVs').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    // The own profile and its level are written once by hand, so a slip that replaces or removes them can be taken back.
    function regret(text) {
      const had = me, level = own, back = ui.mark();
      return () => ui.toast(text, ui.T().undo, () => {
        me = had; home = null; own = level; store.set('me', me); store.set('standing', own); back(); globalThis.LVL_ME.draw();
        if (player) ui.render(); else load('id/' + me.id);
      });
    }
    const tier = () => player ? P.tier(player, mine() ? own : null, ui.year()) : 0;
    const monday = () => ui.week().from;
    const place = () => P.place(player, mine() ? own : null, monday(), ui.now());
    // The week of another player is what csxp.gg read, or what the matches give where it has read nothing.
    const theirs = () => { const s = P.theirs(player, ui.now(), player.rows); if (s.by === 'wait') measure(player); return s; };
    // The own week is the tracker's: what csxp.gg read, matches of the account and those logged by hand.
    const summary = () => {
      if (!mine()) return theirs();
      const s = P.sum(player.matches || [], monday(), ui.now()), w = own?.week?.w === ui.week().id ? own.week : null, logged = ui.logged();
      return { ...s, by: w ? 'read' : player.asking ? 'wait' : player.rows === null ? 'fail' : null, more: ui.unsure(), ...(w?.since > monday() && !w.more ? { from: w.since } : {}), xp: ui.weekXP(), week: (player.matches || []).filter(m => logged.has(m.at) && m.at >= monday()).map(m => ({ ...m, gain: logged.get(m.at).xp, rate: logged.get(m.at).rate })) };
    };
    const row = (name, value) => '<div><dt>' + esc(name) + '</dt><dd>' + value + '</dd></div>';
    const button = (id, sign, text, more = '') => '<button type="button" class="btn' + more + '" data-stats="' + id + '">' + (sign ? icon(sign) : '') + '<span>' + esc(text) + '</span></button>';
    function ago(at, numeric = 'auto') {
      const min = Math.min(0, Math.round((at - Date.now()) / 6e4)), f = new Intl.RelativeTimeFormat(ui.T().locale, { numeric });
      return min > -60 ? f.format(min, 'minute') : min > -1440 ? f.format(Math.round(min / 60), 'hour') : f.format(Math.round(min / 1440), 'day');
    }

    // How old the newest match is that has come in, so that nobody takes a match that is on its way for a lost one.
    const newest = p => { const m = p?.matches?.[0]; return m ? t('stLast', { m: m.map || ui.modeName(m.mode), t: ago(m.at, 'always') }) : ''; };

    // What is missing from the visitor's own profile, where it is missing, with the one thing that brings it in. It goes when the answer has it.
    const todo = (head, says, href, sign, go, T) => '<div class="todo"><h3>' + esc(head) + '</h3><p>' + esc(says) + '</p><a class="btn" href="' + href + '" target="_blank" rel="noopener noreferrer">' + (sign ? icon(sign) : '') + '<span>' + esc(go) + '</span></a><p>' + esc(T.stSoon) + '</p></div>';
    // Leetify asks every site with its data for this badge, unaltered and with this link: one for dark pages, one for light ones.
    const badge = '<a href="https://leetify.com/" target="_blank" rel="noopener noreferrer">' + [['white', 115], ['black', 112]].map(([ink, h]) => '<img src="' + ('/assets/leetify-' + ink) + '.png" alt="Data provided by Leetify" width="270" height="' + h + '" loading="lazy">').join('') + '</a>';
    // Where the figures come from: the player's page on each site. csxp.gg gives its data for free and asks for nothing but this. Leetify is named once, by its badge under the matches.
    const sources = (T, id) => '<div class="feeds"><p id="sBy">' + esc(T.stBy) + '</p><ul dir="ltr" aria-labelledby="sBy">' + [['i-csxp', 'csxp.gg', 'csxp.gg/players/'], ['i-steam', 'Steam', 'steamcommunity.com/profiles/']]
      .map(([sign, name, path]) => '<li><a href="https://' + path + id + '" target="_blank" rel="noopener noreferrer">' + icon(sign) + '<span>' + name + '</span></a></li>').join('') + '</ul></div>';
    function drawPlayer(T) {
      const p = player;
      paint($('sMe'), '<div class="whose">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" width="96" height="96">' : '<span class="face" aria-hidden="true">' + esc([...p.name][0]) + '</span>') +
        '<div><h1><bdi>' + esc(p.name) + '</bdi></h1>' + (p.since ? '<p>' + digits(esc(t('stSince', { y: p.since }))) + '</p>' : '') + (p.updated ? '<p>' + digits(esc(t('stUpdated', { t: ago(p.updated) }))) + '</p>' : '') + '</div></div>' +
        '<button type="button" class="steam-id" data-stats="copy" dir="ltr" aria-label="' + esc(T.stCopy) + ': ' + p.id + '"><span class="num">' + p.id + '</span>' + icon('i-copy') + '</button>' + sources(T, p.id) +
        button('change', '', T.stChange) + (mine() ? button('share', 'i-share', T.stShare, ' gold') : (me ? button('face', '', T.stFace, ' gold') : visitor() ? button('change', '', T.stShow, ' gold') : button('claim', '', T.stMine, ' gold')) + '<div class="links"><button type="button" class="quiet-link" data-stats="keep" aria-pressed="' + isSaved(p.id) + '">' + esc(isSaved(p.id) ? T.stDrop : T.stKeep) + '</button>' + '<button type="button" class="quiet-link" data-stats="share">' + esc(T.stShare) + '</button>' + (me || visitor() ? '<button type="button" class="quiet-link" data-stats="claim">' + esc(T.stMine) + '</button>' : '') + '</div>') +
        '<ul class="state">' + (p.vac === null ? '' : '<li class="' + (p.vac ? 'bad' : 'ok') + '">' + icon('i-shield') + '<span>' + esc(p.vac ? T.stVac : T.stClean) + '</span></li>') +
        (p.gameBans === null ? '' : P.elsewhere(p) ? '<li class="past">' + icon('i-shield') + '<span>' + digits(esc(t('stElse', { n: n(p.gameBans), y: new Date(p.banned).getUTCFullYear() }))) + '</span></li>' : '<li class="' + (p.gameBans ? 'bad' : 'ok') + '">' + icon('i-shield') + '<span>' + esc(p.gameBans ? T.stGame : T.stNoGame) + '</span></li>') +
        (p.streak ? '<li class="bolt">' + icon('i-bolt') + '<span>' + digits(esc(t('stStreak', { w: count('weeks', p.streak) }))) + ' <a href="https://csxp.gg/players/' + p.id + '" target="_blank" rel="noopener noreferrer" dir="ltr">csxp.gg</a></span></li>' : '') +
        (p.shelf.length ? '<li>' + icon('i-medal') + '<span>' + digits(esc(t('stCount', { n: n(p.shelf.length) }))) + '</span></li>' : '') + '</ul>');
      const groups = P.kinds(p.shelf), service = groups.find(g => g.kind === 'service'), all = P.tally(p.shelf, new Date(ui.now()).getUTCFullYear(), ended());
      paint($('sShelf'), service ? '<h2>' + esc(T.stShelf) + ' ' + of(all.by.service) + '</h2>' + tiles(service.items) : p.shelf.length ? '' : p.closed && mine() ? todo(T.stOpen, T.stOpenSays, 'https://steamcommunity.com/profiles/' + p.id + '/edit/settings', 'i-steam', T.stOpenGo, T) : (!p.closed && p.medals ? '<h2>' + esc(T.stShelf) + '</h2>' : '') + '<p class="hint">' + esc(p.closed ? T.stClosed : p.medals ? T.medals[0] : T.stUnread) + '</p>');
      paint($('sKeep'), mine() ? '<button type="button" data-stats="forget">' + esc(T.stForget) + '</button>' : '');
      paint($('sSaved'), savedList(T));
      drawCase(T, groups.filter(g => g !== service), all); drawVersus(T);
    }
    // The Premier season, once its last day is over: from then on its medal is one of the badges there are.
    const ended = () => { const E = globalThis.MedalPremier; return E.standing(null, ui.iso(ui.today())).over ? E.SEASON.name : ''; };
    const of = g => fig(n(g.have) + ' / ' + n(g.total));
    const portrait = (x, size) => x.avatar ? '<img src="' + esc(x.avatar) + '" alt="" width="' + size + '" height="' + size + '">' : '<span class="face" aria-hidden="true">' + esc([...x.name.trim() || '?'][0]) + '</span>';
    const savedList = T => { const list = saved.filter(x => x.id !== player?.id); return list.length ? '<h2>' + esc(T.stSaved) + '</h2><ul>' + list.map(x => '<li><button type="button" data-stats="pick" data-id="' + x.id + '">' + portrait(x, 40) + '<bdi>' + esc(x.name) + '</bdi></button></li>').join('') + '</ul>' : ''; };
    const unfold = (kind, on, names) => { const [now, then] = (on ? [...names].reverse() : names).map(x => digits(esc(x))); return '<button type="button" class="unfold" data-stats="fold" data-kind="' + kind + '"' + (then ? ' data-less="' + esc(then) + '"' : '') + ' aria-expanded="' + on + '"><span>' + now + '</span>' + icon('i-down') + '</button>'; };
    // The pictures of the badges lie on the site (assets/coins). Only one that is newer than they are comes through the server, when the first address gives none (`far`).
    const source = src => { const here = src.replace(/^\/api\/picture\/coin\/(\w+)\.png$/, '/assets/coins/$1.webp'); return 'src="' + esc(here) + '"' + (here === src ? '' : ' data-far="' + esc(src) + '"'); };
    // The one word of the game's names that is wider than a small tile may break where it is divided.
    const tiles = (list, more = '') => '<ul class="tiles' + more + '">' + list.map(x => '<li' + (x.lack ? ' class="lack" title="' + esc(x.lack) + '"' : '') + '><img ' + source(x.image) + ' alt="" width="96" height="72" loading="lazy"><bdi>' + esc(x.name).replace('Quarterf', 'Quarter&shy;f') + '</bdi>' + (x.lack ? '<span class="sr">' + esc(x.lack) + '</span>' : '') + '</li>').join('') + '</ul>';
    // Everything but the service medals, sorted into the groups the game knows. On a phone a long group starts folded.
    const FEW = 10, KIND = ['service', 'premier', 'major', 'operation', 'trophy', 'pin', 'genuine', 'map', 'badge'];
    // Every group with a known end says how much of it is held, and shows the rest in grey after what is held.
    function drawCase(T, held, all) {
      const groups = player.shelf.length ? KIND.slice(1).map(kind => held.find(g => g.kind === kind) || { kind, items: [] }).filter(g => g.items.length || all.by[g.kind]) : [];
      $('sCase').hidden = !groups.length;
      paint($('sCase'), '<div class="case-head"><h2 id="sCaseTitle">' + esc(T.stCase) + ' ' + of(all) + '</h2><i class="meter" aria-hidden="true" style="--f:' + share(all) + '%"></i></div><div class="groups">' + groups.map(({ kind, items }) => { const g = all.by[kind], list = [...items, ...(g?.missing || []).map(x => ({ name: x, image: '/assets/badges/' + P.art(kind, x), lack: T.stLack }))], long = list.length > FEW + 2, whole = opened.has(kind) || !long;
        return '<section><h3>' + esc(T.stKinds[KIND.indexOf(kind)]) + ' ' + (g ? of(g) : fig(items.length)) + '</h3>' + (g ? '<i class="meter" aria-hidden="true" style="--f:' + share(g) + '%"></i>' : '') + tiles(list, whole ? '' : ' few') + (long ? '<div class="links">' + unfold(kind, whole, [t('stMore', { n: n(list.length) }), T.stLess]) + '</div>' : '') + '</section>'; }).join('') + '</div>');
    }

    const share = g => g.total ? Math.round(g.have / g.total * 100) : 0;

    // The visitor's profile against the player looked at, scored like a match: a point for every line that is higher.
    let duel = null;                                    // the duel as it stands, for its picture
    function drawVersus(T) {
      const on = facing && home && me && !mine(); $('sVs').hidden = !on; if (!on) return paint($('sVs'), '');
      const s = theirs(), v = P.versus(home.p, player, [ui.unsure() ? null : ui.weekXP() + (s.by === 'read' ? ui.goalXP() : 0), s.more ? null : s.xp]), two = x => new Intl.NumberFormat(T.locale, { maximumFractionDigits: 2 }).format(x);
      const NAME = { rounds: T.stAvg, share: T.stWin, week: s.by === 'read' ? T.sWeek : T.weekNow, streak: T.stRun, service: T.stShelf, all: T.stCase }, say = (key, x) => x === null ? '–' : key === 'share' ? x + '%' : key === 'rounds' ? two(x) : n(x);
      const side = (p, c) => '<div class="' + c + '">' + portrait(p, 64) + '<b><bdi>' + esc(p.name) + '</bdi></b></div>';
      paint($('sVs'), '<h2 id="sVsTitle">' + esc(T.stVs) + '</h2><div class="rivals">' + side(home.p, 'us') + '<p class="score"><b' + (v.a >= v.b ? ' class="up"' : '') + '>' + v.a + '</b><i aria-hidden="true">:</i><b' + (v.b >= v.a ? ' class="up"' : '') + '>' + v.b + '</b></p>' + side(player, 'them') + '</div><ul class="lines">' +
        v.rows.map(r => { const top = Math.max(r.a || 0, r.b || 0) || 1, cell = (x, y, c) => '<b class="' + c + (x !== null && y !== null && x > y ? ' up' : '') + '" dir="ltr" style="--f:' + Math.round((x || 0) / top * 100) + '%">' + say(r.key, x) + '</b>'; return '<li>' + cell(r.a, r.b, 'us') + '<span>' + esc(NAME[r.key]) + '</span>' + cell(r.b, r.a, 'them') + '</li>'; }).join('') + '</ul><div class="acts">' + (canShare() ? button('duel-share', 'i-share', T.stVsShare, ' gold') : button('duel-copy', 'i-copy', T.copyImage, ' gold')) + button('duel-save', 'i-save', T.download) + '</div>');
      duel = { lang: document.documentElement.lang, title: T.stVs, score: [v.a, v.b], us: home.p, them: player, head: getComputedStyle(document.documentElement).getPropertyValue('--head').trim(), rows: v.rows.map(r => ({ name: NAME[r.key], a: r.a, b: r.b, says: [say(r.key, r.a), say(r.key, r.b)] })) };
    }
    // A phone hands the picture to its apps; elsewhere it is copied or saved. Only names and figures already on the page are in it.
    const canShare = () => { try { return matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; } };
    const face64 = async p => { if (!p.avatar) return null; const i = new Image(); i.src = p.avatar; try { await i.decode(); return i; } catch { return null; } };
    async function duelBlob() {
      const d = duel, c = document.createElement('canvas'), [a, b] = await Promise.all([face64(d.us), face64(d.them)]);
      await globalThis.LvlCard.duel(c, { ...d, us: { name: d.us.name, face: a }, them: { name: d.them.name, face: b } });
      return new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('no picture')), 'image/png'));
    }
    async function duelOut(way) {
      const T = ui.T();
      try {
        if (way === 'copy') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': duelBlob() })]); return ui.toast(T.imageCopied); }
        const blob = await duelBlob();
        if (way === 'share') return await navigator.share({ files: [new File([blob], 'lvl-cs2-duel.png', { type: 'image/png' })] });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lvl-cs2-duel.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ui.toast(T.stVsSaved);
      } catch (x) { if (x.name === 'AbortError') return; way === 'save' ? ui.toast(T.copyFail) : ui.toast(T.copyFail, T.download, () => duelOut('save')); }
    }

    // The year behind the answer: how many matches a week the next medal takes at this player's average.
    function pace(s, at) {
      const { first, last, open, soon, over } = ui.season(), mode = { ...ui.mode('competitive'), value: s.average };
      if (over || !(C.baseXP(mode) > 0)) return null;
      const now = tier(), cal = C.calendar({ start: ui.iso(open), end: ui.iso(last), current: now, target: now + 1, level: at.level, xp: at.xp, missions: true, reward: C.AVERAGE, weekXP: soon ? 0 : Math.round(s.xp || 0) });
      const r = C.estimate(cal, mode);
      return r.impossible ? null : Math.max(1, Math.ceil(r.count / Math.max(1, (last - open + 1) / 7)));
    }

    function drawAnswer(T, s, at) {
      const y = ui.year(), now = tier(), done = now === 6, full = at?.level === 40, owned = at && (at.level - 1) * C.LEVEL + at.xp, { first, last, soon, over } = ui.season(), big = $('sBig');
      paint($('sName'), esc(ui.medalName(done ? 6 : now + 1)) + ' ' + fig(y));
      big.classList.toggle('word', done || full); big.classList.toggle('done', done || full); big.hidden = !at && !done;
      if (!at && !done) { ui.halt(big); paint($('sAsk'), esc(T.stAsk)); }
      else if (done || full) { ui.halt(big); big.textContent = done ? T.stAll : T.ready; paint($('sAsk'), ''); }
      else { const left = C.MEDAL - owned; paint($('sAsk'), esc(T.stLeft)); ui.roll(big, left, [[n(left), 'XP', 'xp']]); }
      const week = !at || done || full ? null : pace(s, at);
      paint($('sFacts'), (!at && !player.medals ? '' : row(others() ? T.stHas : T.current, now ? ui.medalPic(now) + esc(T.medals[now]) : esc(T.medals[0]))) + (done || !at ? '' : row(T.stWay, fig(Math.floor(owned / C.MEDAL * 100) + '%'))) +
        (over ? '' : row(soon ? T.stStarts : T.seasonEnd, digits(esc(date(soon ? first : last, 'parts'))))) + (week ? row(others() ? T.stPaceOf : T.stPace, digits(esc(t('perWeek', { n: count('matches', week) })))) : ''));
      const asks = !at || fixing;
      const other = !at && others();                                                                       // nobody is asked for another's level
      $('sLevel').hidden = asks; $('sOwn').hidden = !asks || other; $('sBack').hidden = !at; $('sOwnTierBox').hidden = !!player.medals;
      $('sUse').hidden = !at || !mine(); $('view-stats').classList.toggle('other', other && !done);
      if (asks && $('sOwnTier').lang !== T.locale) { const had = $('sOwnTier').value; $('sOwnTier').lang = T.locale; $('sOwnTier').innerHTML = T.medals.map((m, i) => '<option value="' + i + '">' + esc(m) + '</option>').join(''); $('sOwnTier').value = had || tier(); }
      if (!at) return;
      const how = at.by === 'read' ? t('stRead', { t: ago(at.since) }) : t('stTold', { d: date(Math.floor(at.since / 864e5), 'short') });
      paint($('sLevel'), '<div class="strip-head"><h2>' + esc(T.level) + ' ' + fig(at.level) + ' ' + digits(esc(t('of', { n: 40 }))) + '</h2><p>' + fig(n(at.xp) + ' / ' + n(C.LEVEL)) + ' XP</p></div><div class="levels" aria-hidden="true">' +
        Array.from({ length: 40 }, (_, i) => '<i style="--f:' + (full || i < at.level - 1 ? 100 : i === at.level - 1 ? Math.round(at.xp / C.LEVEL * 100) : 0) + '%"></i>').join('') + '</div>' +
        '<p class="how">' + digits(esc(how)) + (mine() ? ' <button type="button" data-stats="fix">' + esc(T.stFix) + '</button>' : '') + '</p>');
    }

    // Read for another player, the week has their mission in it, which nobody can tell apart: then it is all the XP of the week, and what is left at a multiplier is not said.
    function drawWeek(T, s) {
      const whole = !mine() && s.by === 'read', known = s.xp !== null, xp = s.xp || 0, g = C.weeklyProgress(xp), base = C.averageXP({ ...ui.mode('competitive'), value: s.average }), more = P.toCap(xp, base);
      $('sWeek').hidden = !mine() && !player.level && !known;                      // an account nobody has data of
      $('sWeekName').textContent = whole ? T.sWeek : T.weekNow;
      paint($('sWeekXP'), known ? n(Math.round(xp)) + (s.more ? '–' + n(Math.round(xp + s.more)) : '') + ' XP' : s.by === 'wait' ? '…' : '–');
      ui.stairs($('sStairs'), { xp, stage: known ? g.stage : undefined });
      $('sEach').hidden = !base;
      if (base) [...$('sStairs').children].slice(0, 3).forEach((x, i) => paint(x.querySelector('span'), fig('+' + n(Math.round(base * C.RATES[i])))));
      const left = g.stage < 3 ? more ? t('stCap', { x: n(Math.ceil(C.WEEK_CAP - xp)), m: count('matches', more) }) : t('left', { x: n(Math.ceil(g.left)), r: rate(g.rate) }) : t('past', { x: n(C.WEEK_CAP) });
      paint($('sLeft'), [known && !whole && left, whole && T.stWeekRead, [s.by === 'fail' ? T.stBusy : s.by === 'read' || s.by === 'wait' ? '' : T.stWeekNone,
        !mine() && known && !whole && T.stWeekPlay, s.more && t('stWeekPart', { x: n(Math.round(s.more)) }), s.from && t('stWeekFrom', { d: date(Math.floor(s.from / 864e5), 'short') })].filter(Boolean).join(' ')].filter(Boolean).map(x => digits(esc(x))).join('<br>'));
    }

    function drawPlay(T, s) {
      const none = !player.matches ? T.stBusy : !player.matches.length ? T.stJoin : T.stNoPlay;
      if (!s.count) return paint($('sPlay'), '<header class="dock-head"><h2>' + esc(T.stPlay) + '</h2></header>' + (none === T.stJoin && mine() ? todo(T.stBring, own?.read ? T.stBringList : T.stBringSays, 'https://leetify.com/', '', T.stBringGo, T) : '<p class="empty">' + esc(none === T.stJoin && others() ? T.stJoinOf : none) + '</p>') + (none === T.stJoin && !mine() ? '<p class="from" dir="ltr"><a href="https://leetify.com/" target="_blank" rel="noopener noreferrer">leetify.com</a></p>' : ''));
      const last = player.matches.filter(m => m.mode !== 'wingman').slice(0, 10).reverse(), top = Math.max(13, ...last.map(m => m.won)), gains = new Map(s.week.map(m => [m.at, m])), two = v => new Intl.NumberFormat(T.locale, { maximumFractionDigits: 2 }).format(v);
      paint($('sPlay'), '<header class="dock-head"><h2>' + esc(T.stPlay) + '</h2><p>' + digits(esc(t('stFrom', { m: count('matches', s.count) }))) + '</p></header>' +
        '<div class="scores"><p><span>' + esc(T.stAvg) + '</span><b dir="ltr">' + two(s.average) + '</b></p><p><span>' + esc(T.stWin) + '</span><b dir="ltr">' + Math.round(s.share * 100) + '%</b></p></div>' +
        '<div class="form" dir="ltr" aria-hidden="true">' + last.map(m => '<i' + (m.won > m.lost ? ' class="w"' : '') + ' style="--v:' + (m.won / top).toFixed(3) + '"><b>' + m.won + '</b></i>').join('') + '</div>' +
        '<p class="bar-keys" aria-hidden="true"><span class="w">' + esc(T.stWon) + '</span><span>' + esc(T.stLost) + '</span></p>' +
        '<p class="told newest">' + digits(esc(newest(player))) + '</p>' + '<ol class="games">' + player.matches.slice(0, 6).map(m => { const g = gains.get(m.at); return '<li' + (m.won > m.lost ? ' class="w"' : '') + '>' + icon('m-' + m.mode) + '<span class="what"><b><bdi>' + esc(m.map || ui.modeName(m.mode)) + '</bdi></b><small>' + esc(ui.modeName(m.mode)) + '</small></span><span class="end num" dir="ltr">' + m.won + '–' + m.lost + '</span><span class="got num" dir="ltr">' + (g ? '+' + n(g.gain) + '<em>' + rate(g.rate) + '</em>' : '<small>' + esc(date(Math.floor(m.at / 864e5), 'short')) + '</small>') + '</span></li>'; }).join('') + '</ol>' +
        (mine() || gains.size ? '<p class="told">' + esc(!mine() ? T.stNote : own?.read ? T.stAutoXP : T.stAuto + ' ' + T.stLate) + '</p>' : '') + '<p class="from" dir="ltr">' + badge + '<a href="https://leetify.com/app/profile/' + player.id + '" target="_blank" rel="noopener noreferrer">View on Leetify</a></p>');
    }

    function render() {
      const T = ui.T(), on = state === 'shown', guest = !!me && who !== 'id/' + me.id;
      $('view-stats').classList.toggle('blank', !on); $('sAnswer').hidden = !on; $('sForm').hidden = on;
      $('sWho').placeholder = T.stHint; $('sWho').setAttribute('aria-label', T.stHint); $('sWho').dir = $('sWho').value ? 'auto' : T.dir;
      $('sGo').disabled = state === 'loading';
      $('sGo').firstChild.textContent = state === 'loading' ? T.stLoading : guest ? T.stFind : T.stShow;
      // Someone with a profile of their own is looking for another player here, and can go back.
      $('sLead').textContent = guest ? T.stChange : T.stLead; $('sIntro').hidden = $('sTrial').hidden = $('sHow').hidden = guest; $('sHome').hidden = !guest;
      if ((state === 'none' || state === 'busy') && who && !$('sWho').value) $('sWho').value = who.replace(/^\w+\//, '');      // a second try needs no typing
      const said = { bad: T.stBad, none: T.stNone, busy: T.stBusy }[state] || '';
      if ($('sSaid').textContent !== said) $('sSaid').textContent = said;
      $('sFound').hidden = state !== 'pick';
      if (state === 'pick') paint($('sFound'), '<h3>' + esc(guest ? T.stPickOther : T.stPick) + '</h3><ul>' + people.list.map(x => '<li><button type="button" data-stats="pick" data-id="' + x.id + '">' + (x.avatar ? '<img src="' + esc(x.avatar) + '" alt="" width="40" height="40">' : '<span class="face" aria-hidden="true">' + esc([...x.name][0]) + '</span>') +
        '<span><b><bdi>' + esc(x.name) + '</bdi></b><small dir="ltr">' + esc(x.custom || x.id) + '</small></span></button></li>').join('') + '</ul>' + (people.more ? '<p>' + esc(T.stNot) + '</p>' : ''));
      paint($('sAgain'), on ? '' : savedList(T));
      if (!on) paint($('sKeep'), '');
      if (!on) { $('sCase').hidden = $('sVs').hidden = true; return; }        // the badges and the duel belong to a player
      const s = summary();
      $('sTrialSays').textContent = others() ? T.stTrialOf : T.stTrialSays;
      drawPlayer(T); drawAnswer(T, s, place()); drawWeek(T, s); drawPlay(T, s);
    }

    // What was pressed is gone once a profile opens. The keyboard goes on from its head, or from the field when nobody was found.
    async function onward(asked) {
      await asked; const at = document.activeElement; if (at !== document.body && at.getClientRects().length) return;
      if (state === 'shown') $('sTitle').focus({ preventScroll: true }); else if (state !== 'loading' && matchMedia('(pointer: fine)').matches) $('sWho').focus({ preventScroll: true });
    }
    $('sForm').onsubmit = e => {
      e.preventDefault();
      const next = P.who($('sWho').value), name = next ? null : P.name($('sWho').value);
      if (next || name) return void onward(next ? load(next) : seek(name));
      state = 'bad'; render(); $('sWho').focus();
    };
    $('sWho').addEventListener('input', e => { e.target.dir = e.target.value ? 'auto' : ui.T().dir; });
    $('sOwn').onsubmit = e => {
      e.preventDefault();
      const level = +$('sOwnLevel').value, next = P.own({ ...(mine() ? own : null), seen: mine() && own?.seen || [], id: player.id, level, xp: level === 40 ? 0 : +$('sOwnXP').value, at: ui.now(), year: ui.year(), tier: player.medals ? tier() : +$('sOwnTier').value }, player.id);
      const wrong = !$('sOwnLevel').value || !(level >= 1 && level <= 40) ? $('sOwnLevel') : !next ? $('sOwnXP') : null;
      for (const x of [$('sOwnLevel'), $('sOwnXP')]) x.setAttribute('aria-invalid', x === wrong);
      if (wrong) return wrong.focus();
      claim(); setOwn(next); fixing = false; ui.setLevel(next.level, next.xp); if (!player.medals) ui.setTier(next.tier); take(player); ui.render(); onward();
    };
    // The form starts from what is shown, so a small difference is quick to put right.
    function fix() {
      const at = place(); fixing = true;
      $('sOwnLevel').value = at?.level ?? ''; $('sOwnXP').value = at?.xp ?? '';
      render(); $('sOwnTier').value = tier(); $('sOwnLevel').focus();
    }
    $('view-stats').addEventListener('click', async e => {
      const b = e.target.closest('[data-stats]'); if (!b) return;
      if (b.dataset.stats === 'copy') ui.toast(await ui.copy(player.id) ? ui.T().stCopied : ui.T().copyFail);
      if (b.dataset.stats === 'share') {
        const T = ui.T(), url = 'https://lvlcs2.com/p/' + player.id;
        if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: player.name + ' | LVL CS2', url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
        ui.toast(await ui.copy(url) ? T.stShared : T.copyFail);
      }
      if (b.dataset.stats === 'change' || b.dataset.stats === 'forget') {
        const say = b.dataset.stats === 'forget' && regret(ui.T().stGone);
        if (say) { me = home = null; setOwn(null); store.set('me', null); globalThis.LVL_ME.draw(); }
        turn++; player = who = null; fixing = facing = false; state = 'ask'; opened.clear(); store.set('player', null); ui.address(); ui.render(); $('sWho').value = ''; $('sWho').focus({ preventScroll: true }); scrollTo({ top: 0 }); if (say) say();
      }
      if (b.dataset.stats === 'claim') { const say = me && regret(ui.T().stYours + ': ' + player.name); claim(); take(player); ui.render(); if (say) say(); onward(); }
      if (b.dataset.stats.startsWith('duel-')) duelOut(b.dataset.stats.slice(5));
      if (b.dataset.stats === 'face') { b.disabled = true; await face(); b.disabled = false; }
      if (b.dataset.stats === 'keep') { if (isSaved(player.id)) { saved = saved.filter(x => x.id !== player.id); store.set('saved', saved); } else keep(); render(); $('sMe').querySelector('[data-stats=keep]').focus(); }
      if (b.dataset.stats === 'fold') {
        const kind = b.dataset.kind, on = !opened.has(kind), part = b.closest('section').querySelector('.tiles'); on ? opened.add(kind) : opened.delete(kind);
        b.setAttribute('aria-expanded', on); if (b.dataset.less) [b.firstChild.innerHTML, b.dataset.less] = [b.dataset.less, b.firstChild.innerHTML];
        $('sCase').painted = null;                  // changed by hand, so the next drawing starts afresh
        LVL_FOLD(part, on, v => part.classList.toggle('few', !v), [...part.querySelectorAll('li:nth-child(n + ' + (FEW + 1) + ')')]);
      }
      if (b.dataset.stats === 'pick') { opened.clear(); onward(load('id/' + b.dataset.id)); scrollTo({ top: 0 }); }
      if (b.dataset.stats === 'home') { onward(load('id/' + me.id)); scrollTo({ top: 0 }); }
      if (b.dataset.stats === 'fix') fix();
      if (b.dataset.stats === 'back') { fixing = false; render(); onward(); }
      if (b.dataset.stats === 'use') { ui.show('calc'); scrollTo({ top: 0 }); }
    });
    // A picture that does not come leaves its place empty instead of a torn sign.
    $('view-stats').addEventListener('error', e => { const img = e.target, far = img.dataset?.far; if (img.localName !== 'img') return; if (far) { delete img.dataset.far; img.src = far; } else img.classList.add('lost'); }, true);
    // The picture in the header leads to the visitor's own profile, whoever was looked at last.
    $('mine').addEventListener('click', () => { if (!me) return; ui.show('stats'); scrollTo({ top: 0 }); if (!mine()) { opened.clear(); load('id/' + me.id); } });
    // Opened: what is kept is shown at once, and read again when it is older than a few minutes.
    return { render, sync, tell, again, mark, own: () => own, matches: () => home?.p.matches || [], shown: () => state === 'shown' && player ? player.id : null, guest: visitor, linked: () => !!me && !(home && !home.p.matches?.length), read: () => !!me && !!own?.read, newest: () => newest(home?.p), open() { if (who && (state === 'loading' || Date.now() - readAt > FRESH)) load(); }, tier: () => state === 'shown' ? Math.min(6, tier() + 1) : 1 };
  }
};
