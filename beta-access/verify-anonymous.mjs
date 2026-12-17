import { pathToFileURL } from 'node:url';

const workerHostname = /^salego-beta-sandbox\.[a-z0-9-]+\.workers\.dev$/;

function parseOrigin(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.origin !== value || !workerHostname.test(url.hostname) || url.port) {
    throw new Error('Use the exact HTTPS origin of the isolated salego-beta-sandbox Worker.');
  }
  return url.origin;
}

const directChecks = [
  ['GET', '/'],
  ['HEAD', '/'],
  ['GET', '/index.html'],
  ['HEAD', '/index.html'],
  ['GET', '/catalogo-prueba.json'],
  ['HEAD', '/catalogo-prueba.json'],
  ['GET', '/catalogo-prueba.json?probe=anonymous', { Range: 'bytes=0-15' }],
  ['GET', '/ofertas.json'],
  ['GET', '/_beta/callback'],
];

function noStore(response) {
  return response.headers.get('Cache-Control') === 'private, no-store' &&
    response.headers.get('X-Robots-Tag') === 'noindex, nofollow';
}

function noSession(response) {
  return !response.headers.getSetCookie().some(cookie => cookie.startsWith('__Host-salego-beta-session='));
}

/**
 * Read-only anonymous smoke test. No cookies, credentials, redirects, or
 * participant data; never logs returned tokens, cookies or redirect URLs.
 * A pass is NOT proof that admitted, excluded or revoked OAuth sessions work.
 */
export async function verifyAnonymous(value, request = fetch) {
  const origin = parseOrigin(value);
  const results = [];
  for (const [method, path, headers] of directChecks) {
    try {
      const response = await request(origin + path, {
        method, headers, redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(10000)
      });
      const pass = response.status === 401 && noStore(response) && noSession(response);
      await response.body?.cancel();
      results.push({ check: method + ' ' + path, status: response.status, pass });
    } catch {
      results.push({ check: method + ' ' + path, status: 'unreachable', pass: false });
    }
  }
  try {
    const response = await request(origin + '/_beta/login', {
      redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(10000)
    });
    const location = response.headers.get('Location');
    const target = location ? new URL(location) : null;
    const pass = response.status === 303 && noStore(response) && noSession(response) &&
      target?.origin === 'https://github.com' && target.pathname === '/login/oauth/authorize' &&
      target.searchParams.get('redirect_uri') === origin + '/_beta/callback' &&
      target.searchParams.get('code_challenge_method') === 'S256' &&
      /^[A-Za-z0-9_-]{43}$/.test(target.searchParams.get('code_challenge') ?? '') &&
      /^[A-Za-z0-9_-]{43}$/.test(target.searchParams.get('state') ?? '') &&
      !target.searchParams.has('scope') &&
      response.headers.getSetCookie().some(cookie =>
        cookie.startsWith('__Host-salego-beta-oauth=') &&
        /; Secure(?:;|$)/i.test(cookie) && /; HttpOnly(?:;|$)/i.test(cookie) &&
        /; SameSite=Lax(?:;|$)/i.test(cookie));
    await response.body?.cancel();
    results.push({ check: 'GET /_beta/login (no redirect followed)', status: response.status, pass: Boolean(pass) });
  } catch {
    results.push({ check: 'GET /_beta/login (no redirect followed)', status: 'unreachable or invalid', pass: false });
  }
  return { passed: results.every(item => item.pass), results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyAnonymous(process.argv[2]);
    for (const item of result.results) console.log(`${item.pass ? 'PASS' : 'FAIL'} ${item.check}: ${item.status}`);
    console.log(result.passed ? 'Anonymous checks passed; OAuth account checks remain mandatory.' :
      'Anonymous checks failed; do not upload RC16 or invite participants.');
    process.exitCode = result.passed ? 0 : 1;
  } catch {
    console.error('Provide only the exact HTTPS origin of the isolated salego-beta-sandbox Worker.');
    process.exitCode = 2;
  }
}
