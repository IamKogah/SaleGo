import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import worker from './worker.mjs';

const origin = 'https://beta.example.test';

function fixture() {
  const served = [];
  const env = {
    BETA_ORIGIN: origin,
    BETA_SESSION_KEY: Buffer.alloc(32, 5).toString('base64url'),
    BETA_ALLOWED_GITHUB_IDS: '123,456',
    GITHUB_CLIENT_ID: 'test-client',
    GITHUB_CLIENT_SECRET: 'test-secret',
    ASSETS: { fetch(request) {
      served.push(new URL(request.url).pathname);
      return new Response(request.method === 'HEAD' ? null : 'protected test payload',
        { headers: { 'Cache-Control': 'public, max-age=300' } });
    } },
  };
  return { env, served, call: (path, init) => worker.fetch(new Request(new URL(path, origin), init), env) };
}

function provider(t, id, scope = '') {
  return t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://github.com/login/oauth/access_token') {
      assert.equal(options.redirect, 'manual');
      assert.match(options.body.get('code_verifier'), /^[\w-]{43}$/);
      assert.equal(options.body.get('redirect_uri'), `${origin}/_beta/callback`);
      return Response.json({ access_token: 'mock-token', token_type: 'bearer', scope });
    }
    assert.equal(url, 'https://api.github.com/user');
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers.Authorization, 'Bearer mock-token');
    return Response.json({ id });
  });
}

async function login(call, replaceState) {
  const start = await call('/_beta/login');
  assert.equal(start.status, 303);
  const authorization = new URL(start.headers.get('Location'));
  assert.equal(authorization.origin, 'https://github.com');
  assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256');
  assert.match(authorization.searchParams.get('code_challenge'), /^[\w-]{43}$/);
  assert.equal(authorization.searchParams.has('scope'), false);
  const [cookie] = start.headers.getSetCookie();
  assert.match(cookie, /Secure; HttpOnly; SameSite=Lax/);
  const state = replaceState ?? authorization.searchParams.get('state');
  const finish = await call(`/_beta/callback?code=mock-code&state=${state}`, { headers: { Cookie: cookie.split(';')[0] } });
  const session = finish.headers.getSetCookie().find(value => value.startsWith('__Host-salego-beta-session='));
  return { finish, session: session?.split(';')[0] };
}


test('Worker intercepts all static paths and publishes no secondary hostname by default', async () => {
  const config = JSON.parse(await readFile(new URL('./wrangler.jsonc', import.meta.url), 'utf8'));
  assert.equal(config.assets.run_worker_first, true);
  assert.equal(config.assets.directory, './probe');
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
});

test('anonymous users get a sign-in page and cannot fetch HTML or JSON directly', async () => {
  const { call, served } = fixture();
  const home = await call('/');
  assert.equal(home.status, 401);
  assert.equal(home.headers.get('Referrer-Policy'), 'no-referrer');
  assert.match(await home.text(), /Continuar con GitHub/);
  for (const path of ['/index.html', '/catalogo-prueba.json', '/ofertas.json']) {
    assert.equal((await call(path)).status, 401);
    assert.equal((await call(path, { method: 'HEAD' })).status, 401);
  }
  assert.deepEqual(served, []);
});

test('an allowed account opens the assets with a signed private session', async t => {
  const { call, served } = fixture();
  provider(t, 123);
  const { finish, session } = await login(call);
  assert.equal(finish.status, 303);
  assert.equal(finish.headers.get('Referrer-Policy'), 'no-referrer');
  assert.ok(session);
  const asset = await call('/catalogo-prueba.json', { headers: { Cookie: session } });
  assert.equal(asset.status, 200);
  assert.equal(asset.headers.get('Referrer-Policy'), 'same-origin');
  assert.equal(asset.headers.get('Cache-Control'), 'private, no-store');
  assert.match(asset.headers.get('Content-Security-Policy'), /worker-src 'none'/);
  assert.equal(await asset.text(), 'protected test payload');
  assert.deepEqual(served, ['/catalogo-prueba.json']);
});

