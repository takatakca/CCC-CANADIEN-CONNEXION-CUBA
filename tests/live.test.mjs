import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { verifyPublicRoutes } from '../scripts/verify-live.mjs';

const page = '<title>CCC — Connexion Cuba</title>';
const digest = createHash('sha256').update(page).digest('hex');
const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const expectedSha = 'a'.repeat(40);
const verifyExpectedRoutes = request => verifyPublicRoutes(request, { expectedPortalSha: expectedSha });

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
    case '/api/ccc/v1/profiles':
      return Response.json({ error: 'integration_unconfigured' }, { status: 503, headers });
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

test('sonde publique limitée aux six GET anonymes de chaque hôte', async () => {
  const calls = new Set();
  const result = await verifyExpectedRoutes((url, options) => {
    assert.equal(options.method, 'GET');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'manual');
    assert.deepEqual(Object.keys(options.headers), ['Accept']);
    calls.add(url);
    return fixture(url);
  });
  assert.equal(calls.size, 12);
  assert.equal(result.expectedPortalRelease, true);
  assert.equal(result.expectedPortalSha, expectedSha);
  assert.deepEqual(result.hosts.map(host => host.origin), ['https://cubaresort.ca', 'https://www.cubaresort.ca']);
  assert.equal(result.publicRoutesOk, true);
  assert.equal(result.scope, 'public_routes_only');
});

test('une autre version du portail sur www empêche la validation', async () => {
  const result = await verifyExpectedRoutes(url => url === 'https://www.cubaresort.ca/release.json'
    ? Response.json({ app: 'cubaresort', sha: 'b'.repeat(40), assets: { 'connexion/index.html': digest } })
    : fixture(url));
  assert.equal(result.samePortalRelease, false);
  assert.equal(result.publicRoutesOk, false);
});

test('à SHA égal, les deux hôtes doivent servir la même page déclarée au manifeste', async () => {
  const alternate = '<title>CCC — Connexion Cuba</title><h1>CCC</h1>';
  const otherDigest = createHash('sha256').update(alternate).digest('hex');
  const result = await verifyExpectedRoutes(url => {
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
    const result = await verifyExpectedRoutes(url => url === 'https://cubaresort.ca' + path ? reply : fixture(url));
    assert.equal(result.publicRoutesOk, false);
    assert.equal(result.hosts[0].checks.find(check => check.path === path).error, expected);
  }
});

test('une erreur de transport garde les autres preuves et masque les détails', async () => {
  const result = await verifyExpectedRoutes(url => {
    if (url.endsWith('/healthz')) throw new Error('détail réseau privé');
    return fixture(url);
  });
  assert.equal(result.publicRoutesOk, false);
  assert.equal(result.samePortalRelease, true);
  assert.equal(result.hosts[0].checks.find(check => check.path === '/healthz').error, 'request_failed');
  assert.doesNotMatch(JSON.stringify(result), /détail réseau privé/);
});

test('deux hôtes cohérents mais périmés ne prouvent pas le SHA main attendu', async () => {
  const result = await verifyPublicRoutes(fixture, { expectedPortalSha: 'b'.repeat(40) });
  assert.equal(result.samePortalRelease, true);
  assert.equal(result.samePage, true);
  assert.equal(result.expectedPortalRelease, false);
  assert.equal(result.publicRoutesOk, false);
});

test('SHA attendu absent ou invalide : aucun résultat vert et aucune recopie de valeur invalide', async () => {
  for (const expectedPortalSha of [undefined, '', 'a'.repeat(8), 'not-a-sha']) {
    const result = await verifyPublicRoutes(fixture, { expectedPortalSha });
    assert.equal(result.expectedPortalSha, null);
    assert.equal(result.expectedPortalRelease, false);
    assert.equal(result.publicRoutesOk, false);
    assert.equal(result.samePortalRelease, true);
    assert.equal(result.hosts[0].checks.length, 6);
  }
});

test('route protégée anonyme : seule la réponse 503 JSON contractuelle est acceptée', async () => {
  for (const [reply, expected] of [
    [() => Response.json({ error: 'unexpected' }, { headers }), 'http_status'],
    [() => Response.json({ error: 'unauthorized' }, { status: 401, headers }), 'http_status'],
    [() => Response.json({ error: 'integration_unconfigured' }, { status: 503 }), 'api_headers'],
    [() => new Response('indisponible', { status: 503 }), 'content_type'],
    [() => Response.json({ error: 'other' }, { status: 503, headers }), 'protected_route_contract'],
    [() => Response.json({ error: 'integration_unconfigured', extra: 'unexpected' }, { status: 503, headers }), 'protected_route_contract'],
  ]) {
    const result = await verifyExpectedRoutes(url =>
      url === 'https://cubaresort.ca/api/ccc/v1/profiles' ? reply() : fixture(url));
    assert.equal(result.publicRoutesOk, false);
    assert.equal(result.hosts[0].checks.find(check => check.path === '/api/ccc/v1/profiles').error, expected);
  }
});
