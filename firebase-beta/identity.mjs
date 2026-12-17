// Server only. Never register this adapter on the public asset router.
import gate from '../beta-access/worker.mjs';

export async function exchange(request, env, authority) {
  const url = new URL(request.url);
  if (authority.projectId !== 'demo-salego-beta-isolated' ||
      request.method !== 'POST' || url.origin !== env.BETA_ORIGIN ||
      request.headers.get('Origin') !== url.origin || url.pathname !== '/_beta/identity' ||
      url.search || request.body !== null) throw new Error('Denied');

  // Reuse GitHub signature, expiry and current allowlist checks. Never take a
  // profile from the browser, even when it matches the visible profile tag.
  let principal;
  const response = await gate.fetch(new Request(url.origin + '/version.json', {
    headers: {Cookie: request.headers.get('Cookie') || ''}
  }), {...env, serveBeta: async (_, profile) => {
    principal = profile;
    return new Response(null, {status:204});
  }});
  if (response.status !== 204 || !principal) throw new Error('Denied');
  const record = await authority.lookup(principal);
  if (record?.active !== true || !Number.isSafeInteger(record.expiresAt) ||
      record.expiresAt <= Date.now() || typeof record.uid !== 'string' ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(record.uid)) throw new Error('Denied');
  return authority.issue(record.uid, {salego_beta:true});
}
