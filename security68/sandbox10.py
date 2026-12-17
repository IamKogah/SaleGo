"""WebKit form check. All requests intercepted, no Cloudflare session needed."""
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from launch693 import SITE

origin = 'https://salego-beta-sandbox.example.workers.dev'
requests = []


def local(route):
    req = route.request
    url = urlsplit(req.url)
    if not req.url.startswith(origin + '/'):
        return route.abort()
    if url.path == '/_beta/logout':
        requests.append((req.method, req.headers.get('origin')))
        return route.fulfill(status=200, body='Signed out', content_type='text/plain')
    file = (SITE / (url.path.lstrip('/') or 'index.html')).resolve()
    if not file.is_relative_to(SITE) or not file.is_file() or file.name in ['firebase-config.json','push-config.json']:
        return route.abort()
    route.fulfill(path=file, headers={'Referrer-Policy':'same-origin',
        'Content-Security-Policy':"worker-src 'none'; form-action 'self'; connect-src 'self'"})


with sync_playwright() as pw:
    browser = pw.webkit.launch()
    page = browser.new_page(**pw.devices['iPhone 13'])
    page.set_default_timeout(10000)
    page.route('**/*',local)
    page.goto(origin)
    page.evaluate("go('settings')")
    assert page.evaluate('betaSandbox && !pushSupported62()')
    page.get_by_role('button',name='Salir de la beta').click()
    page.wait_for_url(origin + '/_beta/logout')
    assert requests == [('POST',origin)], requests
    browser.close()
    print('WebKit native sandbox logout POST and Origin OK')
