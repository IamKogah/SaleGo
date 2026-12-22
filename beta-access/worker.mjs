const encoder = new TextEncoder();
const stateCookie = '__Host-salego-beta-oauth';
const sessionCookie = '__Host-salego-beta-session';
const sessionSeconds = 60 * 60;
const oauthSeconds = 10 * 60;
const noncePattern = /^[A-Za-z0-9_-]{43}$/;
const idPattern = /^[1-9][0-9]{0,15}$/;
const callback = '/_beta/callback';

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function bytesFromBase64url(value) {
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
}

function nonce() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Lax`;
}

function readCookie(request, name) {
  const prefix = `${name}=`;
  return request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length) ?? '';
}

function guarded(response) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Content-Type-Options', 'nosniff');
  // Native same-origin POST forms need a real Origin header for logout.
  // Keep OAuth redirects/errors no-referrer; successful assets never send referrers off-site.
  headers.set('Referrer-Policy', response.ok ? 'same-origin' : 'no-referrer');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function text(message, status, headers) {
  return new Response(message, { status, headers });
}

function redirect(location, cookies = []) {
  const headers = new Headers({ Location: location });
  for (const value of cookies) headers.append('Set-Cookie', value);
  return text(null, 303, headers);
}

function signInPage(headOnly,google) {
  let page = `<!doctype html><html lang="es-CL"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#171719"><title>Beta privada | SaleGo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#171719;color:#faf6ee;font-family:system-ui,sans-serif;min-height:100vh;min-height:100svh;display:grid;place-items:center}
main{width:min(100%,510px);padding:clamp(24px,6vw,48px) 24px}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:24px;border-bottom:1px solid #36363b}
b{font-size:29px;letter-spacing:-1.5px}small{font-size:12px;font-weight:650;border-radius:30px;padding:7px 12px;color:#e9bd70;background:#302a22}
h1{font-size:clamp(42px,11vw,68px);line-height:1.01;letter-spacing:-.055em;margin:56px 0 22px}span{color:#e9bd70}
p{line-height:1.55;margin:0;color:#d1cdc7}a{display:flex;align-items:center;justify-content:space-between;margin:32px 0 20px;background:#e9bd70;color:#171719;min-height:56px;border-radius:16px;padding:14px 18px;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #faf6ee;outline-offset:5px}a:hover{background:#f5d398}footer{font-size:14px;color:#bcb8b2;line-height:1.5}
</style></head><body><main>
<header><b>salego</b><small>Beta privada</small></header>
<h1>Ahorrar se<br>siente <span>bien.</span></h1>
<p>Para entrar, usa la cuenta de GitHub con la que recibiste tu invitación.</p>
<a href="/_beta/login">Continuar con GitHub <strong aria-hidden="true">→</strong></a>
<footer>SaleGo usa GitHub para verificar tu acceso. No solicita permisos para tus repositorios.</footer>
</main></body></html>`;
  if(google)page=page.replace('Beta privada','Beta').replace('Beta privada','Beta')
    .replace(/<p>Para entrar,.*?<\/footer>/s,'<p>Usa tu cuenta de Google con correo verificado.</p><a href="/_beta/google">Continuar con Google <strong>→</strong></a><a href="/_beta/login" style="background:#302a22;color:#faf6ee">Continuar con GitHub</a><footer>Google y GitHub usan perfiles independientes. Para acceder a tu cuenta anterior, usa GitHub.</footer>');
  return text(headOnly ? null : page, 401, { 'Content-Type': 'text/html; charset=utf-8' });
}

function config(env) {
  const origin = new URL(env.BETA_ORIGIN);
  const ids = (env.BETA_ALLOWED_GITHUB_IDS ?? '').split(',').map(id => id.trim());
  if (origin.protocol !== 'https:' || origin.origin !== env.BETA_ORIGIN || !env.GITHUB_CLIENT_ID ||
      !env.GITHUB_CLIENT_SECRET || !noncePattern.test(env.BETA_SESSION_KEY ?? '') ||
      !ids.every(id => idPattern.test(id))) {
    throw new Error('Invalid beta configuration');
  }
  const key = crypto.subtle.importKey('raw', bytesFromBase64url(env.BETA_SESSION_KEY),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  return { google:!!(env.PRIVATE_COMPANIES===true&&env.GOOGLE_CLIENT_ID?.endsWith('.apps.googleusercontent.com')&&env.GOOGLE_CLIENT_SECRET),origin: origin.origin, ids: new Set(ids), key, redirectUri: `${origin.origin}${callback}` };
}

async function startLogin(cfg, env, google=false, admin=false) {
  const state = nonce();
  const verifier = nonce();
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(verifier));
  if(google){
    const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search=new URLSearchParams({response_type:'code',client_id:env.GOOGLE_CLIENT_ID,
      redirect_uri:cfg.origin+'/_beta/google/callback',scope:'openid email',prompt:'select_account',
      state,code_challenge:base64url(new Uint8Array(digest)),code_challenge_method:'S256'}).toString();
    return redirect(url.href,[cookie(stateCookie,'google.'+state+'.'+verifier,oauthSeconds)]);
  }
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: cfg.redirectUri,
    state, code_challenge: base64url(new Uint8Array(digest)), code_challenge_method: 'S256',
    allow_signup: 'false', prompt: 'select_account' }).toString();
  return redirect(url.href, [cookie(stateCookie, (admin?'admin.':'')+state+'.'+verifier, oauthSeconds)]);
}

async function githubUser(code, verifier, cfg, env) {
  // Manual redirects work before Workers' fetch_redirect_error compatibility cutoff.
  // Both responses must be successful; never forward credentials to a redirect target.
  const token = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST', redirect: 'manual', headers: { Accept: 'application/json' },
    body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET,
      code, redirect_uri: cfg.redirectUri, code_verifier: verifier }),
  });
  if (!token.ok) return '';
  const result = await token.json();
  if (!result.access_token || result.scope !== '' || result.token_type?.toLowerCase() !== 'bearer') return '';
  const user = await fetch('https://api.github.com/user', {
    redirect: 'manual', headers: { Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${result.access_token}`, 'User-Agent': 'SaleGo-Private-Beta' },
  });
  if (!user.ok) return '';
  const { id } = await user.json();
  return Number.isSafeInteger(id) && idPattern.test(String(id)) ? String(id) : '';
}

