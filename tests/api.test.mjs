// Tests du squelette /api/ccc/v1 (voie A). Handler direct + HTTP réel.
// Aucune donnée d'exemple, aucun faux profil, aucun appel réseau externe.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createCccApiHandler } from '../server.mjs';

const TABLES = [
  'profiles',
  'consents',
  'blocks',
  'reports',
  'matches',
  'conversations',
  'messages',
  'entitlements',
  'audit_events',
];

const configured = () =>
  createCccApiHandler({
    service: {},
    authenticate: async () => ({ id: 'actor-1', tenant: 'ccc' }),
  });

const anonymous = () =>
  createCccApiHandler({ service: {}, authenticate: async () => null });

async function callDirect(handler, { method = 'GET', url = '/', headers = {}, body = null } = {}) {
  const chunks = body === null ? [] : [Buffer.from(body, 'utf8')];
  const req = {
    method,
    url,
    headers,
    [Symbol.asyncIterator]() {
      let i = 0;
      return {
        next: async () =>
          i < chunks.length
            ? { value: chunks[i++], done: false }
            : { value: undefined, done: true },
      };
    },
  };
  let status;
  let responseHeaders;
  let payload;
  const res = {
    writeHead(s, h) {
      status = s;
      responseHeaders = h;
    },
    end(data) {
      payload = data;
    },
  };
  await handler(req, res);
  return { status, headers: responseHeaders, json: JSON.parse(payload) };
}

