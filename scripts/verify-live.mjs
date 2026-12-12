// Lecture publique du portail et du proxy CCC. La recette authentifiée reste distincte.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const origins = ['https://cubaresort.ca', 'https://www.cubaresort.ca'];
const api = '/api/ccc/v1';
const routes = [
  ['/healthz', 'text/plain'],
  ['/release.json', 'application/json'],
  ['/connexion/', 'text/html'],
  [api + '/capabilities', 'application/json'],
  [api + '/openapi.json', 'application/json'],
];

async function probe(origin, [path, type], request) {
  const result = { path, status: null, type: null };
  try {
    const response = await request(origin + path, {
      method: 'GET',
      headers: { Accept: type },
      credentials: 'omit',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    result.status = response.status;
    result.type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? null;
    if (response.status !== 200 || result.type !== type) {
      result.error = response.status !== 200 ? 'http_status' : 'content_type';
      await response.body?.cancel();
      return result;
    }
    if (path.startsWith(api) && (
      !/(^|,)\s*no-store\s*(,|$)/i.test(response.headers.get('cache-control') ?? '') ||
      response.headers.get('x-content-type-options')?.toLowerCase() !== 'nosniff'
    )) {
      result.error = 'api_headers';
      await response.body?.cancel();
      return result;
    }
    if (path === '/healthz') {
      if ((await response.text()).trim() !== 'ok') result.error = 'portal_health';
    } else if (path === '/connexion/') {
      const bytes = Buffer.from(await response.arrayBuffer());
      result.digest = createHash('sha256').update(bytes).digest('hex');
      if (!/\bCCC\b|Connexion Cuba|Cuba Connection Canada/i.test(bytes.toString())) {
        result.error = 'missing_ccc_page';
      }
    } else {
      const data = await response.json();
      if (path === '/release.json') {
        if (data?.app !== 'cubaresort' || typeof data.sha !== 'string' || !/^[a-f0-9]{40}$/.test(data.sha)) {
          result.error = 'portal_release';
        } else {
          result.portalSha = data.sha;
          const digest = data.assets?.['connexion/index.html'];
          if (typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)) result.expectedDigest = digest;
          else result.error = 'missing_connexion_asset';
        }
      } else if (path === api + '/capabilities') {
        if (data?.version !== 1 || data.payments !== false ||
            data.profiles !== 'requires_server_configuration' ||
            data.messaging !== 'requires_server_configuration') {
          result.error = 'capabilities_contract';
        }
      } else if (data?.openapi !== '3.0.3' || !Array.isArray(data.servers) ||
                 !data.servers.some(server => server?.url === api) ||
                 !data.paths?.['/capabilities']?.get || !data.paths?.['/profiles']?.get ||
                 !data.paths?.['/conversations/{id}/messages']?.post ||
                 data.components?.securitySchemes?.takAuth?.scheme !== 'bearer') {
        result.error = 'openapi_contract';
      }
    }
  } catch (error) {
    // Ne jamais recopier une réponse, une erreur réseau détaillée ou un en-tête dans les logs.
    if (error?.name === 'TimeoutError') result.error = 'timeout';
    else if (error instanceof SyntaxError) result.error = 'invalid_json';
    else result.error = 'request_failed';
  }
  return result;
}

export async function verifyPublicRoutes(request = fetch) {
  const hosts = await Promise.all(origins.map(async origin => {
    const checks = await Promise.all(routes.map(route => probe(origin, route, request)));
    const release = checks.find(check => check.path === '/release.json');
    const page = checks.find(check => check.path === '/connexion/');
    if (!page.error && !release.error && page.digest !== release.expectedDigest) {
      page.error = 'connexion_digest_mismatch';
    }
    return { origin, portalSha: release.portalSha, pageDigest: page.digest, checks };
  }));
  const samePortalRelease = Boolean(hosts[0].portalSha) && hosts[0].portalSha === hosts[1].portalSha;
  const samePage = Boolean(hosts[0].pageDigest) && hosts[0].pageDigest === hosts[1].pageDigest;
  const publicRoutesOk = samePortalRelease && samePage && hosts.every(host => host.checks.every(check => !check.error));
  return { checkedAt: new Date().toISOString(), scope: 'public_routes_only', samePortalRelease, samePage, publicRoutesOk, hosts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = await verifyPublicRoutes();
  console.log(JSON.stringify(report, null, 2));
  if (!report.publicRoutesOk) process.exitCode = 1;
}