async function googleUser(code,verifier,cfg,env){
  const token=await fetch('https://oauth2.googleapis.com/token',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(9000),
    body:new URLSearchParams({grant_type:'authorization_code',client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,
      redirect_uri:cfg.origin+'/_beta/google/callback',code,code_verifier:verifier})});
  if(!token.ok)return '';
  const result=await token.json();
  if(!result.access_token||result.token_type?.toLowerCase()!=='bearer')return '';
  const res=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{redirect:'manual',signal:AbortSignal.timeout(9000),
    headers:{Authorization:'Bearer '+result.access_token}});
  if(!res.ok)return '';
  const user=await res.json();
  if(user.email_verified!==true||typeof user.email!=='string'||!user.email.includes('@')||
    typeof user.sub!=='string'||!/^[A-Za-z0-9_-]{1,255}$/.test(user.sub))return '';
  const tag=await crypto.subtle.sign('HMAC',await cfg.key,encoder.encode('google:'+user.sub));
  return 'g_'+base64url(new Uint8Array(tag));
}
function allowed(cfg,id){
  return cfg.ids.has(id)||(cfg.google&&/^g_[a-zA-Z0-9_-]{43}$/.test(id));
}
async function finishLogin(request, url, cfg, env,google=false) {
  const parts=readCookie(request,stateCookie).split('.');
  if(google&&parts.shift()!=='google')return text('Vuelve a iniciar sesión.',401);
  const admin=!google&&env.PRIVATE_COMPANIES===true&&parts[0]==='admin';
  if(admin)parts.shift();
  const [state,verifier,extra]=parts;
  const code = url.searchParams.get('code');
  const clearState = cookie(stateCookie, '', 0);
  if (extra !== undefined || !noncePattern.test(state ?? '') || !noncePattern.test(verifier ?? '') ||
      state !== url.searchParams.get('state') || !code || code.length > 256) {
    return text('Autenticación inválida. Vuelve a iniciar el acceso.', 401, { 'Set-Cookie': clearState });
  }
  const id = google?await googleUser(code,verifier,cfg,env):await githubUser(code, verifier, cfg, env);
  if(admin&&id&&id!==env.companyAdminId)return text('Cuenta sin permisos administrativos.',403,{'Set-Cookie':clearState});
  if (!id || !allowed(cfg,id)) {
    return text('Esta cuenta no tiene acceso a la beta.', 403, { 'Set-Cookie': clearState });
  }
  const expires = Math.floor(Date.now() / 1000) + sessionSeconds;
  const session = `${id}.${expires}`;
  const signature = await crypto.subtle.sign('HMAC', await cfg.key, encoder.encode(`${cfg.origin}/${session}`));
  return redirect(admin?'/admin':'/', [clearState, cookie(sessionCookie, `${session}.${base64url(new Uint8Array(signature))}`, sessionSeconds)]);
}