test('excluded accounts and unexpectedly scoped provider tokens get no beta session', async t => {
  const { call, served } = fixture();
  const mocked = provider(t, 789);
  const excluded = await login(call);
  assert.equal(excluded.finish.status, 403);
  assert.equal(excluded.session, undefined);
  mocked.mock.restore();
  provider(t, 123, 'repo');
  const scoped = await login(call);
  assert.equal(scoped.finish.status, 403);
  assert.equal(scoped.session, undefined);
  assert.deepEqual(served, []);
});

test('state mismatch is denied before talking to the provider', async t => {
  const { call } = fixture();
  const mock = provider(t, 123);
  const { finish, session } = await login(call, 'invalid');
  assert.equal(finish.status, 401);
  assert.equal(session, undefined);
  assert.equal(mock.mock.callCount(), 0);
});

test('altered, revoked and expired sessions cannot reach assets', async t => {
  const { call, env, served } = fixture();
  provider(t, 123);
  const { session } = await login(call);
  const [prefix, expires, signature] = session.split('.');
  const changedSignature = `${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;
  const tampered = `${prefix}.${expires}.${changedSignature}`;
  assert.equal((await call('/catalogo-prueba.json', { headers: { Cookie: tampered } })).status, 401);
  env.BETA_ALLOWED_GITHUB_IDS = '456';
  assert.equal((await call('/catalogo-prueba.json', { headers: { Cookie: session } })).status, 401);
  env.BETA_ALLOWED_GITHUB_IDS = '123,456';
  t.mock.method(Date, 'now', () => (Number(expires) + 1) * 1000);
  assert.equal((await call('/catalogo-prueba.json', { headers: { Cookie: session } })).status, 401);
  assert.deepEqual(served, []);
});

test('unknown host and missing config fail closed; logout requires a same-origin POST', async () => {
  const { call, env, served } = fixture();
  assert.equal((await call('https://preview.example.test/index.html')).status, 403);
  assert.equal((await call('/_beta/logout')).status, 403);
  assert.equal((await call('/_beta/logout', { method: 'POST' })).status, 403);
  for (const Origin of ['null', 'https://other.example.test']) {
    assert.equal((await call('/_beta/logout', { method: 'POST', headers: { Origin } })).status, 403);
  }
  const response = await call('/_beta/logout', { method: 'POST', headers: { Origin: origin } });
  assert.equal(response.status, 303);
  assert.ok(response.headers.getSetCookie().every(value => value.includes('Max-Age=0')));
  delete env.GITHUB_CLIENT_SECRET;
  assert.equal((await call('/index.html')).status, 503);
  assert.deepEqual(served, []);
});

test('OAuth refuses redirects from either provider endpoint without forwarding credentials', async t => {
  for (const redirectAt of ['token', 'user']) {
    const { call, served } = fixture();
    const urls = [];
    const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
      urls.push(url);
      assert.equal(options.redirect, 'manual');
      if (url === 'https://github.com/login/oauth/access_token' && redirectAt === 'user') {
        return Response.json({ access_token: 'mock-token', token_type: 'bearer', scope: '' });
      }
      return new Response(null, { status: 307, headers: { Location: 'https://untrusted.example.test/' } });
    });
    const { finish, session } = await login(call);
    assert.equal(finish.status, 403);
    assert.equal(session, undefined);
    assert.deepEqual(urls, redirectAt === 'token'
      ? ['https://github.com/login/oauth/access_token']
      : ['https://github.com/login/oauth/access_token', 'https://api.github.com/user']);
    assert.deepEqual(served, []);
    mock.mock.restore();
  }
});

for (const [rc,count] of [['92dcb4b0208fa8fe316fc1a0a0fdc0ad6498888a',17],['HEAD',31]])
test('local '+rc+' snapshot checks every asset before and after withdrawal', { skip: process.env.SALEGO_RC16 !== '1' }, async t => {
  const { execFileSync } = await import('node:child_process');
  const git = (...args) => execFileSync('git', args, { cwd: new URL('../', import.meta.url) });
  const files = new Map();
  for (const path of git('ls-tree', '-r', '--name-only', rc, 'site').toString().trim().split('\n')) {
    files.set(path.slice(4), git('show', rc + ':' + path));
  }
  assert.equal(files.size, count);
  files.set('/', files.get('/index.html'));
  const { call, env } = fixture();
  let reads = 0;
  env.ASSETS.fetch = request => {
    reads++;
    return new Response(files.get(new URL(request.url).pathname));
  };
  async function denied(cookie) {
    const before = reads;
    for (const path of files.keys()) {
      for (const method of ['GET', 'HEAD']) {
        const response = await call(path, { method, headers: cookie ? { Cookie: cookie } : {} });
        assert.equal(response.status, 401, path);
        assert.match(response.headers.get('Cache-Control'), /no-store/);
      }
    }
    assert.equal(reads, before);
  }
  await denied();
  provider(t, 123);
  const { session } = await login(call);
  assert.ok(session);
  for (const [path, bytes] of files) {
    const response = await call(path, { headers: { Cookie: session } });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.match(response.headers.get('Content-Security-Policy'), /worker-src 'none'/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
  }
  env.BETA_ALLOWED_GITHUB_IDS = '456';
  await denied(session);
  const excluded = await login(call);
  assert.equal(excluded.finish.status, 403);
  assert.equal(excluded.session, undefined);
});

test('integration keeps private JSON behind the gate and disables offline worker', async t => {
  const {default:integration}=await import('./integration.mjs');
  const {call,env}=fixture();
  provider(t,123);
  const {session}=await login(call);
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date());
  const active={checked:today,start:today,end:today};
  env.ASSETS.fetch=async()=>Response.json([active,{...active,checked:'2000-01-01'}]);
  const get=path=>integration.fetch(new Request(origin+path,{headers:{Cookie:session}}),env);
  const r=await get('/ofertas.json?test=1');
  assert.equal(r.headers.get('Cache-Control'),'private, no-store');
  assert.deepEqual(await r.json(),[active]);
  assert.equal((await get('/sw.js')).status,404);
  env.BETA_ALLOWED_GITHUB_IDS='456';
  assert.equal((await get('/ofertas.json')).status,401);
});

test('only a signed and admitted session gets the correct storage profile',async t=>{
  const {default:integration}=await import('./integration.mjs');
  const {env,call}=fixture();
  env.BETA_LEGACY_OWNER='123';
  env.ASSETS.fetch=async req=>new URL(req.url).pathname==='/version.json'
    ?Response.json({build:'test'}):new Response('<head></head>',{headers:{'Content-Type':'text/html'}});
  provider(t,123);
  const {session}=await login(call);
  const get=path=>integration.fetch(new Request(origin+path,{headers:{Cookie:session}}),env);
  const version=await (await get('/version.json')).json();
  assert.match(version.profile,/^[\w-]{43}$/);
  assert.ok((await (await get('/')).text()).includes('content="'+version.profile+'" data-legacy="true"'));
  env.BETA_LEGACY_OWNER='456';
  assert.match(await (await get('/')).text(),/data-legacy="false"/);
  env.BETA_ALLOWED_GITHUB_IDS='456';
  assert.equal((await get('/version.json')).status,401);
});

test('authenticated map permits OSM images but no remote map code or frames',async t=>{
  const {default:integration}=await import('./integration.mjs');
  const {env,call}=fixture();
  provider(t,123);
  const {session}=await login(call);
  env.ASSETS.fetch=async()=>new Response('<head></head>',{headers:{'Content-Type':'text/html'}});
  const response=await integration.fetch(new Request(origin,{headers:{Cookie:session}}),env);
  const csp=response.headers.get('Content-Security-Policy');
  assert.match(csp,/img-src 'self' data: https:\/\/tile\.openstreetmap\.org;/);
  assert.doesNotMatch(csp,/unpkg|script-src [^;]*openstreetmap/);
  assert.match(response.headers.get('Permissions-Policy'),/geolocation=\(self\)/);
});