let server;
let base;
test.before(async () => {
  server = http.createServer(createCccApiHandler({}));
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('healthz répond 200 ok (HTTP réel)', async () => {
  const res = await fetch(`${base}/healthz`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const body = await res.json();
  assert.equal(body.status, 'ok');
});

test('version : forme stable, aucun secret', async () => {
  const res = await fetch(`${base}/version`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.app, 'ccc-connexion');
  assert.equal(typeof body.version, 'string');
  assert.equal(typeof body.sha, 'string');
  assert.ok(body.sha.length > 0);
  for (const key of Object.keys(body)) {
    assert.ok(!/secret|token|password|key/i.test(key), `clé suspecte : ${key}`);
  }
});

test('capabilities 200 : profils/messagerie non configurés, paiements false', async () => {
  const res = await fetch(`${base}/api/ccc/v1/capabilities`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.version, 1);
  assert.equal(body.profiles, 'requires_server_configuration');
  assert.equal(body.messaging, 'requires_server_configuration');
  assert.equal(body.payments, false);
});

test('openapi.json : JSON valide avec paths', async () => {
  const res = await fetch(`${base}/api/ccc/v1/openapi.json`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.openapi, '3.0.3');
  assert.ok(body.paths && typeof body.paths === 'object');
  for (const p of [
    '/profiles',
    '/consents',
    '/blocks',
    '/reports',
    '/matches',
    '/conversations',
    '/conversations/{id}/messages',
    '/entitlements',
  ]) {
    assert.ok(p in body.paths, `chemin manquant : ${p}`);
  }
});

test('route protégée anonyme → 401', async () => {
  const { status, json } = await callDirect(anonymous(), {
    url: '/api/ccc/v1/profiles',
  });
  assert.equal(status, 401);
  assert.equal(json.error, 'unauthorized');
});

test('service non configuré → 503', async () => {
  const handler = createCccApiHandler({});
  const get = await callDirect(handler, { url: '/api/ccc/v1/profiles' });
  assert.equal(get.status, 503);
  assert.equal(get.json.error, 'integration_unconfigured');
  const post = await callDirect(handler, {
    method: 'POST',
    url: '/api/ccc/v1/profiles',
    headers: { 'x-ccc-tenant': 'ccc', 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(post.status, 503);
});

test('route inconnue → 404', async () => {
  const res = await fetch(`${base}/nimporte-quoi`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error, 'not_found');
  const api = await callDirect(configured(), {
    url: '/api/ccc/v1/inconnu', headers: { 'x-ccc-tenant': 'ccc' },
  });
  assert.equal(api.status, 404);
  assert.equal(api.json.error, 'not_found');
});

test('JSON invalide → 400', async () => {
  const { status, json } = await callDirect(configured(), {
    method: 'POST',
    url: '/api/ccc/v1/profiles',
    headers: { 'x-ccc-tenant': 'ccc', 'content-type': 'application/json' },
    body: '{invalide',
  });
  assert.equal(status, 400);
  assert.equal(json.error, 'invalid_json');
});

test('corps trop gros → 413', async () => {
  const { status, json } = await callDirect(configured(), {
    method: 'POST',
    url: '/api/ccc/v1/profiles',
    headers: { 'x-ccc-tenant': 'ccc', 'content-type': 'application/json' },
    body: 'x'.repeat(17000),
  });
  assert.equal(status, 413);
  assert.equal(json.error, 'too_large');
});

test('contenu non JSON → 415', async () => {
  const { status, json } = await callDirect(configured(), {
    method: 'POST',
    url: '/api/ccc/v1/profiles',
    headers: { 'x-ccc-tenant': 'ccc', 'content-type': 'text/plain' },
    body: 'bonjour',
  });
  assert.equal(status, 415);
  assert.equal(json.error, 'json_required');
});

test('migration SQL : les 9 tables, aucun INSERT', async () => {
  const sql = await readFile(
    new URL('../db/migrations/0001_ccc_tenant.sql', import.meta.url),
    'utf8',
  );
  for (const table of TABLES) {
    assert.ok(
      new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`).test(sql),
      `table manquante : ${table}`,
    );
  }
  assert.ok(!/\bINSERT\s+INTO\b/i.test(sql), 'la migration ne doit contenir aucun INSERT');
  // Aucune donnée d'exemple : pas de clause VALUES (l'en-tête du fichier
  // énonce seulement « aucune donnée d'exemple », ce n'est pas une donnée).
  assert.ok(!/\bVALUES\s*\(/i.test(sql), 'la migration ne doit contenir aucune donnée');
});


test('le tenant CCC doit être confirmé par le proxy et par l’identité', async () => {
  for (const [tenant, header] of [
    ['ccc', undefined], ['ccc', 'other'], ['other', 'ccc'], [undefined, 'ccc'],
  ]) {
    const handler = createCccApiHandler({
      service: {}, authenticate: async () => ({ id: 'actor-1', tenant }),
    });
    const result = await callDirect(handler, {
      url: '/api/ccc/v1/profiles',
      headers: header ? { 'x-ccc-tenant': header } : {},
    });
    assert.equal(result.status, 403);
    assert.equal(result.json.error, 'tenant_rejected');
  }
});

test('une identité sans identifiant est refusée avant la lecture du corps', async () => {
  const handler = createCccApiHandler({
    service: {}, authenticate: async () => ({ tenant: 'ccc' }),
  });
  const result = await callDirect(handler, {
    method: 'POST', url: '/api/ccc/v1/profiles', body: '{',
  });
  assert.equal(result.status, 401);
});

test('OpenAPI distingue les routes publiques et décrit le tenant et les identifiants', async () => {
  const contract = await (await fetch(`${base}/api/ccc/v1/openapi.json`)).json();
  for (const [path, item] of Object.entries(contract.paths)) {
    if (path === '/capabilities' || path === '/openapi.json') {
      assert.deepEqual(item.get.security, []);
      continue;
    }
    const parameters = item.parameters.map(param =>
      contract.components.parameters[param.$ref.split('/').pop()]);
    assert.ok(parameters.some(p => p.in === 'header' && p.name === 'X-CCC-Tenant' && p.required));
    if (path.includes('{id}')) {
      assert.ok(parameters.some(p => p.in === 'path' && p.name === 'id' && p.required));
    }
  }
});
