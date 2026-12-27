// Run with: node --test      Talks to a fake AI server, so it needs no key and costs nothing.
const test = require('node:test'), assert = require('node:assert'), http = require('http');
const judge = require('./api/judge.js');
let reply, asked = [];
const verdict = (v, stop = 'end_turn') => ({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: stop, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: typeof v === 'string' ? v : JSON.stringify(v) }] });
const ai = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => { asked.push(JSON.parse(b)); r.writeHead(reply.code || 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(reply.body)); }); });
const call = (url, headers = {}, method = 'GET') => new Promise(ok => {
  const h = {}; judge({ method, url, headers }, { setHeader: (k, v) => { h[k] = v; }, end(b) { ok({ code: this.statusCode, h, body: JSON.parse(b) }); } });
});
test('judge', async t => {
  await new Promise(r => ai.listen(0, '127.0.0.1', r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${ai.address().port}`; process.env.NO_PROXY = process.env.no_proxy = '127.0.0.1';
  /* Only the fake AI is reachable from here. */
  const real = fetch; let wiki = null; globalThis.fetch = (u, o) => String(u).includes('wikipedia.org') ? wiki ? Promise.resolve(Response.json(wiki)) : Promise.reject(new Error('offline')) : real(u, o);
  const url = '/api/judge?p=pasta&a=trofie';
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await call(url)).code, 503);
  process.env.ANTHROPIC_API_KEY = 'test';
  await t.test('passes on a good verdict and lets it be cached', async () => {
    reply = { body: verdict({ ok: true, name: 'Trofie', tier: 'v' }) };
    const r = await call(url); assert.deepEqual(r.body, { ok: true, name: 'Trofie', tier: 'v' }); assert.match(r.h['Cache-Control'], /s-maxage/);
    assert.match(asked[0].messages[0].content, /pasta[\s\S]*Sample answers[\s\S]*u: [\s\S]*"trofie"/i); assert.equal(asked[0].output_config.format.type, 'json_schema');
  });
  await t.test('what Wikipedia says is passed along', async () => {
    wiki = { query: { pages: [{ title: 'Trofie', description: 'Type of pasta', index: 1 }] } }; await call(url); wiki = null;
    assert.match(asked.at(-1).messages[0].content, /Wikipedia search found a matching page: "Trofie"/);
  });
  await t.test('a no is a no', async () => { reply = { body: verdict({ ok: false, name: '', tier: 'b' }) }; assert.deepEqual((await call(url)).body, { ok: false }); });
  await t.test('anything odd is never passed on or cached', async () => {
    for (const x of [{ body: verdict({ ok: true, name: '', tier: 'b' }) }, { body: verdict({ ok: true, name: 'A', tier: 'z' }) }, { body: verdict('{"ok":tr') }, { body: verdict({ ok: true, name: 'A', tier: 'u' }, 'refusal') }, { code: 529, body: { type: 'error', error: { type: 'overloaded_error', message: 'x' } } }]) {
      reply = x; const r = await call(url); assert.equal(r.code, 502); assert.equal(r.h['Cache-Control'], 'no-store');
    }
  });
  await t.test('bad requests never reach the AI', async () => {
    const n = asked.length;
    for (const u of ['/api/judge', '/api/judge?p=nope&a=x', '/api/judge?p=pasta&a=', '/api/judge?p=pasta&a=Trofie%21', '/api/judge?p=pasta&a=' + 'a'.repeat(41), url + '&x=1']) assert.equal((await call(u)).code, 400, u);
    assert.equal((await call(url, {}, 'POST')).code, 405); assert.equal((await call(url, { 'sec-fetch-site': 'cross-site' })).code, 403);
    assert.equal(asked.length, n);
  });
  await t.test('one address is slowed down', async () => {
    reply = { body: verdict({ ok: false, name: '', tier: 'b' }) }; let code; for (let i = 0; i < 45; i++) code = (await call(url, { 'x-forwarded-for': '1.2.3.4' })).code;
    assert.equal(code, 429); assert.equal((await call(url, { 'x-forwarded-for': '5.6.7.8' })).code, 200);
  });
  ai.close(); ai.closeAllConnections();
});
