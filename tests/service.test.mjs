import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createCccApiHandler } from '../server.mjs';
import { verifyService } from '../scripts/verify-service.mjs';

const sha = 'a'.repeat(40);
const origin = 'https://ccc.invalid';
const headers = { 'cache-control': 'no-store' };
const health = () => Response.json({ status: 'ok' }, { headers });

test('real CCC handler matches the full runtime revision only', async t => {
  const previous = process.env.CCC_SHA;
  const server = http.createServer(createCccApiHandler({}));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.close();
    if (previous === undefined) delete process.env.CCC_SHA;
    else process.env.CCC_SHA = previous;
  });
  const local = (url, options) => fetch('http://127.0.0.1:' + server.address().port + new URL(url).pathname, options);
  for (const value of [sha, 'dev', sha.slice(0, 8), 'b'.repeat(40)]) {
    process.env.CCC_SHA = value;
    const report = await verifyService(origin, sha, local);
    assert.equal(report.ok, value === sha);
    if (!report.ok) assert.equal(report.error, 'sha_mismatch');
  }
});

test('invalid inputs never trigger network requests', async () => {
  let calls = 0;
  const request = () => { calls++; };
  for (const url of [undefined, 'http://ccc.invalid', origin + '/path', origin + '?q', 'https://user@ccc.invalid']) {
    assert.equal((await verifyService(url, sha, request)).error, 'invalid_https_origin');
  }
  for (const value of [undefined, 'dev', sha.slice(0, 8), [sha]]) {
    assert.equal((await verifyService(origin, value, request)).error, 'invalid_expected_sha');
  }
  assert.equal(calls, 0);
});

test('portal response with identical SHA is rejected', async () => {
  const calls = [];
  const report = await verifyService(origin, sha, async (url, options) => {
    calls.push([url, options.redirect, options.credentials]);
    return url.endsWith('/healthz') ? health() : Response.json({ app: 'cubaresort', sha }, { headers });
  });
  assert.equal(report.error, 'wrong_service');
  assert.deepEqual(calls, ['/healthz', '/version'].map(path => [origin + path, 'error', 'omit']));
});

test('reject redirects, cached or malformed responses and unhealthy service', async () => {
  for (const response of [Response.redirect(origin), Response.json({ status: 'ok' }),
    new Response('bad', { headers: { ...headers, 'content-type': 'application/json' } }),
    Response.json({ status: 'down' }, { headers }), new Response('ok', { headers })]) {
    const report = await verifyService(origin, sha, async () => response);
    assert.equal(report.ok, false);
    assert.ok(['invalid_response', 'unhealthy', 'request_or_json_failed'].includes(report.error));
  }
});
