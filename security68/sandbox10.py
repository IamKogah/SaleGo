"""WebKit form check. All requests intercepted, no Cloudflare session needed."""
import json
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from launch693 import SITE

origin = 'https://salego-beta-sandbox.example.workers.dev'
requests = []
profile = 'A'*43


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
    if file.name=='index.html':
        meta=f'<meta name="beta-profile" content="{profile}" data-legacy="{str(profile.startswith("A")).lower()}">'
        route.fulfill(body=file.read_text().replace('<head>','<head>'+meta),content_type='text/html')
        return
    if file.name=='version.json':
        route.fulfill(json={'build':json.loads((SITE/'version.json').read_text())['build'],'profile':profile})
        return
    route.fulfill(path=file, headers={'Referrer-Policy':'same-origin',
        'Content-Security-Policy':"worker-src 'none'; form-action 'self'; connect-src 'self'"})


with sync_playwright() as pw:
    browser = pw.webkit.launch()
    page = browser.new_page(**pw.devices['iPhone 13'])
    page.set_default_timeout(10000)
    page.route('**/*',local)
    page.goto(origin)
    page.evaluate("save('fav',['original']); save('dark-v2',false)")
    assert page.evaluate("localStorage.getItem('radar-fav')") == '["original"]'
    profile = 'B'*43
    page.reload()
    assert page.evaluate("fav.size===0 && load('dark-v2',true)")
    page.evaluate("save('fav',['second'])")
    # Pure Experience uses the same account label and route across layouts.
    account = page.locator('#navMobile').get_by_role('button', name='Mi cuenta', exact=True)
    account.click()
    page.get_by_text('Tu beta privada',exact=True).wait_for()
    assert account.get_attribute('data-page') == 'account'
    assert account.get_attribute('aria-current') == 'page'
    # Engineering 11: active account remains readable in both themes.
    for dark in (True, False):
        page.evaluate('(dark)=>document.body.classList.toggle("dark",dark)',dark)
        # Minimal uses gold text on the floating navigation surface.
        assert account.is_visible()
        assert page.locator('#navMobile').evaluate("e=>getComputedStyle(e).getPropertyValue('--surface').trim().toLowerCase()") == ('#1d1d20' if dark else '#fff')
        assert account.locator('span').inner_text() == 'Mi cuenta'
        assert account.locator('svg').is_visible()
        assert account.evaluate('e=>getComputedStyle(e).backgroundColor') == 'rgba(0, 0, 0, 0)'
        assert account.locator('span').evaluate('e=>getComputedStyle(e).color') == ('rgb(242, 198, 109)' if dark else 'rgb(137, 84, 0)')
    page.locator('[data-health68=refresh]').click()
    page.get_by_text('Sesión GitHub confirmada en esta consulta; no implica permisos Firebase',exact=False).wait_for()
    page.get_by_text('Lectura y escritura de ensayo comprobadas',exact=False).wait_for()
    assert page.evaluate("Object.keys(localStorage).every(k=>!k.startsWith('salego-health-probe-'))")
    profile = 'A'*43
    page.reload()
    assert page.evaluate("fav.has('original')&&!fav.has('second')&&!load('dark-v2',true)")
    page.evaluate("go('settings')")
    assert page.evaluate('betaSandbox && !pushSupported62()')
    page.get_by_role('button',name='Salir de la beta').click()
    page.wait_for_url(origin + '/_beta/logout')
    assert requests == [('POST',origin)], requests
    browser.close()
    print('WebKit native sandbox logout POST and Origin OK')
