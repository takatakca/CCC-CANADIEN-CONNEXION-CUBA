import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { verifyPublicRoutes } from '../scripts/verify-live.mjs';

const page = '<title>CCC — Connexion Cuba</title>';
const digest = createHash('sha256').update(page).digest('hex');
const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

function fixture(url) {
  switch (new URL(url).pathname) {
    case '/healthz':
      return new Response('ok\n');
    case '/release.json':
      return Response.json({ app: 'cubaresort', sha: 'a'.repeat(40), assets: { 'connexion/index.html': digest } });
    case '/connexion/':
      return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    case '/api/ccc/v1/capabilities':
      return Response.json({
        version: 1, payments: false,
        profiles: 'requires_server_configuration', messaging: 'requires_server_configuration',
      }, { headers });
    case '/api/ccc/v1/openapi.json':
      return Response.json({
        openapi: '3.0.3',
        servers: [{ url: '/api/ccc/v1' }],
        paths: {
          '/capabilities': { get: {} },
          '/profiles': { get: {} },
          '/conversations/{id}/messages': { post: {} },
        },
        components: { securitySchemes: { takAuth: { scheme: 'bearer' } } },
      }, { headers });
    default:
      throw new Error('Unexpected route');
  }
}

test('sonde publique limitée aux cinq GET anonymes de chaque hôte', async () => {
  const calls = new Set();
  const result = await verifyPublicRoutes((url, options) => {
    assert.equal(options.method, 'GET');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'manual');
    assert.deepEqual(Object.keys(options.headers), ['Accept']);
    calls.add(url);
    return fixture(url);
  });
  assert.equal(calls.size, 10);
  assert.deepEqual(result.hosts.map(host => host.origin), ['https://cubaresort.ca', 'https://www.cubaresort.ca']);
  assert.equal(result.publicRoutesOk, true);
  assert.equal(result.scope, 'public_routes_only');
});

test('une autre version du portail sur www empêche la validation', async () => {
  const result = await verifyPublicRoutes(url => url === 'https://www.cubaresort.ca/release.json'
    ? Response.json({ app: 'cubaresort', sha: 'b'.repeat(40), assets: { 'connexion/index.html': digest } })
    : fixture(url));
  assert.equal(result.samePortalRelease, false);
  assert.equal(result.publicRoutesOk, false);
});

test('à SHA égal, les deux hôtes doivent servir la même page déclarée au manifeste', async () => {
  const alternate = '<title>CCC — Connexion Cuba</title><h1>CCC</h1>';
  const otherDigest = createHash('sha256').update(alternate).digest('hex');
  const result = await verifyPublicRoutes(url => {
    if (url === 'https://www.cubaresort.ca/release.json') {
      return Response.json({ app: 'cubaresort', sha: 'a'.repeat(40), assets: { 'connexion/index.html': otherDigest } });
    }
    if (url === 'https://www.cubaresort.ca/connexion/') {
      return new Response(alternate, { headers: { 'content-type': 'text/html' } });
    }
    return fixture(url);
  });
  assert.equal(result.samePortalRelease, true);
  assert.equal(result.samePage, false);
  assert.equal(result.publicRoutesOk, false);
});

test('refus des pages génériques, des redirections et des réponses hors contrat', async () => {
  const html = { 'content-type': 'text/html' };
  for (const [path, reply, expected] of [
    ['/connexion/', new Response('Accueil', { headers: html }), 'missing_ccc_page'],
    ['/connexion/', new Response(page + ' modifié', { headers: html }), 'connexion_digest_mismatch'],
    ['/connexion/', Response.redirect('https://cubaresort.ca/'), 'http_status'],
    ['/release.json', Response.json({ app: 'cubaresort', sha: ['a'.repeat(40)] }), 'portal_release'],
    ['/release.json', new Response(page, { headers: { 'content-type': 'application/json' } }), 'invalid_json'],
    ['/release.json', Response.json({ app: 'cubaresort', sha: 'a'.repeat(40) }), 'missing_connexion_asset'],
    ['/api/ccc/v1/capabilities', new Response(page, { headers: html }), 'content_type'],
    ['/api/ccc/v1/capabilities', Response.json({ version: 1, payments: true }, { headers }), 'capabilities_contract'],
    ['/api/ccc/v1/openapi.json', Response.json({}), 'api_headers'],
    ['/api/ccc/v1/openapi.json', Response.json({}, { headers }), 'openapi_contract'],
  ]) {
    const result = await verifyPublicRoutes(url => url === 'https://cubaresort.ca' + path ? reply : fixture(url));
    assert.equal(result.publicRoutesOk, false);
    assert.equal(result.hosts[0].checks.find(check => check.path === path).error, expected);
  }
});

test('une erreur de transport garde les autres preuves et masque les détails', async () => {
  const result = await verifyPublicRoutes(url => {
    if (url.endsWith('/healthz')) throw new Error('détail réseau privé');
    return fixture(url);
  });
  assert.equal(result.publicRoutesOk, false);
  assert.equal(result.samePortalRelease, true);
  assert.equal(result.hosts[0].checks.find(check => check.path === '/healthz').error, 'request_failed');
  assert.doesNotMatch(JSON.stringify(result), /détail réseau privé/);
});
