// Run with: node --test
const test = require('node:test'), assert = require('node:assert');
const { PROMPTS: P, CATS } = require('./prompts.js'), E = require('./engine.js');
E.learn(P);
const by = id => P.find(p => p.id === id), hit = (id, s) => (E.match(by(id), s) || {}).name;

test('bank is well formed: every spelling resolves to its own answer', () => {
  const bad = [];
  assert.equal(new Set(P.map(p => p.id)).size, P.length);
  for (const p of P) for (const t of 'bmsvu') {
    if (!p.t[t]) bad.push(`${p.id}: empty tier ${t}`);
    for (const raw of p.t[t].split(';')) for (const n of raw.split('=')) {
      const m = E.match(p, n), own = raw.split('=')[0];
      if (!m || m.name !== own || m.tier !== t) bad.push(`${p.id}/${t}: "${n}" (${own}) -> ${m && m.name + '/' + m.tier}`);
    }
  }
  assert.deepEqual(bad, []);
});
test('typos, accents and punctuation are forgiven', () => {
  assert.equal(hit('euro', ' lithuana '), 'Lithuania');
  assert.equal(hit('lvmh', 'Moët & Chandon'), 'Moet & Chandon');
  assert.equal(hit('currency', 'Złoty'), 'Zloty');
  assert.equal(hit('retail', 'toys r us'), 'Toys R Us');
  assert.equal(hit('index', 'S&P 500'), 'S&P 500');
  assert.equal(hit('retail', 'Bed Bath and Beyond'), 'Bed Bath & Beyond');
});
test('answers people really type are accepted', () => {
  for (const [id, said, name] of [['currency', 'Japanese yen', 'Yen'], ['currency', 'Polish zlotty', 'Zloty'], ['canbank', 'TD Bank', 'TD'],
    ['fedchair', 'Jay Powell', 'Jerome Powell'], ['pg', 'Duracell', 'Duracell'], ['tax', 'gas', 'Gas Tax'], ['account', 'CELI', 'TFSA'], ['vw', 'Lambo', 'Lamborghini'], ['athlete', 'biles', 'Simone Biles'], ['hockeyplayer', 'dobes', 'Jakub Dobes'], ['cheese', 'parm', 'Parmesan'], ['google', 'google plus', 'Google Plus']]) assert.equal(hit(id, said), name);
  for (const s of ['Mexican peso', 'Swiss franc', 'Australian dollar', 'British pound', 'the euro']) assert.equal(hit('currency', s), undefined);
});
test('a different real thing is not treated as a typo', () => {
  assert.equal(hit('euro', 'Australia'), undefined);
  assert.equal(hit('dinar', 'Iran'), undefined);
  assert.equal(hit('euro', 'Sweden'), undefined);
  assert.equal(hit('euro', ''), undefined);
  assert.equal(hit('euro', '!!!'), undefined);
});
test('scoring runs from $1 to $1T', () => {
  assert.equal(E.money(E.worth(0)), '$1.00');
  assert.equal(E.money(E.worth(700)), '$1.00T');
  assert.equal(E.money(999999), '$1.00M');
  assert.equal(E.money(1480), '$1.48K');
  assert.equal(E.money(999600), '$1.00M');
});
test('a miss costs 30 points and stops at $1', () => {
  assert.equal(E.add(100, 'x'), 70); assert.equal(E.add(10, 'x'), 0); assert.equal(E.add(0, 'u'), 100);
});
test('daily games are stable, and a prompt rests at least a week before it returns', () => {
  const last = {};
  for (let d = -60; d < 730; d++) {
    const g = E.daily(P, d); assert.equal(new Set(g).size, 7);
    assert.deepEqual(g.map(p => p.level), [1, 2, 1, 2, 1, 2, 1]);
    for (const p of g) { assert.ok(!(p.id in last) || d - last[p.id] > 7, `${p.id} on day ${last[p.id]} and ${d}`); last[p.id] = d; assert.ok(!g.some(q => p.clash.includes(q.id)), `day ${d}: ${p.id} clashes`); }
  }
  assert.deepEqual(E.daily(P.slice(), 3), E.daily(P, 3)); // same answer when worked out from scratch
  assert.ok(P.filter(p => p.level < 3).every(p => p.id in last));
  assert.equal(E.dayOf(new Date(2026, 11, 30, 23, 59)), 1);
});
test('random games never repeat a prompt until the deck runs out', () => {
  for (const [k, least] of [['', 13], ...Object.keys(CATS).map(k => [k, 3])]) for (let run = 0; run < 8; run++) {
    const all = new Set(); let used = [], seen = [];
    for (let i = 0; i < least; i++) {
      const c = E.newCode(P, seen, k, used), g = E.random(P, c).map(p => p.id);
      assert.ok(E.validCode(c, CATS)); g.forEach(x => { assert.ok(!all.has(x), `${k || 'mix'} game ${i + 1} repeated ${x}`); all.add(x); });
      used.unshift(c); seen = [...g, ...seen];
    }
    const next = E.random(P, E.newCode(P, seen, k, used)).map(p => p.id);
    assert.ok(next.filter(x => seen.slice(0, 7).includes(x)).length <= 1, 'a new deck must not open with the game just played');
  }
});
test('no game holds two prompts that are too alike', () => {
  for (let i = 0; i < 200; i++) { const g = E.random(P, E.newCode(P, [], i % 2 ? '' : Object.keys(CATS)[i % 8])); assert.ok(!g.some(p => g.some(q => p.clash.includes(q.id)))); }
});
test('clash list only names real prompts', () => { const ids = new Set(P.map(p => p.id)); for (const p of P) p.clash.forEach(c => assert.ok(ids.has(c), c)); });
test('random codes replay the same game and avoid spoiling today', () => {
  const today = E.daily(P, 0), ids = new Set(today.map(p => p.id));
  for (let i = 0; i < 300; i++) {
    const c = E.newCode(P, today), g = E.random(P, c);
    assert.ok(E.validCode(c)); assert.equal(new Set(g).size, 7); assert.ok(g.every(p => p.level < 3));
    assert.ok(!g.some(p => ids.has(p.id)));
  }
  assert.equal(E.validCode(E.cleanCode('ab c')), false);
});
test('categories have enough prompts, and their codes only pull from them', () => {
  const ids = new Set(P.map(p => p.id));
  for (const [k, [name, list]] of Object.entries(CATS)) {
    const own = list.split(' '); assert.ok(own.length >= 14, name); own.forEach(i => assert.ok(ids.has(i), i));
    for (let i = 0; i < 40; i++) {
      const c = E.newCode(P, [], k), g = E.random(P, c);
      assert.ok(E.validCode(c, CATS)); assert.equal(new Set(g).size, 7); assert.ok(g.every(p => own.includes(p.id)));
    }
  }
  assert.ok(P.every(p => p.cats), 'every prompt belongs to a category');
  assert.equal(E.validCode('ZAAAAA', CATS), false);
});
test('answers from the public lists count, and never outrank the hand-made ones', () => {
  for (const [id, said] of [['fastfood', 'Pura Vida'], ['fastfood', 'sweetgreen'], ['fastfood', 'Cava'], ['clothes', 'Bershka'], ['sp500', 'NVDA'], ['sp500', 'Ecolab'], ['hotel', 'Tru by Hilton'], ['billionaire', 'Lyndal Stephens Greth']]) assert.ok(hit(id, said), id + ' ' + said);
  assert.equal(E.match(by('fastfood'), "McDonald's").tier, 'b');
  assert.equal(E.match(by('sp500'), 'AAPL').tier, 'b');
  assert.equal(hit('fastfood', 'asdfgh'), undefined);
});
test('index.html points at the current files (if not, run: node tools/stamp.js)', () => {
  const html = require('fs').readFileSync(__dirname + '/index.html', 'utf8');
  assert.equal(require('./tools/stamp.js')(html), html); assert.ok((html.match(/\?v=/g) || []).length >= 7);
});
test('misspellings and sound-alikes still count', () => {
  for (const [id, said, name] of [['animal', 'elefant', 'Elephant'], ['dog', 'shitzu', 'Shih Tzu'], ['dog', 'chiwawa', 'Chihuahua'], ['furniture', 'ikia', 'Ikea'], ['toy', 'leggo', 'Lego'], ['actor', 'arnold swarzeneger', 'Arnold Schwarzenegger'], ['f1', 'verstapen', 'Max Verstappen'], ['pasta', 'nyoki', 'Gnocchi'], ['dog', 'golden retriever dog', 'Golden Retriever'], ['fruit', 'strawberrys', 'Strawberry']]) assert.equal((hit(id, said) || '').toLowerCase(), name.toLowerCase(), said);
  for (const [id, said] of [['euro', 'Sweden'], ['asia', 'Austria'], ['europe', 'Iran'], ['capital', 'Sydney'], ['pasta', 'pizza'], ['instrument', 'vacuum'], ['cancity', 'Boston'], ['president', 'Kamala Harris']]) assert.equal(hit(id, said), undefined, said);
});
test('a Wikipedia page only counts when it is the right kind of thing', () => {
  const L = require('./lookup.js'), page = (title, description, views = 100) => ({ query: { pages: [{ title, description, index: 1, pageviews: { a: views * 20 } }] } });
  assert.deepEqual(L.read(by('dog'), 'kai ken', page('Kai Ken', 'Dog breed')), { ok: true, name: 'Kai Ken', tier: 'u' });
  assert.equal(L.read(by('dog'), 'kai kenn', page('Kai Ken', 'Dog breed', 9999)).tier, 's');
  assert.equal(L.read(by('dog'), 'siamese', page('Siamese cat', 'Cat breed')), null);
  assert.equal(L.read(by('dog'), 'boxer', page('Kai Ken', 'Dog breed')), null);
  for (const id in L.KIND) { assert.ok(by(id), id); L.fits(id, 'x'); }
});
test('a busy or half-broken lookup is no verdict, never a no', async () => {
  const L = require('./lookup.js'), busy = async () => ({ error: { code: 'cirrussearch-too-busy-error' } }), none = async () => ({ batchcomplete: true });
  await assert.rejects(L.lookup(by('dog'), 'zzyzx', busy));
  let n = 0; assert.equal(await L.lookup(by('dog'), 'zzyzx', () => n++ ? busy() : none()), null);
  assert.deepEqual(await L.lookup(by('dog'), 'zzyzx', none), { ok: false });
  assert.equal(await L.lookup(by('euro'), 'zzyzx', busy), null);
});
