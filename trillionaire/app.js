{
  const $ = id => document.getElementById(id), P = TR_PROMPTS, T = TR.TIERS;
  const byId = new Map(P.map(p => [p.id, p])), calm = matchMedia('(prefers-reduced-motion: reduce)');
  TR.learn(P);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('tr:' + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('tr:' + k, JSON.stringify(v)); } catch {} },
  };
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const dateText = (d, timeZone) => d.toLocaleDateString('en-CA', { month: 'long', day: 'numeric', timeZone });
  const clock = d => [d.getHours(), d.getMinutes(), d.getSeconds()].map(x => String(x).padStart(2, '0')).join(':');
  const times = pts => '×' + (n => n >= 10 ? n.toFixed(1) : n.toFixed(2))(TR.worth(pts));

  /* game = { mode, key, ids, rounds: [{ said, name, tier }], deadline, done } */
  let game = null, held = {}, anim = null, live = 0, nextAt = 0, ohlc = [], cross = null;
  const today = () => TR.dayOf(new Date());
  const valid = g => !!(g && Array.isArray(g.ids) && g.ids.length === TR.ROUNDS && g.ids.every(i => byId.has(i)) && Array.isArray(g.rounds) && g.rounds.length <= TR.ROUNDS && g.rounds.every(r => r && T[r.tier]));
  const load = mode => { const g = held[mode] || store.get(mode); return valid(g) && (mode === 'random' || g.key === today()) ? g : null; };
  const save = () => { held[game.mode] = game; store.set(game.mode, game); };
  const sums = g => g.rounds.reduce((a, r) => (a.push(a[a.length - 1] + T[r.tier].pts), a), [0]);
  const total = g => { const s = sums(g); return s[s.length - 1]; };
  const stats = () => Object.assign({ played: 0, streak: 0, last: null, best: 0, rPlayed: 0, rBest: 0 }, held.stats || store.get('stats'));

  /* Sound: a struck exchange bell, plus short fill and reject tones */
  let audio = null, muted = store.get('muted') === true;
  function tone(freq, at, len, vol, type = 'sine') {
    const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }
  function play(what) {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
      if (what === 'bell') for (let i = 0; i < 6; i++) [[1, .09], [2.01, .06], [2.76, .05], [5.4, .025], [8.9, .012]].forEach(([m, v], k) => tone(620 * m, i * .17, 1.5 / (k + 1), v));
      else if (what === 'fill') { tone(880, 0, .12, .07, 'triangle'); tone(1320, .08, .2, .07, 'triangle'); }
      else tone(170, 0, .2, .1, 'triangle');
    } catch {}
  }
  const soundLabel = () => { $('sound').textContent = muted ? 'Sound off' : 'Sound on'; };
  soundLabel(); $('sound').onclick = () => { muted = !muted; store.set('muted', muted); soundLabel(); if (!muted) play('fill'); };

  /* Menu */
  function countdown() {
    const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.floor((m - n) / 1000));
    return [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
  }
  function menuNotes() {
    const d = load('daily'), r = load('random');
    $('dailyNote').textContent = d && d.done ? `You closed at ${TR.money(TR.worth(total(d)))}. Next game in ${countdown()}.`
      : d ? `You're on prompt ${Math.min(d.rounds.length + 1, 7)} of 7, and the clock is still running.` : `${dateText(new Date())}. The same seven prompts for everyone, one try a day.`;
    $('playDaily').textContent = d && d.done ? "See today's results" : d ? "Resume today's game" : "Play today's game";
    const open = r && !r.done;
    $('randomNote').textContent = open ? `Game ${r.key} is still open on prompt ${Math.min(r.rounds.length + 1, 7)} of 7.` : 'Seven prompts pulled at random. Play as many as you like.';
    $('playRandom').textContent = open ? 'Resume random game' : 'Play a random game';
  }
  function showMenu() {
    game = null; anim = null; $('game').hidden = true; $('menu').hidden = false; $('where').textContent = dateText(new Date()); $('codeMsg').textContent = '';
    menuNotes();
    const s = stats(), live = s.last !== null && today() - s.last <= 1 ? s.streak : 0;
    $('stats').replaceChildren(...[['Daily games', s.played], ['Day streak', live], ['Best daily', s.played ? TR.money(TR.worth(s.best)) : '–'], ['Best random', s.rPlayed ? TR.money(TR.worth(s.rBest)) : '–']]
      .map(([k, v]) => { const d = el('div'); d.append(el('dt', k), el('dd', v)); return d; }));
    paint(); scrollTo(0, 0);
  }

  /* Playing */
  function start(mode, key, prompts) { game = { mode, key, ids: prompts.map(p => p.id), rounds: [], deadline: null, done: false }; save(); play('bell'); enter(); }
  function openDaily() { const g = load('daily'); if (g) { game = g; enter(); } else start('daily', today(), TR.daily(P, today())); }
  function newRandom() { const d = load('daily'); start(...(c => ['random', c, TR.random(P, c)])(TR.newCode(P, d && d.done ? [] : TR.daily(P, today())))); }
  function enter() {
    $('menu').hidden = true; $('game').hidden = false; anim = null; scrollTo(0, 0);
    $('where').textContent = game.mode === 'daily' ? "Today's game" : 'Game ' + game.key;
    trades();
    if (game.done) finish(false);
    else if (game.deadline || !game.rounds.length) ask();
    else filled(false);
  }
  const prompt = () => byId.get(game.ids[game.rounds.length]);
  function ask() {
    if (!game.deadline) { game.deadline = Date.now() + TR.SECONDS * 1000; save(); }
    $('round').textContent = `Prompt ${game.rounds.length + 1} of ${TR.ROUNDS}`;
    $('prompt').textContent = prompt().q;
    $('order').hidden = $('terms').hidden = false; $('next').hidden = true; $('result').replaceChildren(); $('reject').textContent = ''; $('answer').value = '';
    document.querySelector('.clock').hidden = document.querySelector('.bar').hidden = false;
    net(total(game)); paint(); tick();
    if (game && game.deadline) $('answer').focus({ preventScroll: true });
  }
  function tick() {
    if (!game || !game.deadline) return;
    const left = (game.deadline - Date.now()) / 1000;
    if (left <= 0) return settle({ said: '', name: '', tier: 'x' });
    const n = Math.min(TR.SECONDS, Math.ceil(left));
    $('secs').textContent = '0:' + String(n).padStart(2, '0'); $('fill').style.width = Math.min(100, left / TR.SECONDS * 100) + '%';
    document.querySelector('.clock').classList.toggle('low', n <= 7);
  }
  function submit(e) {
    e.preventDefault();
    if (!game || !game.deadline) return;
    const said = $('answer').value.trim(); if (!said) return;
    if (Date.now() >= game.deadline) return tick();
    const hit = TR.match(prompt(), said);
    if (hit) return settle({ said, name: hit.name, tier: hit.tier });
    game.deadline -= TR.PENALTY * 1000; save();
    $('reject').textContent = `“${said}” isn't on our list. 5 seconds lost, try another.`; play('reject');
    $('answer').select(); tick();
  }
  function settle(r) {
    const from = game.rounds.length * TRChart.PER;
    r.at = clock(new Date()); game.rounds.push(r); game.deadline = null;
    if (game.rounds.length === TR.ROUNDS) { game.done = true; record(); }
    play(game.done ? 'bell' : r.tier === 'x' ? 'reject' : 'fill'); save(); trades(); nextAt = Date.now() + 350;
    anim = calm.matches ? null : { from, t0: performance.now() };
    filled(true);
  }
  function record() {
    const s = stats(), pts = total(game);
    if (game.mode === 'daily') { s.played++; s.streak = s.last !== null && game.key - s.last === 1 ? s.streak + 1 : 1; s.last = game.key; s.best = Math.max(s.best, pts); }
    else { s.rPlayed++; s.rBest = Math.max(s.rBest, pts); }
    held.stats = s; store.set('stats', s);
  }
  function filled(fresh) {
    const i = game.rounds.length - 1, r = game.rounds[i], p = byId.get(game.ids[i]), t = T[r.tier], s = sums(game);
    $('round').textContent = `Prompt ${i + 1} of ${TR.ROUNDS}`; $('secs').textContent = ''; $('fill').style.width = '0';
    $('prompt').textContent = p.q; $('order').hidden = $('terms').hidden = true; $('reject').textContent = '';
    const out = [];
    if (r.tier === 'x') out.push(el('p', 'Order expired', 'dim'), el('p', 'Out of time', 'big x'), el('p', `No trade this round. You stay at ${TR.money(TR.worth(s[i]))}.`));
    else out.push(el('p', `Order filled${r.at ? ' at ' + r.at : ''}`, 'dim'), el('p', r.name, 'big'), el('p', `${t.name}, ${times(t.pts)}`, r.tier), el('p', `${TR.money(TR.worth(s[i]))} is now ${TR.money(TR.worth(s[i + 1]))}.`));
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
    const name = game.mode === 'daily' ? 'Trillionaire, ' + dateText(new Date((TR.EPOCH + game.key) * 864e5), 'UTC') : 'Trillionaire, game ' + game.key;
    const url = TR_CONFIG.siteUrl && TR_CONFIG.siteUrl + (game.mode === 'random' ? '?game=' + game.key : '');
    return [name, `Closed at ${TR.money(TR.worth(total(game)))} (${total(game)}/700)`, game.rounds.map(r => T[r.tier].sq).join(''), url].filter(Boolean).join('\n');
  }
  function finish(fresh) {
    const pts = total(game);
    document.querySelector('.clock').hidden = document.querySelector('.bar').hidden = true;
    $('order').hidden = $('terms').hidden = $('next').hidden = true; $('reject').textContent = '';
    $('prompt').textContent = pts === 700 ? 'You made the full trillion' : 'The market is closed';
    const best = game.rounds.reduce((a, r) => T[r.tier].pts > T[a.tier].pts ? r : a);
    const acts = el('div', null, 'acts'), copy = el('button', 'Copy result to share', 'go'), again = el('button', 'Play a random game', 'go alt'), menu = el('button', 'Back to menu'), msg = el('p', '', 'dim');
    [copy, again, menu].forEach(b => b.type = 'button'); msg.setAttribute('role', 'status');
    copy.onclick = async () => {
      const text = shareText();
      try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied. Paste it anywhere.'; }
      catch { const a = el('textarea'); a.rows = 5; a.readOnly = true; a.value = text; a.setAttribute('aria-label', 'Your result'); msg.replaceChildren(a); a.select(); }
    };
    again.onclick = newRandom; menu.onclick = showMenu; acts.append(copy, msg, again, menu);
    $('result').replaceChildren(el('p', TR.money(TR.worth(pts)), 'big'), el('p', `${pts} of 700 points`), el('p', game.rounds.map(r => T[r.tier].sq).join(' ')),
      ...(best.tier === 'x' ? [] : [el('p', `Best trade: ${best.name}, ${T[best.tier].name.toLowerCase()}.`, 'dim')]),
      ...(game.mode === 'random' ? [el('p', `Send code ${game.key} to a friend and they get the same seven prompts.`, 'dim')] : []), acts);
    net(pts); paint(); if (fresh) { scrollTo(0, 0); copy.focus({ preventScroll: true }); }
  }
  function trades() {
    const s = sums(game);
    $('log').hidden = !game.rounds.length;
    $('trades').replaceChildren(...game.rounds.map((r, i) => {
      const tr = el('tr'); tr.append(el('td', r.at || '–'), el('td', byId.get(game.ids[i]).q.replace(/^Name (someone )?/, (m, a) => a ? 'Someone ' : '').replace(/^./, c => c.toUpperCase())), el('td', r.name || 'None'), el('td', `${T[r.tier].name} ${times(T[r.tier].pts)}`, r.tier), el('td', TR.money(TR.worth(s[i + 1]))));
      return tr;
    }).reverse());
  }
  function net(pts) {
    const w = TR.worth(pts), cs = TRChart.candles(sums(game), game.mode + game.key), m = p => TR.money(TR.worth(p));
    const pc = (w - 1) * 100, big = pc >= 1e6 ? TR.money(pc).slice(1) : pc.toLocaleString('en-CA', { maximumFractionDigits: pc < 1000 ? 2 : 0 });
    $('net').textContent = m(pts); $('change').textContent = pts ? `▲ ${TR.money(w - 1)} (${big}%)` : 'Unchanged';
    $('change').className = pts ? 'v' : 'x';
    ohlc = [0, Math.max(0, ...cs.map(c => c.h)), Math.min(0, ...cs.map(c => c.l)), pts].map(m); showOhlc(null); market();
  }
  function showOhlc(c) {
    const v = c ? [c.o, c.h, c.l, c.c].map(p => TR.money(TR.worth(p))) : ohlc;
    $('ohlc').replaceChildren(...['Open', 'High', 'Low', 'Last'].map((k, i) => { const d = el('div'); d.append(el('dt', c && i === 3 ? 'Close' : k), el('dd', v[i])); return d; }));
  }
  function market() { if (game) { $('market').textContent = `${game.done ? 'Market closed' : 'Market open'}  ${clock(new Date())}`; $('market').className = game.done ? 'shut' : ''; } }

  /* Charts */
  function fit(c) {
    const r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null;
    if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return [x, w, h];
  }
  function paint() {
    if (!game) { const f = fit($('heroChart')); if (f) TRChart.draw(...f, [0, 45, 70, 130, 190, 330, 480, 700], { seed: 'hero', pro: true }); return; }
    const f = fit($('chart')); if (!f) return;
    const n = game.rounds.length * TRChart.PER; let shown = n;
    if (anim) { const k = (performance.now() - anim.t0) / 900; if (k >= 1) anim = null; else shown = anim.from + (n - anim.from) * k; }
    const over = TRChart.draw(...f, sums(game), { pro: true, cross, seed: game.mode + game.key, shown, live: game.deadline && !calm.matches ? live : null });
    if (cross) showOhlc(over);
    if (anim) requestAnimationFrame(paint);
  }
  $('chart').onpointermove = e => { cross = { x: e.offsetX, y: e.offsetY }; if (!anim) paint(); };
  $('chart').onpointerleave = $('chart').onpointercancel = () => { cross = null; if (game) { showOhlc(null); if (!anim) paint(); } };
  const sizes = new ResizeObserver(() => paint()); sizes.observe($('heroChart')); sizes.observe($('chart'));
  if (document.fonts) document.fonts.ready.then(paint);

  /* Fixed furniture */
  const row = Object.entries(T).filter(([k]) => k !== 'x');
  $('prices').tBodies[0].append(...row.map(([k, t]) => { const tr = el('tr'); tr.append(el('td', t.name, k), el('td', t.pts), el('td', times(t.pts))); return tr; }));
  for (let i = 0; i < 8; i++) for (const [k, t] of row) { const s = el('span'); s.append(el('b', t.name, k), ' ', el('b', '▲ ' + times(t.pts), 'v')); $('tape').firstElementChild.append(s); }
  if (/^[A-Za-z0-9._]{1,30}$/.test(TR_CONFIG.instagram)) { $('insta').href = 'https://www.instagram.com/' + TR_CONFIG.instagram + '/'; $('insta').textContent = 'Instagram'; $('insta').hidden = false; }

  function loadCode(raw) {
    const c = TR.cleanCode(raw);
    if (!TR.validCode(c)) { $('codeMsg').textContent = 'Codes are five letters and numbers, like K7MPX.'; return; }
    $('code').value = ''; start('random', c, TR.random(P, c));
  }
  $('home').onclick = showMenu; $('playDaily').onclick = openDaily; $('next').onclick = next; $('order').onsubmit = submit;
  $('playRandom').onclick = () => { const r = load('random'); if (r && !r.done) { game = r; enter(); } else newRandom(); };
  $('codeForm').onsubmit = e => { e.preventDefault(); loadCode($('code').value); };
  setInterval(tick, 100);
  setInterval(() => { game ? market() : menuNotes(); }, 1000);
  setInterval(() => { if (game && game.deadline && !anim) { live = Math.max(-7, Math.min(7, live * .7 + (Math.random() - .5) * 7)); paint(); } }, 300);
  addEventListener('visibilitychange', () => { if (!document.hidden) game ? tick() : menuNotes(); });

  showMenu();
  const linked = new URLSearchParams(location.search).get('game');
  if (linked) $('code').value = TR.cleanCode(linked);
}
