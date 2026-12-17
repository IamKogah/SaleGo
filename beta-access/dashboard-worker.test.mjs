import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import dashboard from './dashboard-worker.mjs';
import { buildDashboard } from './build-dashboard.mjs';
import { verifyAnonymous } from './verify-anonymous.mjs';

const origin = 'https://salego-beta-sandbox.example.workers.dev';

function fixture() {
  return {
    BETA_ORIGIN: origin, GITHUB_CLIENT_ID: 'fixture-id', GITHUB_CLIENT_SECRET: 'fixture-only',
    BETA_SESSION_KEY: Buffer.alloc(32, 7).toString('base64url'), BETA_ALLOWED_GITHUB_IDS: '123'
  };
}

async function sign(env, id) {
  const expires = Math.floor(Date.now() / 1000) + 600;
  const session = `${id}.${expires}`;
  const key = await crypto.subtle.importKey('raw', Buffer.from(env.BETA_SESSION_KEY, 'base64url'),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${origin}/${session}`));
  return '__Host-salego-beta-session=' + session + '.' + Buffer.from(sig).toString('base64url');
}

test('dashboard artifact is reproduced exactly from the original guard and neutral assets', async () => {
  assert.equal(await buildDashboard(), await readFile(new URL('./dashboard-worker.mjs', import.meta.url), 'utf8'));
});

test('dashboard artifact passes all ten anonymous checks without a Cloudflare asset binding', async () => {
  const result = await verifyAnonymous(origin, (url, options) => dashboard.fetch(new Request(url, options), fixture()));
  assert.equal(result.passed, true);
});

test('dashboard artifact returns only the neutral fixtures after a valid allowed session', async () => {
  const env = fixture();
  const cookie = await sign(env, '123');
  const call = (path, method = 'GET') => dashboard.fetch(new Request(origin + path, {
    method, headers: { Cookie: cookie }
  }), env);
  const root = await call('/');
  assert.equal(root.status, 200);
  assert.equal(root.headers.get('Referrer-Policy'), 'same-origin');
  assert.equal(await root.text(), await readFile(new URL('./probe/index.html', import.meta.url), 'utf8'));
  const json = await call('/catalogo-prueba.json');
  assert.equal(json.status, 200);
  assert.deepEqual(await json.json(), { environment: 'probe' });
  assert.equal(json.headers.get('Cache-Control'), 'private, no-store');
  assert.equal((await call('/ofertas.json')).status, 404);
  assert.equal(await (await call('/index.html', 'HEAD')).text(), '');
  env.BETA_ALLOWED_GITHUB_IDS = '456';
  assert.equal((await call('/catalogo-prueba.json')).status, 401);
});
