{
  const $ = id => document.getElementById(id), P = TR_PROMPTS, T = TR.TIERS;
  const byId = new Map(P.map(p => [p.id, p])), calm = matchMedia('(prefers-reduced-motion: reduce)');
  TR.learn(P);
  /* Falls back to memory when the browser blocks or fills up storage. */
  const mem = {}, store = {
    get(k) { if (k in mem) return mem[k]; try { return JSON.parse(localStorage.getItem('tr2:' + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('tr2:' + k, JSON.stringify(v)); delete mem[k]; } catch { mem[k] = v; } },
  };
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const dateText = (d, timeZone) => d.toLocaleDateString('en-CA', { month: 'long', day: 'numeric', timeZone });
  const times = pts => (pts < 0 ? '÷' : '×') + (n => n >= 10 ? n.toFixed(1) : n.toFixed(2))(TR.worth(Math.abs(pts)));

  /* game = { mode, key, ids, rounds: [{ said, name, tier }], deadline, done } */
  let game = null, cat = '', anim = null, shownPts = 0, nextAt = 0;
  const CATS = TR_CATS;
  const today = () => TR.dayOf(new Date());
  const valid = g => !!(g && Array.isArray(g.ids) && g.ids.length === TR.ROUNDS && g.ids.every(i => byId.has(i)) && Array.isArray(g.rounds) && g.rounds.length <= TR.ROUNDS && g.rounds.every(r => r && T[r.tier]));
  const load = mode => { const g = store.get(mode); return valid(g) && (mode !== 'daily' || g.key === today()) ? g : null; };
  const save = () => store.set(game.mode, game);
  /* Another tab may be further along in this same game. If so, pick up from there. */
  function sync() {
    const g = game && store.get(game.mode);
    if (!valid(g) || g.key !== game.key || g.ids.join() !== game.ids.join() || g.rounds.length < game.rounds.length) return false;
    if (g.rounds.length === game.rounds.length && g.deadline === game.deadline) return false;
    game = g; enter(); return true;
  }
  const sums = g => g.rounds.reduce((a, r) => (a.push(TR.add(a[a.length - 1], r.tier)), a), [0]);
  const total = g => { const s = sums(g); return s[s.length - 1]; };
  /* Best points for each day, whether it was played on the day or later. */
  const scores = () => { const s = store.get('scores'); return s && typeof s === 'object' ? s : {}; };
  const dayDate = day => new Date((TR.EPOCH + day) * 864e5);
  const site = TR_CONFIG.siteUrl || (/(\.vercel\.app|(^|\.)trilli?onaire\.site)$/.test(location.hostname) ? location.origin + '/' : '');
  const stats = () => Object.assign({ played: 0, streak: 0, last: null, best: 0, rPlayed: 0, rBest: 0 }, store.get('stats'));

  /* Sound: a 8-bit opening bell, plus short tones for hits and misses */
  let audio = null, muted = store.get('muted') === true;
  function tone(freq, at, len, vol, type = 'square') {
    const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }
  function play(what) {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
      if (what === 'bell') for (let i = 0; i < 6; i++) { tone(1047, i * .15, .14, .035); tone(1568, i * .15 + .03, .3, .025); }
      else if (what === 'fill') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .07, .12, .035)); }
      else { tone(196, 0, .1, .04); tone(147, .1, .2, .04); };
    } catch {}
  }
  const soundLabel = () => { $('sound').textContent = muted ? 'Sound off' : 'Sound on'; };
  soundLabel(); $('sound').onclick = () => { muted = !muted; store.set('muted', muted); soundLabel(); if (!muted) play('fill'); };

  /* Menu */
  function countdown() {
    const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.floor((m - n) / 1000));
    return [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
  }
  /* Locked until launch day, midnight local time. Add #preview to the address to play early. */
  const locked = () => today() < 0 && !TR_CONFIG.preview && location.hash !== '#preview';
  function menuNotes() {
    const shut = locked();
    for (const id of ['playDaily', 'playRandom', 'code', 'openPast']) $(id).disabled = shut;
    $('codeForm').hidden = shut;
    for (const b of $('cats').children) b.setAttribute('aria-pressed', b.value === cat);
    if (shut) {
      const d = -today() - 1;
      $('dailyNote').textContent = `Opens December 29. ${d ? d + (d === 1 ? ' day ' : ' days ') : ''}${countdown()} to go.`;
      $('randomNote').textContent = cat ? `${CATS[cat][0]} games open the same day.` : 'Random games open the same day. Pick a category or play a mix.';
      $('pastNote').textContent = 'Every daily game is kept here, starting with December 29.';
      $('playDaily').textContent = $('playRandom').textContent = 'Opens December 29';
      return;
    }
    const n = Math.max(0, today());
    $('openPast').disabled = !n;
    $('pastNote').textContent = n ? `${n === 1 ? 'One day' : n + ' days'} to pick from, back to December 29.` : 'Every daily game is kept here. The first one shows up the day after launch.';
    const d = load('daily'), r = load('random');
    $('dailyNote').textContent = d && d.done ? `You closed at ${TR.money(TR.worth(total(d)))}. Next game in ${countdown()}.`
      : d ? `You're on prompt ${Math.min(d.rounds.length + 1, 7)} of 7, and the clock is still running.` : `${dateText(new Date())}. The same seven prompts for everyone, one try a day.`;
    $('playDaily').textContent = d && d.done ? "See today's results" : d ? "Resume today's game" : "Play today's game";
    const open = r && !r.done && (r.key.length === 6 ? r.key[0] : '') === cat, name = cat ? CATS[cat][0] : '';
    $('randomNote').textContent = open ? `Game ${r.key} is still open on prompt ${Math.min(r.rounds.length + 1, 7)} of 7.` : name ? `Seven prompts from ${name}. Play as many as you like.` : 'Seven prompts pulled at random, or pick a category.';
    $('playRandom').textContent = open ? 'Resume random game' : name ? `Play ${name}` : 'Play a random game';
  }
  function showMenu() {
    checking = null; game = null; anim = null; $('game').hidden = $('past').hidden = true; $('menu').hidden = false; document.querySelector('footer').hidden = false; $('where').textContent = dateText(new Date()); $('codeMsg').textContent = '';
    $('statsMsg').textContent = ''; menuNotes();
    const s = stats(), live = s.last !== null && today() - s.last <= 1 ? s.streak : 0;
    $('stats').replaceChildren(...[['Daily games', s.played], ['Day streak', live], ['Best daily', s.played ? TR.money(TR.worth(s.best)) : '–'], ['Best random', s.rPlayed ? TR.money(TR.worth(s.rBest)) : '–']]
      .map(([k, v]) => { const d = el('div'); d.append(el('dt', k), el('dd', v)); return d; }));
    paint(); scrollTo(0, 0);
  }

  function showPast() {
    if (locked()) return;
    checking = null; game = null; anim = null; $('game').hidden = $('menu').hidden = true; $('past').hidden = false; document.querySelector('footer').hidden = true; $('where').textContent = 'Past games';
    const s = scores(), open = load('past'), n = Math.max(0, today());
    $('days').replaceChildren(...Array.from({ length: n }, (_, i) => n - 1 - i).map(day => {
      const li = el('li'), b = el('button'); b.type = 'button';
      b.append(el('span', dayDate(day).toLocaleDateString('en-CA', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })),
        el('b', open && !open.done && open.key === day ? 'Resume' : day in s ? TR.money(TR.worth(s[day])) : 'Play'));
      b.onclick = () => { const g = load('past'); if (g && !g.done && g.key === day) { game = g; enter(); } else start('past', day, TR.daily(P, day)); };
      li.append(b); return li;
    }));
    paint(); scrollTo(0, 0);
  }

  /* Playing */
  function start(mode, key, prompts) { game = { mode, key, ids: prompts.map(p => p.id), rounds: [], deadline: null, done: false }; save(); store.set('seen', [...new Set([...game.ids, ...seen()])].slice(0, 200)); play('bell'); enter(); }
  function openDaily() { const g = load('daily'); if (g) { game = g; enter(); } else start('daily', today(), TR.daily(P, today())); }
  /* Remembers which prompts and random games came up, so new games don't repeat them. */
  const kept = k => { const s = store.get(k); return Array.isArray(s) ? s : []; }, seen = () => kept('seen');
  function newRandom() {
    const d = load('daily'), used = kept('codes').filter(c => typeof c === 'string' && TR.validCode(c, CATS));
    const c = TR.newCode(P, [...seen().slice(0, 7), ...(d && d.done ? [] : TR.daily(P, today())), ...seen().slice(7)], cat, used);
    store.set('codes', [c, ...used].slice(0, 120)); start('random', c, TR.random(P, c));
  }
  function enter() {
    $('menu').hidden = $('past').hidden = true; $('game').hidden = false; document.querySelector('footer').hidden = true; anim = null; scrollTo(0, 0);
    $('where').textContent = game.mode === 'daily' ? "Today's game" : game.mode === 'past' ? dateText(dayDate(game.key), 'UTC') : 'Game ' + game.key;
    trades();
    if (game.done) finish(false);
    else if (game.deadline || !game.rounds.length) ask();
    else filled(false);
  }
  const prompt = () => byId.get(game.ids[game.rounds.length]);
  function ask() {
    checking = null; held = 0; $('answer').readOnly = false;
    if (!game.deadline) { game.deadline = Date.now() + TR.SECONDS * 1000; save(); }
    $('round').textContent = `Prompt ${game.rounds.length + 1} of ${TR.ROUNDS}`;
    $('prompt').textContent = prompt().q;
    $('order').hidden = false; $('next').hidden = true; $('result').replaceChildren(); $('reject').textContent = ''; $('answer').value = '';
    document.querySelector('.clock').hidden = document.querySelector('.bar').hidden = false;
    net(total(game)); paint(); tick();
    if (game && game.deadline) $('answer').focus({ preventScroll: true });
  }
  function tick() {
    if (!game || !game.deadline || checking) return;
    const left = (game.deadline - Date.now()) / 1000;
    if (left <= 0) {
      /* A good answer still in the box at the bell counts. */
      const said = $('answer').value.trim(), hit = said && TR.match(prompt(), said);
      if (said && !hit && canCheck(said)) return check(said, true);
      return settle(hit ? { said, name: hit.name, tier: hit.tier } : late);
    }
    const n = Math.min(TR.SECONDS, Math.ceil(left));
    $('secs').textContent = '0:' + String(n).padStart(2, '0'); $('fill').style.width = Math.min(100, left / TR.SECONDS * 100) + '%';
    document.querySelector('.clock').classList.toggle('low', n <= 7);
  }
  /* Answers that aren't on our lists go to the AI referee (api/judge.js) when the site has one. The clock stops while it thinks. */
  const late = { said: '', name: '', tier: 'x' }, verdicts = new Map();
  let checking = null, held = 0, noJudge = false, slow = 0, lost = 0, restUntil = 0;
  const verdict = said => verdicts.get(prompt().id + ' ' + TR.norm(said));
  const canCheck = said => { const a = TR.norm(said); return a.length > 1 && a.length <= 40 && !verdict(said) && (!noJudge || Date.now() > restUntil && TRLookup.can(prompt())); };
  /* The AI first. Where there isn't one, or it's stuck, look the answer up on Wikipedia. */
  async function judge(id, said) {
    const v = noJudge ? null : await askAI(id, said);
    if (v || Date.now() < restUntil || !TRLookup.can(byId.get(id))) return v;
    const signal = AbortSignal.timeout(3000);
    try {
      const r = await TRLookup.lookup(byId.get(id), said, async u => { const r = await fetch(u, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); return r.json(); });
      lost = 0; if (r) verdicts.set(id + ' ' + TR.norm(said), r); return r;
    } catch { if (++lost > 1) { restUntil = Date.now() + 60000; lost = 0; } return null; }
  }
  async function askAI(id, said) {
    const a = TR.norm(said);
    try {
      const r = await fetch(`api/judge?p=${id}&a=${encodeURIComponent(a)}`, { signal: AbortSignal.timeout(4000) });
      if (r.status === 404 || r.status === 503 || r.status === 403) { noJudge = true; return null; }
      if (!r.ok) return null;
      const v = await r.json(); if (!v || typeof v.ok !== 'boolean' || v.ok && !(typeof v.name === 'string' && v.name && v.tier in T && v.tier !== 'x')) return null;
      slow = 0; verdicts.set(id + ' ' + a, v); return v;
    } catch { if (++slow > 1) noJudge = true; return null; }
  }
  async function check(said, bell) {
    const me = checking = {}, id = prompt().id, t0 = Date.now();
    $('reject').textContent = `Checking “${said}”…`; $('answer').readOnly = true;
    const v = await judge(id, said);
    if (checking !== me) return;
    checking = null; $('answer').readOnly = false;
    if (!game || !game.deadline || prompt().id !== id) return;
    /* Up to six seconds per prompt, so wrong guesses can't be used to buy thinking time. */
    const stop = Math.min(Date.now() - t0, 6000 - held); held += stop;
    if (v && v.ok) return accept(said, v);
    if (bell) return settle(late);
    game.deadline += stop; save(); miss(said, v);
  }
  /* If the referee names something that is on our list, our own rating wins. */
  function accept(said, v) { const hit = TR.match(prompt(), v.name) || v; settle({ said, name: hit.name, tier: hit.tier }); }
  function miss(said, v) {
    $('reject').textContent = v ? `“${said}” doesn't fit this one. Try another.` : `“${said}” isn't on our list. Try another.`; play('reject');
    $('answer').select(); tick();
  }
  function submit(e) {
    e.preventDefault();
    if (!game || !game.deadline || checking) return;
    const said = $('answer').value.trim(); if (!said) return;
    if (Date.now() >= game.deadline) return tick();
    if (sync()) return;
    const hit = TR.match(prompt(), said);
    if (hit) return settle({ said, name: hit.name, tier: hit.tier });
    const v = verdict(said);
    if (v) return v.ok ? accept(said, v) : miss(said, v);
    if (canCheck(said)) check(said); else miss(said);
  }
  function settle(r) {
    if (sync()) return;
    const from = total(game);
    game.rounds.push(r); game.deadline = null;
    if (game.rounds.length === TR.ROUNDS) { game.done = true; record(); }
    play(game.done ? 'bell' : r.tier === 'x' ? 'reject' : 'fill'); save(); trades(); nextAt = Date.now() + 350;
    anim = calm.matches ? null : { from, t0: performance.now() };
    filled(true);
  }
  function record() {
    const s = stats(), pts = total(game);
    if (game.mode !== 'random') { const all = scores(); all[game.key] = Math.max(all[game.key] || 0, pts); store.set('scores', all); }
    if (game.mode === 'past') return;
    if (game.mode === 'daily') { if (s.last !== null && game.key <= s.last) return; s.played++; s.streak = s.last !== null && game.key - s.last === 1 ? s.streak + 1 : 1; s.last = game.key; s.best = Math.max(s.best, pts); }
    else { s.rPlayed++; s.rBest = Math.max(s.rBest, pts); }
    store.set('stats', s);
  }
  function filled(fresh) {
    const i = game.rounds.length - 1, r = game.rounds[i], p = byId.get(game.ids[i]), t = T[r.tier], s = sums(game);
    $('round').textContent = `Prompt ${i + 1} of ${TR.ROUNDS}`; $('secs').textContent = ''; $('fill').style.width = '0';
    $('prompt').textContent = p.q; $('order').hidden = true; $('reject').textContent = '';
    const out = [];
    if (r.tier === 'x') out.push(el('p', 'Out of time', 'big x'), el('p', s[i] ? `The bear drags you from ${TR.money(TR.worth(s[i]))} down to ${TR.money(TR.worth(s[i + 1]))}.` : "The bear showed up, but you can't fall below $1."));
    else out.push(el('p', r.name, 'big'), el('p', `${t.name}, ${times(t.pts)}`, r.tier), el('p', `${TR.money(TR.worth(s[i]))} is now ${TR.money(TR.worth(s[i + 1]))}.`));
    if (r.tier !== 'u') {
      const rare = TR.index(p).list.filter(a => a.tier === 'u').slice(0, 3).map(a => a.name);
      out.push(el('p', `${rare.length > 1 ? 'Unicorns' : 'The unicorn'} here: ${rare.join(', ')}${p.t.u.split(';').length > 3 ? ' and others' : ''}.`, 'dim'));
    }
    $('result').replaceChildren(...out);
    $('next').hidden = false; $('next').textContent = game.done ? 'See your results' : 'Next prompt';
    net(s[i + 1]); paint(); if (fresh) $('next').focus({ preventScroll: true });
  }
  function next() {
    if (!game || game.deadline || Date.now() < nextAt) return;
    anim = null; if (game.done) finish(true); else ask();
  }
  function shareText() {
    const name = game.mode !== 'random' ? 'Trillionaire, ' + dateText(dayDate(game.key), 'UTC') : 'Trillionaire, game ' + game.key;
    const url = site && site + (game.mode === 'random' ? '?game=' + game.key : '');
    return [name, `Closed at ${TR.money(TR.worth(total(game)))} (${total(game)}/700)`, game.rounds.map(r => T[r.tier].sq).join(''), url].filter(Boolean).join('\n');
  }
  /* Opens the phone's share sheet when there is one, otherwise copies the text. */
  async function share(text, msg) {
    msg.textContent = '';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied. Paste it anywhere.'; }
    catch { const a = el('textarea'); a.rows = 5; a.readOnly = true; a.value = text; a.setAttribute('aria-label', 'Text to share'); msg.replaceChildren(a); a.select(); }
  }
  function statsText() {
    const s = stats(), live = s.last !== null && today() - s.last <= 1 ? s.streak : 0, top = Math.max(s.best, s.rBest);
    return ['My Trillionaire record', `Daily games: ${s.played}`, `Day streak: ${live}`, `Best net worth: ${TR.money(TR.worth(top))}`, site].filter(Boolean).join('\n');
  }
  function finish(fresh) {
    const pts = total(game);
    document.querySelector('.clock').hidden = document.querySelector('.bar').hidden = true;
    $('order').hidden = $('next').hidden = true; $('reject').textContent = '';
    $('prompt').textContent = pts === 700 ? 'You made the full trillion' : 'Closing bell';
    const best = game.rounds.reduce((a, r) => T[r.tier].pts > T[a.tier].pts ? r : a);
    const acts = el('div', null, 'acts'), copy = el('button', 'Share your result', 'go'), again = el('button', cat ? `Play more ${CATS[cat][0]}` : 'Play a random game', 'go alt'), past = el('button', 'Pick another day'), menu = el('button', 'Back to menu'), msg = el('p', '', 'dim');
    [copy, again, past, menu].forEach(b => b.type = 'button'); msg.setAttribute('role', 'status');
    copy.onclick = () => share(shareText(), msg);
    again.onclick = newRandom; past.onclick = showPast; past.hidden = game.mode !== 'past'; menu.onclick = showMenu; acts.append(copy, msg, past, again, menu);
    $('result').replaceChildren(el('p', TR.money(TR.worth(pts)), 'big'), el('p', `${pts} of 700 points`), el('p', game.rounds.map(r => T[r.tier].sq).join(' ')),
      ...(best.tier === 'x' ? [] : [el('p', `Best answer: ${best.name}, ${T[best.tier].name.toLowerCase()}.`, 'dim')]),
      ...(game.mode === 'random' ? [el('p', `Send code ${game.key} to a friend and they get the same seven prompts.`, 'dim')] : []), acts);
    net(pts); paint(); if (fresh) { scrollTo(0, 0); copy.focus({ preventScroll: true }); }
  }
  function trades() {
    const s = sums(game);
    $('log').hidden = !game.rounds.length; $('log').className = game.done ? 'card' : 'card mid';
    $('trades').replaceChildren(...game.rounds.map((r, i) => {
      const li = el('li'), q = byId.get(game.ids[i]).q.replace(/^Name (someone )?/, (m, a) => a ? 'Someone ' : '').replace(/^./, c => c.toUpperCase());
      li.append(el('span', q), el('b', r.name || 'None'), el('b', TR.money(TR.worth(s[i + 1]))), el('i', `${T[r.tier].name} ${times(T[r.tier].pts)}`, r.tier));
      return li;
    }).reverse());
  }
  const net = pts => { $('net').textContent = TR.money(TR.worth(Math.abs(pts))); };

  /* Scene */
  function paint() {
    const c = $('scene'), d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const now = performance.now(), wide = w > 760, to = game ? total(game) : 0;
    shownPts = to;
    if (anim) { const k = (now - anim.t0) / 1300; if (k >= 1) anim = null; else shownPts = anim.from + (to - anim.from) * k * k * (3 - 2 * k); }
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    TRScene.draw(x, w, h, { pts: shownPts, t: calm.matches ? 0 : now / 1000, scale: wide && h > 640 ? 4 : 3, x: wide ? (game ? .74 : .9) : .7, shop: wide ? .04 : .03, hold: wide ? .16 : .04, fire: !!anim && to > anim.from, bear: !!game && game.rounds.length > 0 && game.rounds[game.rounds.length - 1].tier === 'x', marks: !!game, font: wide ? 22 : 18 });
  }
  let last = 0;
  function loop(now) { requestAnimationFrame(loop); if (now - last > (anim ? 30 : 80) && !(calm.matches && !anim)) { last = now; paint(); } }
  requestAnimationFrame(loop);
  const sizes = new ResizeObserver(() => paint()); sizes.observe($('scene'));
  if (document.fonts) document.fonts.ready.then(paint);

  /* Category buttons */
  cat = store.get('cat'); if (!(cat in CATS)) cat = '';
  $('cats').append(...[['', 'Mix'], ...Object.entries(CATS).map(([k, c]) => [k, c[0]])].map(([k, label]) => {
    const b = el('button', label); b.type = 'button'; b.value = k; b.onclick = () => { cat = k; store.set('cat', k); menuNotes(); }; return b;
  }));

  /* Vercel's cookie-free visit counter. Only on the live site, and it needs Analytics turned on in Vercel. */
  if (site && location.protocol === 'https:' && location.href.startsWith(site)) { const v = el('script'); v.defer = true; v.src = '/_vercel/insights/script.js'; document.head.append(v); }

  /* Fixed furniture */
  const row = Object.entries(T).filter(([k]) => k !== 'x');
  $('prices').tBodies[0].append(...row.map(([k, t]) => { const tr = el('tr'); tr.append(el('td', t.name, k), el('td', t.pts), el('td', times(t.pts))); return tr; }));
  if (/^[A-Za-z0-9._]{1,30}$/.test(TR_CONFIG.instagram)) { $('insta').href = 'https://www.instagram.com/' + TR_CONFIG.instagram + '/'; $('insta').textContent = 'Follow @' + TR_CONFIG.instagram + ' on Instagram'; $('insta').hidden = false; }

  addEventListener('storage', () => { if (game) sync(); else menuNotes(); });
  addEventListener('hashchange', menuNotesIfMenu);
  function menuNotesIfMenu() { if (!game) menuNotes(); }
  function loadCode(raw) {
    if (locked()) return;
    const c = TR.cleanCode(raw);
    if (!TR.validCode(c, CATS)) { $('codeMsg').textContent = 'That code doesn\'t look right. They have five or six letters and numbers, like K7MPX.'; return; }
    $('code').value = ''; start('random', c, TR.random(P, c));
  }
  $('openPast').onclick = showPast; $('pastBack').onclick = showMenu; $('shareStats').onclick = () => share(statsText(), $('statsMsg'));
  $('home').onclick = showMenu; $('playDaily').onclick = openDaily; $('next').onclick = next; $('order').onsubmit = submit;
  $('playRandom').onclick = () => { const r = load('random'); if (r && !r.done && (r.key.length === 6 ? r.key[0] : '') === cat) { game = r; enter(); } else newRandom(); };
  $('codeForm').onsubmit = e => { e.preventDefault(); loadCode($('code').value); };
  setInterval(tick, 100);
  setInterval(() => { if (!game) menuNotes(); }, 1000);
  addEventListener('visibilitychange', () => { if (!document.hidden) game ? tick() : menuNotes(); });

  showMenu();
  const linked = new URLSearchParams(location.search).get('game');
  if (linked) $('code').value = TR.cleanCode(linked);
}