async function authorized(request, cfg) {
  const [id, expires, signature, extra] = readCookie(request, sessionCookie).split('.');
  if (extra !== undefined || !allowed(cfg,id) || !/^\d{10,11}$/.test(expires ?? '') ||
      Number(expires) <= Math.floor(Date.now() / 1000) || !noncePattern.test(signature ?? '')) return false;
  return crypto.subtle.verify('HMAC', await cfg.key, bytesFromBase64url(signature),
    encoder.encode(`${cfg.origin}/${id}.${expires}`));
}

async function handle(request, env) {
  const cfg = config(env);
  const url = new URL(request.url);
  if (url.origin !== cfg.origin) return text('Sin acceso.', 403);
  if (url.pathname === '/_beta/logout') {
    if (request.method !== 'POST' || request.headers.get('origin') !== cfg.origin) return text('Sin acceso.', 403);
    return redirect('/', [cookie(sessionCookie, '', 0), cookie(stateCookie, '', 0)]);
  }
  const memberPost=request.method==='POST' && url.pathname==='/members/account' && typeof env.serveBeta==='function' && request.headers.get('origin')===cfg.origin;
  if (!memberPost && !['GET', 'HEAD'].includes(request.method)) return text('Método no permitido.', 405, { Allow: 'GET, HEAD' });
  if(env.PRIVATE_COMPANIES===true&&url.pathname==='/admin/entrar'&&request.method==='GET'){
    if(await authorized(request,cfg)&&readCookie(request,sessionCookie).split('.')[0]===env.companyAdminId)
      return redirect('/admin',[]);
    return startLogin(cfg,env,false,true);
  }
  if(cfg.google&&request.method==='GET'){
    if(url.pathname==='/_beta/google')return startLogin(cfg,env,true);
    if(url.pathname==='/_beta/google/callback')return finishLogin(request,url,cfg,env,true);
  }
  if (url.pathname === '/_beta/login' && request.method === 'GET') return startLogin(cfg, env);
  if (url.pathname === callback && request.method === 'GET') return finishLogin(request, url, cfg, env);
  if (!(await authorized(request, cfg))) {
    if (url.pathname === '/') return signInPage(request.method === 'HEAD',cfg.google);
    return text(request.method === 'HEAD' ? null : 'Sin acceso.', 401);
  }
  if (url.pathname.startsWith('/_beta/')) return text('Página no encontrada.', 404);
  // Only the integration adapter receives identity, after signature and allowlist checks.
  if (typeof env.serveBeta === 'function') {
    const id = readCookie(request, sessionCookie).split('.')[0];
    const tag = await crypto.subtle.sign('HMAC', await cfg.key, encoder.encode('local-profile:' + cfg.origin + '/' + id));
    return env.serveBeta(request, base64url(new Uint8Array(tag)), id === env.BETA_LEGACY_OWNER, id === env.SALEGO_REVIEWER_ID, id === env.companyAdminId);
  }
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env) {
    try {
      return guarded(await handle(request, env));
    } catch {
      return guarded(text('Acceso temporalmente no disponible.', 503));
    }
  },
};
