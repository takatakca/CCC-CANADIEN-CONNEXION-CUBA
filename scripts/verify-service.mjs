import { fileURLToPath } from 'node:url';

const fullSha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);

export async function verifyService(origin, expectedSha, request = fetch) {
  const report = { scope: 'ccc_runtime_only', checkedAt: new Date().toISOString(), ok: false };
  if (!fullSha(expectedSha)) return { ...report, error: 'invalid_expected_sha' };
  report.expectedSha = expectedSha;
  if (!URL.canParse(origin) || new URL(origin).protocol !== 'https:' ||
      new URL(origin).origin !== origin) {
    return { ...report, error: 'invalid_https_origin' };
  }

  for (const path of ['/healthz', '/version']) {
    try {
      const response = await request(origin + path, {
        credentials: 'omit', redirect: 'error', cache: 'no-store',
        headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000),
      });
      if (response.status !== 200 ||
          !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')) ||
          !response.headers.get('cache-control')?.split(',').some(v => v.trim().toLowerCase() === 'no-store')) {
        return { ...report, path, error: 'invalid_response', status: response.status };
      }
      const data = await response.json();
      if (path === '/healthz') {
        if (data?.status !== 'ok') return { ...report, error: 'unhealthy' };
      } else {
        if (data?.app !== 'ccc-connexion') return { ...report, error: 'wrong_service' };
        report.servedSha = fullSha(data.sha) ? data.sha : null;
        if (report.servedSha !== expectedSha) return { ...report, error: 'sha_mismatch' };
      }
    } catch {
      return { ...report, path, error: 'request_or_json_failed' };
    }
  }
  return { ...report, ok: true };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = await verifyService(process.env.CCC_SERVICE_ORIGIN, process.env.CCC_EXPECTED_SHA);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
