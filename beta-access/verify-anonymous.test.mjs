import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './worker.mjs';
import { verifyAnonymous } from './verify-anonymous.mjs';

const origin = 'https://salego-beta-sandbox.example.workers.dev';

const env = {
  BETA_ORIGIN: origin,
  GITHUB_CLIENT_ID: 'fixture-id',
  GITHUB_CLIENT_SECRET: 'fixture-only',
  BETA_SESSION_KEY: Buffer.alloc(32, 6).toString('base64url'),
  BETA_ALLOWED_GITHUB_IDS: '123',
  ASSETS: { fetch() { throw new Error('Anonymous access must never reach the assets'); } },
};

test('anonymous smoke checks pass against the real worker handler with fake configuration', async () => {
  let calls = 0;
  const result = await verifyAnonymous(origin, (url, options) => {
    calls++;
    assert.equal(options.redirect, 'manual');
    assert.equal(options.credentials, 'omit');
    assert.equal(new Headers(options.headers).has('Cookie'), false);
    return worker.fetch(new Request(url, options), env);
  });
  assert.equal(calls, 10);
  assert.equal(result.passed, true);
  assert.ok(result.results.every(item => item.pass));
});

test('smoke test fails if a bypass delivers assets or a placeholder page', async () => {
  const result = await verifyAnonymous(origin, async () => new Response('Hello World'));
  assert.equal(result.passed, false);
  assert.ok(result.results.every(item => !item.pass));
});

test('smoke test fails on missing credentials or an unreachable deployment', async () => {
  const missing = await verifyAnonymous(origin, (url, options) => worker.fetch(
    new Request(url, options), { ...env, GITHUB_CLIENT_SECRET: '' }));
  assert.equal(missing.passed, false);
  assert.ok(missing.results.every(item => item.status === 503 && !item.pass));

  const unreachable = await verifyAnonymous(origin, async () => { throw new Error('network error'); });
  assert.equal(unreachable.passed, false);
  assert.ok(unreachable.results.every(item => !item.pass));
});

test('smoke test rejects public or unexpected destinations without any requests', async () => {
  const never = () => assert.fail('Unexpected network request');
  for (const url of [
    'http://salego-beta-sandbox.example.workers.dev',
    'https://example.github.io',
    origin + '/index.html',
    origin + '?token=anything',
    'https://salego-beta-sandbox.example.workers.dev.evil.test'
  ]) await assert.rejects(verifyAnonymous(url, never));
});
