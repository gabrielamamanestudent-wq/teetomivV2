/* Game rules: matching, scoring, picking prompts. No DOM in here. */
(function (root) {
  const ROUNDS = 7, SECONDS = 25, EPOCH = Date.UTC(2026, 11, 31) / 864e5;
  const TIERS = {
    b: { name: 'Blue chip', pts: 10, sq: '🟥' }, m: { name: 'Mid cap', pts: 30, sq: '🟧' },
    s: { name: 'Small cap', pts: 60, sq: '🟨' }, v: { name: 'Deep value', pts: 85, sq: '🟩' },
    u: { name: 'Unicorn', pts: 100, sq: '🦄' }, x: { name: 'Bear', pts: -30, sq: '🐻' },
  };
  /* A missed prompt loses points, but nobody drops below the $1 start. */
  const add = (total, tier) => Math.max(0, total + TIERS[tier].pts);
  const worth = pts => Math.pow(10, 12 * pts / (ROUNDS * 100));

  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/&/g, ' and ').replace(/\+\+/g, ' plus plus').replace(/#/g, ' sharp ').replace(/['’`.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^the (?=.)/, '');
  const FILL = /\b(inc|corp|corporation|company|co|ltd|llc|plc|group|and|the|a|of)\b/g;
  const loose = s => norm(s).replace(FILL, ' ').replace(/\s+/g, '');

  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      }
      p2 = p; p = c;
    }
    return p[b.length];
  }

  const cache = {}, known = new Set();
  function index(p) {
    if (cache[p.id]) return cache[p.id];
    const list = [], exact = new Map(), soft = new Map();
    for (const tier of Object.keys(p.t)) for (const raw of p.t[tier].split(';')) {
      if (!raw) continue;
      const names = raw.split('='), a = { name: names[0], tier };
      list.push(a);
      for (const n of names) {
        const k = norm(n), l = loose(n);
        if (k && !exact.has(k)) exact.set(k, a);
        if (l && !soft.has(l)) soft.set(l, a);
      }
    }
    if (p.people) {
      const by = new Map();
      for (const a of list) { const k = norm(a.name), s = k.slice(k.lastIndexOf(' ') + 1); by.set(s, by.has(s) ? null : a); }
      for (const [s, a] of by) if (a && s.length > 2 && s !== 'jr' && !exact.has(s)) exact.set(s, a);
    }
    /* Extra answers from public lists. Anything already in the hand-made list keeps its own tier. */
    const extra = new Map(), extraSoft = new Map();
    for (const raw of (p.more || '').split(';')) {
      if (!raw) continue;
      const names = raw.split('='), known = names.map(n => exact.get(norm(n))).find(Boolean), a = known || { name: names[0], tier: 'v' };
      for (const n of names) {
        const k = norm(n), l = loose(n);
        if (k && !exact.has(k) && !extra.has(k)) extra.set(k, a);
        if (l.length > 2 && !soft.has(l) && !extraSoft.has(l)) extraSoft.set(l, a);
      }
    }
    return cache[p.id] = { list, exact, soft, extra, extraSoft };
  }
  /* Real words that sit one typo away from an answer but mean something else. */
  'zambia iran iraq austria australia niger nigeria slovakia slovenia mauritania mauritius paraguay uruguay'
    .split(' ').forEach(w => known.add(w));
  const learn = prompts => prompts.forEach(p => index(p).exact.forEach((_, k) => known.add(k)));

  function match(p, input) {
    const a = find(p, input), words = norm(input).split(' ');
    /* "Japanese yen" and "Polish zloty" count as the currency they end with. */
    return a || p.id !== 'currency' || words.length < 2 ? a : find(p, words[words.length - 1]);
  }
  function find(p, input) {
    const { exact, soft, extra, extraSoft } = index(p), k = norm(input), l = loose(input);
    if (!k) return null;
    if (exact.has(k)) return exact.get(k);
    if (l && soft.has(l)) return soft.get(l);
    if (extra.has(k)) return extra.get(k);
    if (l && extraSoft.has(l)) return extraSoft.get(l);
    if (known.has(k) || k.length < 5) return null;
    return near(exact, k, 5) || near(extra, k, 7);
  }
  function near(names, k, shortest) {
    let best = null, bestD = 9, tie = false;
    for (const [key, a] of names) {
      const len = Math.min(key.length, k.length), max = len >= 9 ? 2 : len >= shortest ? 1 : 0;
      if (!max) continue;
      const d = distance(k, key, max);
      if (d > max) continue;
      if (d < bestD) { best = a; bestD = d; tie = false; } else if (d === bestD && a !== best) tie = true;
    }
    return tie ? null : best;
  }

  function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function rng(seed) {
    let a = hash(seed);
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(list, seed) {
    const r = rng(seed), a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Four everyday prompts (level 1) with three finance ones (level 2) in between. */
  const mix = (easy, mid) => [easy[0], mid[0], easy[1], mid[1], easy[2], mid[2], easy[3]];
  const level = (prompts, n) => prompts.filter(p => p.level === n);
  /* Day 0 is launch day. The viewer's own calendar date decides which game is today's. */
  const dayOf = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - EPOCH;
  /* Takes n prompts in order, passing over any that are too alike to one already in the game. */
  function pick(list, n, game = []) {
    const out = [], ok = p => !out.includes(p) && ![...game, ...out].some(q => p.clash.includes(q.id));
    while (out.length < n) out.push(list.find(ok) || list.find(p => !out.includes(p)));
    return out;
  }
  /* The daily calendar is worked out one day at a time from a fixed start, so everyone gets the same one.
     A prompt rests for as many days as the bank allows before it can come back. */
  const START = -60, calendars = new WeakMap();
  const rest = (prompts, n) => Math.max(0, Math.floor((level(prompts, n).length - (n === 1 ? 10 : 6)) / (n === 1 ? 4 : 3)));
  function daily(prompts, day) {
    day = Math.max(day, START);
    let c = calendars.get(prompts); if (!c) calendars.set(prompts, c = { days: [], last: new Map() });
    while (c.days.length <= day - START) {
      const d = c.days.length, last = p => c.last.has(p) ? c.last.get(p) : -999;
      const choose = (n, count, game) => {
        const ready = shuffle(level(prompts, n), 'daily-' + d).filter(p => d - last(p) > rest(prompts, n));
        ready.unshift(...ready.splice(ready.indexOf(ready.reduce((a, b) => last(b) < last(a) ? b : a)), 1)); // the longest-rested goes first
        return pick(ready, count, game);
      };
      const mid = choose(2, 3, []), easy = shuffle(choose(1, 4, mid), 'order-' + d);
      for (const p of [...mid, ...easy]) c.last.set(p, d);
      c.days.push(mix(easy, mid));
    }
    return c.days[day - START];
  }
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  /* Five characters is a mixed game. Six is a category game, and the first letter says which. */
  const validCode = (s, cats = {}) => [...s].every(c => ABC.includes(c)) && (s.length === 5 || (s.length === 6 && s[0] in cats));
  /* A code is a deck plus a game number. The deck is every prompt, shuffled by the letters before the last one, then dealt
     into games of seven with nothing used twice. Playing a deck's games one after another can't repeat a prompt. */
  const decks = new Map();
  function deck(prompts, name) {
    const key = name + prompts.length; if (decks.has(key)) return decks.get(key);
    const cat = name.length === 5 ? name[0] : '', easyPool = cat ? prompts.filter(p => p.cats.includes(cat)) : level(prompts, 1), midPool = cat ? [] : level(prompts, 2);
    const take = (list, n, game) => {
      const out = []; for (const p of list) if (out.length < n && ![...game, ...out].some(q => p.clash.includes(q.id))) out.push(p);
      return out.length === n ? out : null;
    };
    /* Prompts that are too alike can't share a game, so some shuffles run out early. Try a few and keep the one that makes the most games. */
    const most = cat ? Math.floor(easyPool.length / ROUNDS) : Math.min(Math.floor(easyPool.length / 4), Math.floor(midPool.length / 3));
    let games = [];
    for (let t = 0; t < 25 && games.length < most; t++) {
      const got = []; let one = shuffle(easyPool, `deck-${name}-${t}`), two = shuffle(midPool, `deck-${name}-${t}`);
      for (;;) {
        const mid = cat ? [] : take(two, 3, []), easy = mid && take(one, cat ? ROUNDS : 4, mid); if (!easy) break;
        got.push(cat ? easy : mix(easy, mid)); one = one.filter(p => !easy.includes(p)); two = two.filter(p => !mid.includes(p));
      }
      if (got.length > games.length) games = got;
    }
    if (decks.size > 400) decks.clear();
    decks.set(key, games); return games;
  }
  const random = (prompts, code) => { const g = deck(prompts, code.slice(0, -1)); return g[ABC.indexOf(code[code.length - 1]) % g.length]; };
  /* The next game to play. "used" is the player's own codes, newest first: the deck they're on gets finished before a new one starts.
     "avoid" is the prompts they saw most recently, newest first, so other modes and the start of a new deck don't repeat either. */
  function newCode(prompts, avoid, cat = '', used = [], rand = Math.random) {
    const no = new Map(); (avoid || []).forEach((p, i, a) => { const id = p.id || p; if (!no.has(id)) no.set(id, i < 14 ? 200 : 1 + 9 * (a.length - i) / a.length); });
    let best, low = Infinity;
    const look = (name, skip) => deck(prompts, name).forEach((g, i) => {
      if (i >= ABC.length || skip.includes(name + ABC[i])) return;
      const n = g.reduce((s, p) => s + (no.get(p.id) || 0), 0); if (n < low) { best = name + ABC[i]; low = n; }
    });
    const last = used.find(c => (c.length === 6 ? c[0] : '') === cat);
    if (last) look(last.slice(0, -1), used);
    /* No deck yet, it's finished, or every game left in it has a prompt from today's game: find a new deck that starts fresh. */
    const stay = low < 200;
    for (let i = 0; !stay && i < 60 && low; i++) look(cat + Array.from({ length: 4 }, () => ABC[Math.floor(rand() * ABC.length)]).join(''), []);
    return best;
  }
  function money(n) {
    for (const [v, u] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v * .99995) {
      const x = n / v; if (x >= 999.5) return money(v * 1000);
      return '$' + (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)) + u;
    }
    return '$' + n.toFixed(2);
  }
  const api = { EPOCH, ROUNDS, SECONDS, TIERS, add, worth, norm, loose, index, learn, match, dayOf, rest, daily, random, newCode, cleanCode, validCode, money, rng };
  if (typeof module !== 'undefined') module.exports = api; else root.TR = api;
})(this);
